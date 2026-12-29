const CACHE_NAME = "altaknya-v20261229-1";
const SCOPE_PREFIX = "/Shop/";
const STATIC_ASSETS = [
  "/Shop/manifest.json",
  "/Shop/icon.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // لا تتدخل في طلبات Firebase أو CDN أو النطاقات الخارجية
  if (url.origin !== self.location.origin) return;

  // لا تتدخل في ملف Service Worker نفسه
  if (url.pathname.endsWith("/sw.js")) return;

  const isHtmlRequest =
    req.mode === "navigate" ||
    url.pathname === "/Shop/" ||
    url.pathname.endsWith("/index.html") ||
    (req.headers.get("accept") || "").includes("text/html");

  if (isHtmlRequest) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-store" }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match("/Shop/index.html"))
        )
    );
    return;
  }

  // للملفات الثابتة داخل /Shop/ (الأيقونة والمانيفست)
  if (url.pathname.startsWith(SCOPE_PREFIX)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkUpdate = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkUpdate;
      })
    );
  }
});
