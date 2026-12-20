/* NotifyBuff Customer-Origin Service Worker */

function sendPushTrackingEvent(payload, eventType, action) {
  if (!payload || !payload.clickEndpoint || !payload.campaignId || !payload.publicProjectId) {
    return Promise.resolve();
  }
  return self.registration.pushManager
    .getSubscription()
    .then((sub) =>
      fetch(payload.clickEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          publicProjectId: payload.publicProjectId,
          campaignId: payload.campaignId,
          endpoint: sub ? sub.endpoint : undefined,
          eventType,
          action,
        }),
      })
    )
    .catch(() => {});
}

self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : "New notification";

  const actions = Array.isArray(data.actions)
    ? data.actions
        .filter((a) => a && typeof a.action === "string" && typeof a.title === "string")
        .slice(0, 2)
        .map((a) => ({ action: a.action, title: a.title }))
    : undefined;

  const actionUrls = {};
  if (Array.isArray(data.actions)) {
    for (const a of data.actions) {
      if (a && typeof a.action === "string" && typeof a.url === "string" && a.url) {
        actionUrls[a.action] = a.url;
      }
    }
  }

  const options = {
    body: typeof data.body === "string" ? data.body : "",
    icon: typeof data.icon === "string" && data.icon ? data.icon : "/favicon.ico",
    image: typeof data.image === "string" && data.image ? data.image : undefined,
    actions: actions && actions.length > 0 ? actions : undefined,
    data: {
      url: typeof data.url === "string" && data.url ? data.url : self.location.origin,
      actionUrls,
      campaignId: typeof data.campaignId === "string" ? data.campaignId : undefined,
      publicProjectId:
        typeof data.publicProjectId === "string" ? data.publicProjectId : undefined,
      clickEndpoint:
        typeof data.clickEndpoint === "string" ? data.clickEndpoint : undefined,
    },
  };

  event.waitUntil(
    self.registration
      .showNotification(title, options)
      .then(() => sendPushTrackingEvent(options.data, "impression"))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const payload = event.notification.data || {};
  const actionUrl =
    event.action && payload.actionUrls && payload.actionUrls[event.action]
      ? payload.actionUrls[event.action]
      : payload.url;
  let targetUrl;

  try {
    targetUrl = new URL(actionUrl || self.location.origin, self.location.origin);
  } catch {
    return;
  }

  const isLocalhost =
    targetUrl.hostname === "localhost" || targetUrl.hostname === "127.0.0.1";

  if (targetUrl.protocol !== "https:" && !isLocalhost) {
    return;
  }

  const tasks = [
    sendPushTrackingEvent(payload, "click", event.action || "body"),
  ];

  tasks.push(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === targetUrl.href && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl.href);
      }
      return undefined;
    })
  );

  event.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclose", (event) => {
  const payload = event.notification.data || {};
  event.waitUntil(sendPushTrackingEvent(payload, "dismiss"));
});
