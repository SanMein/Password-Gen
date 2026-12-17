const CACHE_NAME = "password-gen-shell-v0.3.0-wolframium";
const APP_SHELL = [
  "./",
  "./index.html",
  "./404.html",
  "./about.html",
  "./sources.html",
  "./privacy.html",
  "./accessibility.html",
  "./terms.html",
  "./manifest.webmanifest",
  "./theme-wolframium-light.webmanifest",
  "./theme-wolframium-dark.webmanifest",
  "./theme-uranium-light.webmanifest",
  "./theme-uranium-dark.webmanifest",
  "./theme-aurum-light.webmanifest",
  "./theme-aurum-dark.webmanifest",
  "./theme-argentum-light.webmanifest",
  "./theme-argentum-dark.webmanifest",
  "./theme-cuprum-light.webmanifest",
  "./theme-cuprum-dark.webmanifest",
  "./assets/css/theme.css",
  "./assets/css/style.css",
  "./assets/js/theme.js",
  "./assets/js/app.js",
  "./assets/js/info.js",
  "./assets/data/wordlists.js",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("password-gen-") && name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await caches.match(request);
        return cached || await caches.match("./index.html");
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      return new Response("Offline resource unavailable", { status: 503, statusText: "Offline" });
    }
  })());
});
