// Word splitting + word timing for the gentle karaoke-style highlight.
//
// The highlight is an estimate, not exact word timing: MP3Quran only publishes ayah windows.
// Within an ayah window we
//   1. leave out an opening Basmala that is printed with ayah 1 but not recited inside its window,
//   2. trim leading/trailing silence inside the window when we know it (precomputed pause data),
//   3. split the window at the reciter's pauses that line up with waqf marks (precomputed), or,
//      without pause data, reserve a short nominal pause at each waqf mark placed proportionally,
//   4. share each segment's time between its words by letter weight.

const ARABIC_LETTER = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3\u06FA-\u06FC]/;
const MADD_LETTER = /[\u0627\u0648\u064A\u0622\u0649\u0671]/; // ا و ي آ ى ٱ
/** Waqf / pause signs (ۖ ۗ ۘ ۙ ۚ ۛ ۜ). */
const WAQF_MARK = /[\u06D6-\u06DC]/;

/** Split an ayah into whitespace-separated words, keeping every harakat attached to its word. */
export function splitWords(arabic: string): string[] {
  const out: string[] = [];
  for (const tok of arabic.split(/\s+/)) {
    if (!tok) continue;
    // Pause / rub-el-hizb marks (ۖ ۗ ۚ ۞ …) stand alone in the text; glue them to the previous word
    // so they are never highlighted as a "word" and RTL rendering stays natural.
    if (!ARABIC_LETTER.test(tok) && out.length) out[out.length - 1] += " " + tok;
    else out.push(tok);
  }
  return out;
}

/** Weight ≈ spoken length: base letters count 1, madd letters (ا و ي آ ى ٱ) count 1.6. */
export function wordWeight(word: string): number {
  let w = 0;
  for (const ch of word) {
    if (MADD_LETTER.test(ch)) w += 1.6;
    else if (ARABIC_LETTER.test(ch)) w += 1;
  }
  return Math.max(0.8, w);
}

/** Cumulative boundaries in 0..1 for each word of an ayah. */
export function wordBoundaries(words: string[]): number[] {
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const out: number[] = [];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    out.push(acc / total);
  }
  return out;
}

/** Index of the word being recited at fraction f (0..1) through the ayah. */
export function wordIndexAt(boundaries: number[], f: number): number {
  if (!boundaries.length) return -1;
  if (f <= 0) return 0;
  for (let i = 0; i < boundaries.length; i++) if (f < boundaries[i]) return i;
  return boundaries.length - 1;
}

const skeleton = (w: string) =>
  Array.from(w)
    .filter((ch) => ARABIC_LETTER.test(ch))
    .join("")
    .replace(/\u0671/g, "\u0627");

/**
 * Number of leading words of ayah 1 that are the opening Basmala printed together with it
 * (4), or 0. Surah 1 (where the Basmala is ayah 1) and surah 9 (no Basmala) return 0.
 */
export function openingBasmalaWords(words: string[], surahId: number, ayah: number): number {
  if (ayah !== 1 || surahId === 1 || surahId === 9 || words.length <= 4) return 0;
  return skeleton(words[0]) === "بسم" && skeleton(words[1]) === "الله" ? 4 : 0;
}

/** Precomputed anchors for one ayah (public/data/pauses/<reader>/surah-XXX.json). */
export interface AyahAnchors {
  /** Leading silence inside the ayah window, ms. */
  lead?: number;
  /** Trailing silence inside the ayah window, ms. */
  trail?: number;
  /** Reciter pauses aligned to waqf marks: [wordIndex the pause follows, pauseStartMs, pauseEndMs]. */
  pauses?: [number, number, number][];
  /** The opening Basmala is printed with ayah 1 but lies outside (or is absent from) its window. */
  basmalaOutside?: boolean;
}
export interface SurahAnchors {
  reader: string;
  surah: number;
  ayahs: Record<string, AyahAnchors>;
}

export interface TimelineOptions {
  surahId: number;
  ayah: number;
  startMs: number;
  endMs: number;
  anchors?: AyahAnchors | null;
  /**
   * Whether the opening Basmala audio is inside ayah 1's window (e.g. MP3Quran ayah-0 row folded in).
   * Used only when there is no precomputed `basmalaOutside` flag.
   */
  basmalaInWindow?: boolean;
  /** Nominal pause reserved at each waqf mark when no pause data exists, ms. */
  fallbackWaqfPauseMs?: number;
}

export interface WordSpan {
  /** Index into splitWords(ayah). */
  word: number;
  startMs: number;
  endMs: number;
}

export interface WordTimeline {
  spans: WordSpan[];
  /** Displayed leading words that are not recited in this window (opening Basmala). */
  untimedLeading: number;
}

const NOMINAL_WAQF_PAUSE_MS = 450;

/** Build estimated [start, end] spans for each recited word of an ayah. */
export function buildWordTimeline(words: string[], o: TimelineOptions): WordTimeline {
  const a = o.anchors || undefined;
  const basmala = openingBasmalaWords(words, o.surahId, o.ayah);
  let skip = 0;
  if (basmala) {
    if (a?.basmalaOutside) skip = basmala;
    else if (!o.basmalaInWindow) {
      // No ayah-0 row was folded in, so the Basmala is either before the window or not recited.
      skip = basmala;
    }
  }
  const weights = words.map(wordWeight);
  let s0 = o.startMs;
  let s1 = o.endMs;
  if (a?.lead && a.lead > 0) s0 += a.lead;
  if (a?.trail && a.trail > 0) s1 -= a.trail;
  if (s1 - s0 < 300) {
    s0 = o.startMs;
    s1 = o.endMs;
  }
  const last = words.length - 1;
  const waqf: number[] = [];
  for (let i = skip; i < last; i++) if (WAQF_MARK.test(words[i])) waqf.push(i);

  // Cuts: [afterWord, pauseStart, pauseEnd]
  let cuts: [number, number, number][] = [];
  const measured = (a?.pauses || []).filter(
    ([q, ps, pe]) => q >= skip && q < last && pe > ps && ps >= o.startMs - 50 && pe <= o.endMs + 50,
  );
  if (measured.length) {
    cuts = measured
      .map(([q, ps, pe]) => [q, Math.max(s0, ps), Math.min(s1, pe)] as [number, number, number])
      .sort((x, y) => x[0] - y[0]);
    // keep monotonic
    cuts = cuts.filter((c, i) => i === 0 || c[0] > cuts[i - 1][0]);
  } else if (waqf.length) {
    const nominal = o.fallbackWaqfPauseMs ?? NOMINAL_WAQF_PAUSE_MS;
    const pause = Math.min(nominal, Math.max(0, (s1 - s0) * 0.08));
    const avail = Math.max(300, s1 - s0 - pause * waqf.length);
    const total = weights.slice(skip).reduce((x, y) => x + y, 0) || 1;
    let shift = 0;
    for (const q of waqf) {
      const frac = weights.slice(skip, q + 1).reduce((x, y) => x + y, 0) / total;
      const ps = s0 + frac * avail + shift;
      cuts.push([q, ps, ps + pause]);
      shift += pause;
    }
  }

  const spans: WordSpan[] = [];
  let segStart = skip;
  let t = s0;
  for (const [q, ps, pe] of [...cuts, [last, s1, s1] as [number, number, number]]) {
    if (q < segStart) continue;
    let wsum = 0;
    for (let i = segStart; i <= q; i++) wsum += weights[i];
    wsum = wsum || 1;
    let acc = 0;
    const segEnd = Math.max(t, ps);
    for (let i = segStart; i <= q; i++) {
      const startMs = t + (acc / wsum) * (segEnd - t);
      acc += weights[i];
      const endMs = t + (acc / wsum) * (segEnd - t);
      spans.push({ word: i, startMs, endMs });
    }
    segStart = q + 1;
    t = Math.max(segEnd, pe);
  }
  return { spans, untimedLeading: skip };
}

/**
 * Word index (into splitWords) lit at time ms, or -1 when nothing should be lit:
 * before the ayah starts, or once the ayah window has ended (gap before the next ayah).
 */
export function litWordAt(tl: WordTimeline, ms: number, ayahStartMs: number, ayahEndMs: number): number {
  if (!tl.spans.length) return -1;
  if (ms < ayahStartMs || ms > ayahEndMs) return -1;
  let lit = tl.spans[0].word;
  for (const s of tl.spans) {
    if (ms >= s.startMs) lit = s.word;
    else break;
  }
  return lit;
}
