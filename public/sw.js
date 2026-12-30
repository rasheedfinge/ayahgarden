const SHELL = 'ayahgarden-shell-v1';
const AUDIO = 'ayahgarden-audio-v1';
const TIMINGS = 'ayahgarden-timings-v1';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await c.addAll([
      './',
      './index.html',
      './manifest.webmanifest',
      './favicon.svg',
      './icon-192.png',
      './icon-512.png',
      './apple-touch-icon.png',
      './data/juz-amma.json',
      './privacy.html',
      './support.html',
    ]);
    try {
      const htmlRes = await c.match('./index.html');
      if (htmlRes) {
        const html = await htmlRes.text();
        const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
        if (assets.length) await c.addAll(assets);
      }
    } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('ayahgarden-shell-') && k !== SHELL) {
        await caches.delete(k);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);

  // Offline audio with HTTP Range 206 support (required for iOS Safari audio seeking)
  if (u.pathname.endsWith('.mp3')) {
    e.respondWith(
      caches.open(AUDIO).then(async (c) => {
        const hit = await c.match(u.href);
        if (!hit) return fetch(e.request);
        const range = e.request.headers.get('range');
        if (!range) return hit;
        const b = await hit.arrayBuffer();
        const m = /bytes=(\d+)-(\d*)/.exec(range);
        if (!m) return hit;
        const start = Number(m[1]);
        const end = m[2] ? Math.min(Number(m[2]), b.byteLength - 1) : b.byteLength - 1;
        if (start >= b.byteLength) {
          return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.byteLength } });
        }
        return new Response(b.slice(start, end + 1), {
          status: 206,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Content-Length': String(end - start + 1),
            'Content-Range': 'bytes ' + start + '-' + end + '/' + b.byteLength,
            'Accept-Ranges': 'bytes',
          },
        });
      })
    );
    return;
  }

  // MP3Quran ayah timings cache-first
  if (u.hostname.includes('mp3quran.net') && u.pathname.includes('ayat_timing')) {
    e.respondWith(
      caches.open(TIMINGS).then(async (c) => {
        const hit = await c.match(u.href);
        if (hit) return hit;
        const r = await fetch(e.request);
        if (r.ok) await c.put(u.href, r.clone());
        return r;
      })
    );
    return;
  }

  // Google Fonts cache-first
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(SHELL).then(async (c) => {
        const hit = await c.match(e.request);
        if (hit) return hit;
        const r = await fetch(e.request);
        if (r.ok || r.type === 'opaque') await c.put(e.request, r.clone());
        return r;
      })
    );
    return;
  }

  // Same-origin shell cache-first with network fallback
  if (u.origin === location.origin) {
    e.respondWith(
      caches.match(e.request).then(
        (hit) =>
          hit ||
          fetch(e.request)
            .then((r) => {
              if (r.ok) {
                const copy = r.clone();
                caches.open(SHELL).then((c) => c.put(e.request, copy));
              }
              return r;
            })
            .catch(() => (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
      )
    );
  }
});
