/* NotifyBuff Customer-Origin Service Worker */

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

  const options = {
    body: typeof data.body === "string" ? data.body : "",
    icon: typeof data.icon === "string" && data.icon ? data.icon : "/favicon.ico",
    image: typeof data.image === "string" && data.image ? data.image : undefined,
    data: {
      url: typeof data.url === "string" && data.url ? data.url : self.location.origin,
      campaignId: typeof data.campaignId === "string" ? data.campaignId : undefined,
      publicProjectId:
        typeof data.publicProjectId === "string" ? data.publicProjectId : undefined,
      clickEndpoint:
        typeof data.clickEndpoint === "string" ? data.clickEndpoint : undefined,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const payload = event.notification.data || {};
  let targetUrl;

  try {
    targetUrl = new URL(payload.url || self.location.origin, self.location.origin);
  } catch {
    return;
  }

  const isLocalhost =
    targetUrl.hostname === "localhost" || targetUrl.hostname === "127.0.0.1";

  if (targetUrl.protocol !== "https:" && !isLocalhost) {
    return;
  }

  const tasks = [];

  if (payload.clickEndpoint && payload.campaignId && payload.publicProjectId) {
    tasks.push(
      self.registration.pushManager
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
            }),
          })
        )
        .catch(() => {})
    );
  }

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
