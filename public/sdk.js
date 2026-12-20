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

  async function subscribe() {
    if (!isSupported()) {
      throw new Error("Web Push notifications are not supported in this browser.");
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Notification permission was not granted.");
    }

    const config = await fetchConfig();
    const registration = await getRegistration();
    await navigator.serviceWorker.ready;

    const expectedKey = urlBase64ToUint8Array(config.vapidPublicKey);
    let subscription = await registration.pushManager.getSubscription();

    if (subscription && subscription.options && subscription.options.applicationServerKey) {
      const existingBytes = new Uint8Array(subscription.options.applicationServerKey);
      const keysMatch =
        existingBytes.length === expectedKey.length &&
        existingBytes.every((val, idx) => val === expectedKey[idx]);
      if (!keysMatch) {
        await subscription.unsubscribe();
        subscription = null;
      }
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

    return {
      subscribed: true,
      permission,
    };
  }

  async function unsubscribe() {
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

  function renderOptInWidget(widget) {
    if (typeof document === "undefined" || !widget || !widget.enabled) return;
    if (document.getElementById("notifybuff-widget-root")) return;
    try {
      if (global.sessionStorage.getItem("nb_widget_dismissed") === "1") return;
    } catch {}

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
      try {
        global.sessionStorage.setItem("nb_widget_dismissed", "1");
      } catch {}
      root.remove();
    };

    if (widget.style === "bell") {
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
      btn.onclick = async () => {
        try {
          await subscribe();
          root.remove();
        } catch {}
      };
      root.appendChild(btn);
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
      allowBtn.onclick = async () => {
        try {
          await subscribe();
          root.remove();
        } catch {}
      };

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
      root.appendChild(box);
    }

    document.body.appendChild(root);
  }

  async function autoMountWidget() {
    if (!state.projectId || !isSupported()) return;
    try {
      const status = await getStatus();
      if (!status.supported || status.subscribed || status.permission !== "default") return;
      const config = await fetchConfig();
      if (!config.optInWidget || !config.optInWidget.enabled) return;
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
