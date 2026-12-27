// Ye file app ko internet ke baghair chalati hai
const CACHE = 'dukaan-v1';
const FILES = ['./', 'index.html', 'app.css', 'alpine.js', 'manifest.json',
  'fonts/figtree.woff2', 'fonts/urdu-400.woff2', 'fonts/urdu-700.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png'];

// Pehli dafa: sab files phone mein save
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Purana version saaf
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('dukaan-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true })
    .then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));

  // Fonts aur icons: seedha phone se
  if (/\.(woff2|png)$/.test(url.pathname)) {
    e.respondWith(saved().then(r => r || fetch(e.request)));
    return;
  }

  // Baqi files: internet se nayi. Internet band ya 3 second se slow ho to phone wali
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(e.request, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved);
  e.respondWith(Promise.race([fresh, slow]).catch(() => undefined)
    .then(r => r || saved()).then(r => r || fresh));
});
