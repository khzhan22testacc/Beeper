// Bump CACHE when you upload a new version so phones pick up the update.
const CACHE = 'beeper-v17-lab-v3-missions-track';
const ASSETS = [
  './', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  'fonts/vt323-latin-400-normal.woff2',
  'lab/core.js', 'lab/dex.js', 'lab/extra.js', 'lab/sets.js', 'lab/game.js', 'lab/lab.css',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// App code (the page, app.js, styles.css, manifest) is network-first: when online, every launch gets
// the newest version, so updates show up without closing the app twice. If the network is slow
// (>3 s) or offline, the saved copy is used. Fonts and icons rarely change, so they stay cache-first.
const NETWORK_FIRST = /\/(index\.html|app\.js|styles\.css|manifest\.webmanifest|lab\/[\w-]+\.(js|css))?$/;
const TIMEOUT_MS = 3000;

function networkFirst(req) {
  return caches.open(CACHE).then(cache => new Promise(resolve => {
    let done = false;
    const fallback = () => cache.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? cache.match('index.html') : Response.error()));
    const timer = setTimeout(() => { if (!done) { done = true; fallback().then(resolve); } }, TIMEOUT_MS);
    fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(req, res.clone());
      if (!done) { done = true; clearTimeout(timer); resolve(res.ok ? res : fallback()); }
    }).catch(() => { if (!done) { done = true; clearTimeout(timer); fallback().then(resolve); } });
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Shared banks always come from the network; the app stores them itself for offline use.
  if (url.pathname.includes('/banks/')) return;
  if (req.mode === 'navigate' || NETWORK_FIRST.test(url.pathname)) { e.respondWith(networkFirst(req)); return; }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => Response.error()))
  );
});
