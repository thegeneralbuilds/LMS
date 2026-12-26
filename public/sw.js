const CACHE_NAME = "lms-shell-v2";
const APP_SCOPE = self.registration.scope;
const OFFLINE_URL = new URL("./", APP_SCOPE).href;
const ASSETS_DIRECTORY = new URL("assets/", APP_SCOPE).pathname;
const STATIC_ASSET_URLS = new Set([
  new URL("lms-icon.svg", APP_SCOPE).href,
  new URL("lms-icon-192.png", APP_SCOPE).href,
  new URL("lms-icon-512.png", APP_SCOPE).href,
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        new Request(OFFLINE_URL, { cache: "reload" }),
        ...STATIC_ASSET_URLS,
      ]),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("lms-shell-") && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const requestUrl = new URL(request.url);

  if (
    request.method !== "GET" ||
    requestUrl.origin !== self.location.origin ||
    !requestUrl.href.startsWith(APP_SCOPE)
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const offlinePage = await cache.match(OFFLINE_URL);
        return (
          offlinePage ??
          new Response("LMS is offline.", {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      }),
    );
    return;
  }

  if (
    !requestUrl.pathname.startsWith(ASSETS_DIRECTORY) &&
    !STATIC_ASSET_URLS.has(requestUrl.href)
  ) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    }),
  );
});