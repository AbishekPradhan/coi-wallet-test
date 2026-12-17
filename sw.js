// Lets the wallet open without internet. Online it always fetches the
// newest copy; offline it falls back to the last copy it saved.
const CACHE = "coi-wallet-v2";
const SHELL = [
  "./", "./index.html", "./app.js", "./style.css",
  "./manifest.webmanifest", "./icon-192.png", "./icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // The cancellation list is never answered from the offline copy.
  if (new URL(event.request.url).pathname.endsWith("/revocation-list.json")) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy));
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((r) => r || caches.match("./index.html")),
      ),
  );
});