import type { JuzAmmaCatalog, Reciter, Timing } from './types';

export const AUDIO_CACHE = 'ayahgarden-audio-v1';
export const TIMING_CACHE = 'ayahgarden-timings-v1';

const base = import.meta.env.BASE_URL;
const timingMemory = new Map<string, Timing[]>();
let catalogPromise: Promise<JuzAmmaCatalog> | null = null;

export function loadCatalog(): Promise<JuzAmmaCatalog> {
  if (!catalogPromise) {
    catalogPromise = fetch(`${base}data/juz-amma.json`).then((r) => {
      if (!r.ok) throw new Error(`Could not load catalog (${r.status})`);
      return r.json();
    });
  }
  return catalogPromise;
}

export function audioUrl(reciter: Reciter, surahId: number): string {
  return `${reciter.server}${String(surahId).padStart(3, '0')}.mp3`;
}

export function timingApiUrl(reciterId: string, surahId: number): string {
  return `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahId}&read=${reciterId}`;
}

export function normalizeTimings(payload: unknown, ayahCount: number): Timing[] {
  const raw: any[] = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as any)?.ayahs)
      ? (payload as any).ayahs
      : [];
  const rows: Timing[] = [];
  for (const r of raw) {
    const ayah = Number(r.ayah ?? r.ayah_number ?? r.id);
    const start_ms = Number(r.start_time ?? r.start_ms ?? 0);
    const end_ms = Number(r.end_time ?? r.end_ms ?? 0);
    if (!Number.isFinite(ayah) || ayah < 1 || ayah > ayahCount) continue;
    if (!Number.isFinite(start_ms) || !Number.isFinite(end_ms) || end_ms <= start_ms) continue;
    rows.push({ ayah, start_ms, end_ms });
  }
  rows.sort((a, b) => a.ayah - b.ayah);
  return rows;
}

export async function loadTimings(
  reciterId: string,
  surahId: number,
  ayahCount: number
): Promise<Timing[]> {
  const key = `${reciterId}:${surahId}`;
  const mem = timingMemory.get(key);
  if (mem) return mem;

  const url = timingApiUrl(reciterId, surahId);
  if ('caches' in window) {
    try {
      const c = await caches.open(TIMING_CACHE);
      const hit = await c.match(url);
      if (hit) {
        const parsed = normalizeTimings(await hit.json(), ayahCount);
        if (parsed.length) {
          timingMemory.set(key, parsed);
          return parsed;
        }
      }
    } catch {}
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ayah timings (${res.status})`);
  const text = await res.text();
  if ('caches' in window) {
    try {
      const c = await caches.open(TIMING_CACHE);
      await c.put(url, new Response(text, { headers: { 'Content-Type': 'application/json' } }));
    } catch {}
  }
  const parsed = normalizeTimings(JSON.parse(text), ayahCount);
  timingMemory.set(key, parsed);
  return parsed;
}

export async function isSurahDownloaded(reciter: Reciter, surahId: number): Promise<boolean> {
  if (!('caches' in window)) return false;
  try {
    const c = await caches.open(AUDIO_CACHE);
    const hit = await c.match(audioUrl(reciter, surahId));
    return !!hit;
  } catch {
    return false;
  }
}

export async function listDownloadedUrls(): Promise<Set<string>> {
  const set = new Set<string>();
  if (!('caches' in window)) return set;
  try {
    const c = await caches.open(AUDIO_CACHE);
    for (const req of await c.keys()) set.add(req.url);
  } catch {}
  return set;
}

export async function downloadSurahOffline(
  reciter: Reciter,
  surahId: number,
  ayahCount: number,
  onProgress?: (pct: number) => void
): Promise<void> {
  // 1. Cache timings first
  await loadTimings(reciter.id, surahId, ayahCount);
  onProgress?.(15);

  // 2. Fetch and store MP3 in CacheStorage
  const url = audioUrl(reciter, surahId);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Audio download failed (${r.status})`);

  let blob: Blob;
  if (r.body) {
    const total = Number(r.headers.get('content-length')) || 0;
    const reader = r.body.getReader();
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(new Uint8Array(value));
      loaded += value.length;
      if (total > 0) {
        onProgress?.(Math.min(99, 15 + Math.round((loaded / total) * 84)));
      }
    }
    blob = new Blob(parts, { type: 'audio/mpeg' });
  } else {
    blob = await r.blob();
  }

  const c = await caches.open(AUDIO_CACHE);
  await c.put(
    url,
    new Response(blob, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    })
  );
  onProgress?.(100);
}

export async function removeSurahOffline(reciter: Reciter, surahId: number): Promise<void> {
  if (!('caches' in window)) return;
  const c = await caches.open(AUDIO_CACHE);
  await c.delete(audioUrl(reciter, surahId));
}

export async function getOfflineCacheBytes(): Promise<number> {
  if (!('caches' in window)) return 0;
  try {
    const c = await caches.open(AUDIO_CACHE);
    let total = 0;
    for (const req of await c.keys()) {
      const res = await c.match(req);
      if (res) {
        total += Number(res.headers.get('content-length')) || (await res.blob()).size;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export async function clearOfflineAudio(): Promise<void> {
  if (!('caches' in window)) return;
  await caches.delete(AUDIO_CACHE);
}

export async function getPlayableAudioUrl(reciter: Reciter, surahId: number): Promise<{ url: string; revoke?: () => void }> {
  const remote = audioUrl(reciter, surahId);
  if ('caches' in window) {
    try {
      const c = await caches.open(AUDIO_CACHE);
      const hit = await c.match(remote);
      if (hit) {
        const blobUrl = URL.createObjectURL(await hit.blob());
        return { url: blobUrl, revoke: () => URL.revokeObjectURL(blobUrl) };
      }
    } catch {}
  }
  return { url: remote };
}
