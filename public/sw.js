/* Service worker : tout le jeu est mis en cache dès l'installation (liste precache.json écrite à la
   construction), pour jouer sans connexion. La page est d'abord demandée au réseau (nouvelle
   version), le reste est servi depuis le cache. */
const CACHE = 'boum-friends-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      let files = ['./', './index.html', './manifest.webmanifest'];
      try {
        const r = await fetch('./precache.json', { cache: 'no-store' });
        if (r.ok) files = files.concat(await r.json());
      } catch {
        /* hors ligne pendant l'installation : on garde l'essentiel */
      }
      // par petits paquets : un fichier manquant ne bloque pas les autres
      for (let i = 0; i < files.length; i += 20)
        await Promise.all(files.slice(i, i + 20).map((f) => c.add(f).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }),
  );
});
