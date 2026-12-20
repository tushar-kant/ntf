(function (global) {
  "use strict";

  const currentScript =
    typeof document !== "undefined" ? document.currentScript : null;

  const state = {
    projectId: currentScript?.getAttribute("data-project-id") || "",
    apiBase:
      currentScript?.getAttribute("data-api-base") ||
      (currentScript?.src ? new URL(currentScript.src).origin : global.location.origin),
    swPath: currentScript?.getAttribute("data-sw-path") || "/notifybuff-sw.js",
  };

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = global.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function isSupported() {
    return (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
    );
  }

  function getPermission() {
    if (!isSupported()) return "unsupported";
    return Notification.permission;
  }

  function init(options) {
    if (!options || typeof options !== "object") return;
    if (options.projectId) state.projectId = String(options.projectId).trim();
    if (options.apiBase) state.apiBase = String(options.apiBase).replace(/\/+$/, "");
    if (options.swPath) state.swPath = String(options.swPath);
  }

  async function fetchConfig() {
    if (!state.projectId) {
      throw new Error("NotifyBuff projectId is not configured.");
    }
    const res = await fetch(
      `${state.apiBase}/api/sdk/config/${encodeURIComponent(state.projectId)}`,
      { method: "GET" }
    );
    const json = await res.json();
    if (!res.ok || !json.success || !json.data?.vapidPublicKey) {
      throw new Error(json?.error?.message || "Failed to load NotifyBuff config.");
    }
    return json.data;
  }

  async function getRegistration() {
    const existing = await navigator.serviceWorker.getRegistration(state.swPath);
    if (existing) return existing;
    return navigator.serviceWorker.register(state.swPath);
  }

  let subscribePromise = null;

  function getOrCreateDeviceId() {
    const key = "nb_device_id";
    const existing = readStorage(key);
    if (existing && existing.length >= 8) return existing;
    let generated = "";
    try {
      if (global.crypto && typeof global.crypto.randomUUID === "function") {
        generated = global.crypto.randomUUID();
      }
    } catch {}
    if (!generated) {
      generated = `nb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    }
    writeStorage(key, generated);
    return generated;
  }

  async function subscribe() {
    if (subscribePromise) {
      return subscribePromise;
    }
    subscribePromise = runSubscribe();
    try {
      return await subscribePromise;
    } finally {
      subscribePromise = null;
    }
  }

  async function runSubscribe() {
    if (!isSupported()) {
      throw new Error("Web Push notifications are not supported in this browser.");
    }

    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Notification permission was not granted.");
    }

    const config = await fetchConfig();
    const registration = await getRegistration();
    await navigator.serviceWorker.ready;

    const expectedKey = urlBase64ToUint8Array(config.vapidPublicKey);
    let subscription = await registration.pushManager.getSubscription();

    let keysMatch = false;
    if (subscription && subscription.options && subscription.options.applicationServerKey) {
      const existingBytes = new Uint8Array(subscription.options.applicationServerKey);
      keysMatch =
        existingBytes.length === expectedKey.length &&
        existingBytes.every((val, idx) => val === expectedKey[idx]);
      if (!keysMatch) {
        await subscription.unsubscribe();
        subscription = null;
      }
    }

    if (subscription && keysMatch && isWidgetAccepted()) {
      markWidgetAccepted();
      return {
        subscribed: true,
        permission,
        alreadySubscribed: true,
      };
    }

    if (!subscription) {
      try {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: expectedKey,
        });
      } catch (subErr) {
        const msg = subErr instanceof Error ? subErr.message : "";
        if (msg.toLowerCase().includes("push service error")) {
          throw new Error(
            "Browser push service error. If using Brave, enable 'Use Google services for push messaging' in brave://settings/privacy, or test in Chrome/Edge."
          );
        }
        throw subErr;
      }
    }

    const subJson = subscription.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      throw new Error("Browser returned an incomplete push subscription.");
    }

    const res = await fetch(`${state.apiBase}/api/sdk/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicProjectId: state.projectId,
        origin: global.location.origin,
        deviceId: getOrCreateDeviceId(),
        timezone:
          typeof Intl !== "undefined"
            ? Intl.DateTimeFormat().resolvedOptions().timeZone
            : undefined,
        subscription: {
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys.p256dh,
            auth: subJson.keys.auth,
          },
        },
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || "Failed to register subscription.");
    }

    markWidgetAccepted();

    return {
      subscribed: true,
      permission,
      alreadySubscribed: Boolean(json.data?.alreadySubscribed),
    };
  }

  async function unsubscribe() {
    clearWidgetAccepted();

    if (!isSupported()) {
      return { unsubscribed: false };
    }

    const registration = await navigator.serviceWorker.getRegistration(state.swPath);
    if (!registration) {
      return { unsubscribed: false };
    }

    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      return { unsubscribed: false };
    }

    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();

    if (state.projectId) {
      await fetch(`${state.apiBase}/api/sdk/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicProjectId: state.projectId,
          origin: global.location.origin,
          endpoint,
        }),
      }).catch(() => {});
    }

    return { unsubscribed: true };
  }

  async function getStatus() {
    if (!isSupported()) {
      return { supported: false, permission: "unsupported", subscribed: false };
    }
    const registration = await navigator.serviceWorker.getRegistration(state.swPath);
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    return {
      supported: true,
      permission: Notification.permission,
      subscribed: Boolean(sub),
    };
  }

  async function setTags(tags, attributes) {
    if (!isSupported() || !state.projectId) return { tags: [] };
    const registration = await navigator.serviceWorker.getRegistration(state.swPath);
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    if (!sub) return { tags: [] };
    const res = await fetch(`${state.apiBase}/api/sdk/tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicProjectId: state.projectId,
        endpoint: sub.endpoint,
        tags: Array.isArray(tags) ? tags : [],
        attributes: attributes || undefined,
      }),
    });
    const json = await res.json();
    return json.data || { tags: [] };
  }

  async function trackEvent(eventName) {
    if (!isSupported() || !state.projectId || !eventName) return { queuedCount: 0 };
    const registration = await navigator.serviceWorker.getRegistration(state.swPath);
    const sub = registration ? await registration.pushManager.getSubscription() : null;
    if (!sub) return { queuedCount: 0 };
    const res = await fetch(`${state.apiBase}/api/sdk/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        publicProjectId: state.projectId,
        endpoint: sub.endpoint,
        eventName: String(eventName),
      }),
    });
    const json = await res.json();
    return json.data || { queuedCount: 0 };
  }

  function getStorageKeys() {
    const scope = state.projectId || "default";
    return {
      accepted: `nb_widget_accepted_${scope}`,
      dismissedAt: `nb_widget_dismissed_at_${scope}`,
    };
  }

  function readStorage(key) {
    try {
      const val = global.localStorage.getItem(key);
      if (val !== null) return val;
    } catch {}
    try {
      return global.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return;
    } catch {}
    try {
      global.sessionStorage.setItem(key, value);
    } catch {}
  }

  function removeStorage(key) {
    try {
      global.localStorage.removeItem(key);
    } catch {}
    try {
      global.sessionStorage.removeItem(key);
    } catch {}
  }

  function isWidgetAccepted() {
    const { accepted } = getStorageKeys();
    return readStorage(accepted) === "1";
  }

  function markWidgetAccepted() {
    const { accepted, dismissedAt } = getStorageKeys();
    writeStorage(accepted, "1");
    removeStorage(dismissedAt);
    if (typeof document !== "undefined") {
      const existing = document.getElementById("notifybuff-widget-root");
      if (existing) existing.remove();
    }
  }

  function clearWidgetAccepted() {
    const { accepted } = getStorageKeys();
    removeStorage(accepted);
  }

  function markWidgetDismissed() {
    const { dismissedAt } = getStorageKeys();
    writeStorage(dismissedAt, String(Date.now()));
  }

  function isWithinDismissCooldown(repromptHours) {
    const { dismissedAt } = getStorageKeys();
    const raw = readStorage(dismissedAt);
    if (!raw) return false;
    const hours = Number(repromptHours);
    if (hours === 0) return true;
    const effectiveHours = Number.isFinite(hours) && hours > 0 ? hours : 24;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= 0) return false;
    if (Date.now() - ts < effectiveHours * 3600 * 1000) {
      return true;
    }
    removeStorage(dismissedAt);
    return false;
  }

  function sendWidgetFunnelEvent(eventType, widgetStyle) {
    if (!state.projectId || !eventType) return;
    try {
      fetch(`${state.apiBase}/api/sdk/widget-event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          publicProjectId: state.projectId,
          eventType,
          widgetStyle: widgetStyle || "bell",
          deviceId: getOrCreateDeviceId(),
        }),
      }).catch(() => {});
    } catch {}
  }

  function renderOptInWidget(widget) {
    if (typeof document === "undefined" || !widget || !widget.enabled) return;
    if (document.getElementById("notifybuff-widget-root")) return;
    if (getPermission() !== "default") return;
    if (isWidgetAccepted() || isWithinDismissCooldown(widget.repromptHours)) return;

    const root = document.createElement("div");
    root.id = "notifybuff-widget-root";
    const color = /^#[0-9a-fA-F]{6}$/.test(widget.accentColor || "")
      ? widget.accentColor
      : "#4f46e5";

    const isTop = widget.style === "banner" || widget.position === "top";
    const isLeft = widget.position === "bottom-left";
    root.style.position = "fixed";
    root.style.zIndex = "2147483000";
    root.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

    if (widget.style === "banner") {
      root.style.top = "0";
      root.style.left = "0";
      root.style.right = "0";
      root.style.background = "#0f172a";
      root.style.color = "#ffffff";
      root.style.padding = "10px 16px";
      root.style.display = "flex";
      root.style.alignItems = "center";
      root.style.justifyContent = "center";
      root.style.gap = "12px";
      root.style.boxShadow = "0 4px 14px rgba(0,0,0,0.15)";
    } else {
      root.style[isTop ? "top" : "bottom"] = "20px";
      root.style[isLeft ? "left" : "right"] = "20px";
    }

    const dismiss = () => {
      sendWidgetFunnelEvent("dismissed", widget.style);
      markWidgetDismissed();
      root.remove();
    };

    const handleSubscribeClick = async () => {
      try {
        const res = await subscribe();
        if (!res || !res.alreadySubscribed) {
          sendWidgetFunnelEvent("accepted", widget.style);
        }
        root.remove();
      } catch {
        if (getPermission() === "denied") {
          sendWidgetFunnelEvent("rejected", widget.style);
          root.remove();
        } else if (getPermission() === "default") {
          dismiss();
        } else {
          root.remove();
        }
      }
    };

    const createPoweredBy = (lightText) => {
      const powered = document.createElement("div");
      powered.style.fontSize = "10px";
      powered.style.lineHeight = "1.2";
      powered.style.color = lightText ? "#94a3b8" : "#64748b";
      powered.style.display = "inline-flex";
      powered.style.alignItems = "center";
      powered.style.gap = "3px";

      const prefix = document.createElement("span");
      prefix.textContent = "Powered by";

      const link = document.createElement("a");
      link.href = state.apiBase || "https://notifybuff.com";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "NotifyBuff";
      link.style.color = lightText ? "#e2e8f0" : color;
      link.style.fontWeight = "600";
      link.style.textDecoration = "none";

      powered.appendChild(prefix);
      powered.appendChild(link);
      return powered;
    };

    if (widget.style === "bell") {
      const container = document.createElement("div");
      container.style.display = "flex";
      container.style.flexDirection = "column";
      container.style.alignItems = "center";
      container.style.gap = "4px";

      const wrap = document.createElement("div");
      wrap.style.position = "relative";
      wrap.style.display = "inline-block";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.title = widget.promptText || "Enable notifications";
      btn.setAttribute("aria-label", widget.promptText || "Enable notifications");
      btn.style.width = "48px";
      btn.style.height = "48px";
      btn.style.borderRadius = "9999px";
      btn.style.border = "none";
      btn.style.background = color;
      btn.style.color = "#ffffff";
      btn.style.cursor = "pointer";
      btn.style.boxShadow = "0 8px 24px rgba(15, 23, 42, 0.25)";
      btn.style.fontSize = "20px";
      btn.textContent = "🔔";
      btn.onclick = handleSubscribeClick;

      const closeBell = document.createElement("button");
      closeBell.type = "button";
      closeBell.textContent = "×";
      closeBell.title = "Dismiss";
      closeBell.setAttribute("aria-label", "Dismiss notifications prompt");
      closeBell.style.position = "absolute";
      closeBell.style.top = "-6px";
      closeBell.style.right = "-6px";
      closeBell.style.width = "20px";
      closeBell.style.height = "20px";
      closeBell.style.borderRadius = "9999px";
      closeBell.style.border = "none";
      closeBell.style.background = "#0f172a";
      closeBell.style.color = "#ffffff";
      closeBell.style.fontSize = "12px";
      closeBell.style.lineHeight = "20px";
      closeBell.style.padding = "0";
      closeBell.style.cursor = "pointer";
      closeBell.style.boxShadow = "0 2px 6px rgba(15, 23, 42, 0.3)";
      closeBell.onclick = (e) => {
        e.stopPropagation();
        dismiss();
      };

      wrap.appendChild(btn);
      wrap.appendChild(closeBell);

      const bellPowered = createPoweredBy(true);
      bellPowered.style.fontSize = "9px";
      bellPowered.style.background = "rgba(15, 23, 42, 0.85)";
      bellPowered.style.padding = "2px 7px";
      bellPowered.style.borderRadius = "9999px";
      bellPowered.style.boxShadow = "0 2px 6px rgba(15, 23, 42, 0.2)";

      container.appendChild(wrap);
      container.appendChild(bellPowered);
      root.appendChild(container);
    } else {
      const box = document.createElement("div");
      if (widget.style === "card") {
        box.style.background = "#ffffff";
        box.style.color = "#0f172a";
        box.style.border = "1px solid #e2e8f0";
        box.style.borderRadius = "12px";
        box.style.padding = "14px 16px";
        box.style.maxWidth = "320px";
        box.style.boxShadow = "0 12px 30px rgba(15, 23, 42, 0.16)";
      } else {
        box.style.display = "flex";
        box.style.alignItems = "center";
        box.style.gap = "12px";
      }

      const text = document.createElement("span");
      text.textContent = widget.promptText || "Get instant updates!";
      text.style.fontSize = "13px";
      text.style.fontWeight = "600";
      if (widget.style === "card") {
        text.style.display = "block";
        text.style.marginBottom = "10px";
      }

      const allowBtn = document.createElement("button");
      allowBtn.type = "button";
      allowBtn.textContent = widget.buttonText || "Allow Notifications";
      allowBtn.style.background = color;
      allowBtn.style.color = "#ffffff";
      allowBtn.style.border = "none";
      allowBtn.style.borderRadius = "8px";
      allowBtn.style.padding = "7px 12px";
      allowBtn.style.fontSize = "12px";
      allowBtn.style.fontWeight = "600";
      allowBtn.style.cursor = "pointer";
      allowBtn.onclick = handleSubscribeClick;

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "Later";
      closeBtn.style.background = "transparent";
      closeBtn.style.color = widget.style === "card" ? "#64748b" : "#cbd5e1";
      closeBtn.style.border = "none";
      closeBtn.style.marginLeft = "8px";
      closeBtn.style.fontSize = "12px";
      closeBtn.style.cursor = "pointer";
      closeBtn.onclick = dismiss;

      box.appendChild(text);
      box.appendChild(allowBtn);
      box.appendChild(closeBtn);
      const powered = createPoweredBy(widget.style !== "card");
      if (widget.style === "card") {
        powered.style.display = "flex";
        powered.style.marginTop = "10px";
        powered.style.paddingTop = "8px";
        powered.style.borderTop = "1px solid #f1f5f9";
      } else {
        powered.style.marginLeft = "8px";
      }
      box.appendChild(powered);
      root.appendChild(box);
    }

    document.body.appendChild(root);
    sendWidgetFunnelEvent("impression", widget.style);
  }

  async function autoMountWidget() {
    if (!state.projectId || !isSupported()) return;
    if (isWidgetAccepted()) return;
    try {
      const status = await getStatus();
      if (!status.supported || status.subscribed || status.permission !== "default") {
        if (status.subscribed || status.permission === "granted") {
          markWidgetAccepted();
        }
        return;
      }
      const config = await fetchConfig();
      if (!config.optInWidget || !config.optInWidget.enabled) return;
      if (isWithinDismissCooldown(config.optInWidget.repromptHours)) return;
      const delayMs = Math.max(0, Number(config.optInWidget.delaySeconds || 0)) * 1000;
      setTimeout(() => renderOptInWidget(config.optInWidget), delayMs);
    } catch {}
  }

  if (typeof document !== "undefined" && state.projectId) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", autoMountWidget);
    } else {
      void autoMountWidget();
    }
  }

  global.NotifyBuff = {
    init,
    isSupported,
    getPermission,
    subscribe,
    unsubscribe,
    getStatus,
    setTags,
    trackEvent,
  };
})(window);
