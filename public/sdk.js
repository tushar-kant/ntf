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

  global.NotifyBuff = {
    init,
    isSupported,
    getPermission,
    subscribe,
    unsubscribe,
    getStatus,
  };
})(window);
