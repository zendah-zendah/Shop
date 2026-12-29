const CACHE_NAME = "alam-altaqnia-pos-v20261229-r2";
const SCOPE_PREFIX = "/Shop/";
const ASSETS = [
  "/Shop/",
  "/Shop/index.html",
  "/Shop/manifest.json",
  "/Shop/icon.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // عدم اعتراض طلبات Firebase والخدمات الخارجية أو ملف sw.js نفسه
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) {
    return;
  }

  const isHtml =
    req.mode === "navigate" ||
    url.pathname === "/Shop/" ||
    url.pathname.endsWith("/index.html") ||
    (req.headers.get("accept") || "").includes("text/html");

  if (isHtml) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-store" }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put("/Shop/index.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match("/Shop/index.html"))
        )
    );
    return;
  }

  if (url.pathname.startsWith(SCOPE_PREFIX)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
