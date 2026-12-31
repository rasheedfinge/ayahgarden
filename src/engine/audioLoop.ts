import { useCallback, useEffect, useRef, useState } from 'react';
import { getPlayableAudioUrl, loadTimings } from './dataLoader';
import { splitWords, buildWordTimeline, litWordAt, type WordTimeline } from './words';
import type { BigStage, LittleStep, ReaderMode, Reciter, Surah, Timing } from './types';

export interface LoopPlaybackState {
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  /** Little mode step */
  littleStep: LittleStep;
  /** Big mode stage */
  bigStage: BigStage;
  /** True during "My Turn!" / "Echo" silence / "Recall" / "Link" silence */
  inSilence: boolean;
  /** 0..1 progress through the active ayah/chunk or silence countdown */
  progress: number;
  /** Current ayah number being recited (for karaoke highlight) */
  activeAyahNumber: number | null;
  /** Current word index within activeAyahNumber (for karaoke highlight) */
  activeWordIndex: number;
  /** Friendly status label */
  statusLabel: string;
}

interface UseAudioLoopOptions {
  surah: Surah | undefined;
  reciter: Reciter | undefined;
  mode: ReaderMode;
  startAyah: number;
  endAyah: number;
}

const LITTLE_ORDER: LittleStep[] = ['listen', 'repeat', 'myturn'];
const BIG_ORDER: BigStage[] = ['listen', 'along', 'echo', 'recall', 'link'];

export function useAudioLoop({ surah, reciter, mode, startAyah, endAyah }: UseAudioLoopOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revokeRef = useRef<(() => void) | undefined>(undefined);
  const rafRef = useRef<number>(0);
  const silenceTimerRef = useRef<number | null>(null);
  const silenceStartRef = useRef<number>(0);
  const silenceDurRef = useRef<number>(3000);
  const timingsRef = useRef<Timing[]>([]);
  const loadedKeyRef = useRef<string>('');
  const playingRef = useRef<boolean>(false);
  const modeRef = useRef<ReaderMode>(mode);
  const littleStepRef = useRef<LittleStep>('listen');
  const bigStageRef = useRef<BigStage>('listen');
  const bigSubPhaseRef = useRef<'audio' | 'silence'>('audio');
  const rangeRef = useRef({ startAyah, endAyah });

  modeRef.current = mode;
  rangeRef.current = { startAyah, endAyah };

  const [state, setState] = useState<LoopPlaybackState>({
    isPlaying: false,
    isLoading: false,
    error: null,
    littleStep: 'listen',
    bigStage: 'listen',
    inSilence: false,
    progress: 0,
    activeAyahNumber: null,
    activeWordIndex: -1,
    statusLabel: 'Tap play to hear the ayah',
  });

  // Word timelines are built lazily per ayah from that reciter's ayah window (see buildWordTimeline).
  const timelineMapRef = useRef<Map<number, WordTimeline>>(new Map());
  const timelineKeyRef = useRef<string>('');
  const activeTickRef = useRef<(() => void) | null>(null);
  const surahRef = useRef<Surah | undefined>(surah);
  surahRef.current = surah;

  // Catch the highlight up after iOS backgrounds/locks the app (animation frames stop there),
  // and follow the audio clock via timeupdate/seeked as well as animation frames.
  useEffect(() => {
    const resync = () => {
      if (playingRef.current && activeTickRef.current) activeTickRef.current();
    };
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('pageshow', resync);
    return () => {
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('pageshow', resync);
    };
  }, []);

  const stopTimers = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    playingRef.current = false;
    stopTimers();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {}
    }
    setState((s) => ({
      ...s,
      isPlaying: false,
      inSilence: false,
      progress: 0,
      activeAyahNumber: null,
      activeWordIndex: -1,
    }));
  }, [stopTimers]);

  // Reset step/stage when surah, ayah range, reciter, or mode changes
  useEffect(() => {
    stopPlayback();
    littleStepRef.current = 'listen';
    bigStageRef.current = 'listen';
    bigSubPhaseRef.current = 'audio';
    setState({
      isPlaying: false,
      isLoading: false,
      error: null,
      littleStep: 'listen',
      bigStage: 'listen',
      inSilence: false,
      progress: 0,
      activeAyahNumber: null,
      activeWordIndex: -1,
      statusLabel: mode === 'little' ? 'Listen & follow the glowing word' : 'Tap play to begin the 5-stage loop',
    });
  }, [surah?.id, reciter?.id, startAyah, endAyah, mode, stopPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimers();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      revokeRef.current?.();
    };
  }, [stopTimers]);

  const getWindowMs = useCallback((fromAyah: number, toAyah: number) => {
    const list = timingsRef.current;
    const first = list.find((t) => t.ayah === fromAyah) || list[0];
    const last = list.find((t) => t.ayah === toAyah) || list[list.length - 1];
    if (!first || !last) return { startMs: 0, endMs: 4000, slice: [] as Timing[] };
    const slice = list.filter((t) => t.ayah >= fromAyah && t.ayah <= toAyah);
    // Tighten end cutoff by 80ms so the next ayah never bleeds through
    const safeEnd = Math.max(first.start_ms + 300, last.end_ms - 80);
    return { startMs: first.start_ms, endMs: safeEnd, slice };
  }, []);

  const ensureLoaded = useCallback(async () => {
    if (!surah || !reciter) throw new Error('No surah or reciter selected');
    const key = `${reciter.id}:${surah.id}`;
    if (loadedKeyRef.current === key && audioRef.current && timingsRef.current.length > 0) {
      return;
    }
    setState((s) => ({ ...s, isLoading: true, error: null, statusLabel: 'Loading recitation…' }));
    const timings = await loadTimings(reciter.id, surah.id, surah.numberOfAyahs);
    if (!timings.length) throw new Error('Ayah timings unavailable for this surah');
    timingsRef.current = timings;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
      const el = audioRef.current;
      const resync = () => {
        if (playingRef.current && activeTickRef.current) activeTickRef.current();
      };
      el.addEventListener('timeupdate', resync);
      el.addEventListener('seeked', resync);
    }
    revokeRef.current?.();
    const playable = await getPlayableAudioUrl(reciter, surah.id);
    revokeRef.current = playable.revoke;

    const audio = audioRef.current;
    audio.src = playable.url;
    await new Promise<void>((resolve, reject) => {
      const onReady = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error('Could not load audio (check connection or download for offline)'));
      };
      const cleanup = () => {
        audio.removeEventListener('loadedmetadata', onReady);
        audio.removeEventListener('canplay', onReady);
        audio.removeEventListener('error', onErr);
      };
      audio.addEventListener('loadedmetadata', onReady);
      audio.addEventListener('canplay', onReady);
      audio.addEventListener('error', onErr);
      audio.load();
    });

    loadedKeyRef.current = key;
    setState((s) => ({ ...s, isLoading: false }));
  }, [surah, reciter]);

  const runCurrentStepRef = useRef<() => void>(() => {});

  const startSilence = useCallback(
    (durationMs: number, label: string, onDone: () => void) => {
      stopTimers();
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {}
      }
      const dur = Math.max(2600, Math.min(24000, Math.round(durationMs)));
      silenceStartRef.current = performance.now();
      silenceDurRef.current = dur;

      setState((s) => ({
        ...s,
        isPlaying: true,
        inSilence: true,
        progress: 0,
        activeAyahNumber: null,
        activeWordIndex: -1,
        littleStep: littleStepRef.current,
        bigStage: bigStageRef.current,
        statusLabel: label,
      }));

      const tick = () => {
        if (!playingRef.current) return;
        const elapsed = performance.now() - silenceStartRef.current;
        const p = Math.min(1, elapsed / silenceDurRef.current);
        setState((s) => ({ ...s, progress: p }));
        if (elapsed < silenceDurRef.current) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);

      silenceTimerRef.current = window.setTimeout(() => {
        if (!playingRef.current) return;
        onDone();
      }, dur);
    },
    [stopTimers]
  );

  const playWindow = useCallback(
    (fromAyah: number, toAyah: number, label: string, onDone: () => void) => {
      stopTimers();
      const audio = audioRef.current;
      if (!audio) return;

      const { startMs, endMs, slice } = getWindowMs(fromAyah, toAyah);
      const totalDur = Math.max(300, endMs - startMs);

      audio.currentTime = startMs / 1000;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          playingRef.current = false;
          setState((s) => ({
            ...s,
            isPlaying: false,
            error: err?.message || 'Tap play to allow audio',
          }));
        });
      }

      setState((s) => ({
        ...s,
        isPlaying: true,
        inSilence: false,
        littleStep: littleStepRef.current,
        bigStage: bigStageRef.current,
        statusLabel: label,
      }));

      const tick = () => {
        if (!playingRef.current || !audioRef.current) return;
        activeTickRef.current = tick;
        const nowMs = audioRef.current.currentTime * 1000;
        if (nowMs >= endMs || audioRef.current.ended) {
          audioRef.current.pause();
          onDone();
          return;
        }
        const overallProgress = Math.max(0, Math.min(1, (nowMs - startMs) / totalDur));
        // Find active ayah + word index. In the gap between two ayat no word stays lit.
        let activeAyah: number | null = slice[0]?.ayah ?? fromAyah;
        let wordIdx = -1;
        const cur = surahRef.current;
        const tKey = `${loadedKeyRef.current}:${cur?.id ?? ''}`;
        if (tKey !== timelineKeyRef.current) {
          timelineMapRef.current.clear();
          timelineKeyRef.current = tKey;
        }
        for (const t of slice) {
          if (nowMs >= t.start_ms && nowMs <= t.end_ms) {
            activeAyah = t.ayah;
            let tl = timelineMapRef.current.get(t.ayah);
            if (!tl) {
              const ayah = cur?.ayahs.find((a) => a.number === t.ayah);
              tl = buildWordTimeline(ayah ? splitWords(ayah.arabic) : [], {
                surahId: cur?.id ?? 0,
                ayah: t.ayah,
                startMs: t.start_ms,
                endMs: t.end_ms,
                anchors: null,
                // AyahGarden drops MP3Quran's ayah-0 (opening Basmala) row, so a Basmala printed
                // with ayah 1 is never inside ayah 1's window here.
                basmalaInWindow: false,
              });
              timelineMapRef.current.set(t.ayah, tl);
            }
            wordIdx = litWordAt(tl, nowMs, t.start_ms, t.end_ms);
            break;
          }
          if (nowMs > t.end_ms) {
            activeAyah = t.ayah;
            wordIdx = -1;
          }
        }
        setState((s) => ({
          ...s,
          progress: overallProgress,
          activeAyahNumber: activeAyah,
          activeWordIndex: wordIdx,
        }));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [getWindowMs, stopTimers]
  );

  runCurrentStepRef.current = () => {
    if (!playingRef.current) return;
    const { startAyah: sa, endAyah: ea } = rangeRef.current;
    const { startMs, endMs } = getWindowMs(sa, ea);
    const chunkDur = Math.max(2500, endMs - startMs);

    if (modeRef.current === 'little') {
      const step = littleStepRef.current;
      if (step === 'listen') {
        playWindow(sa, ea, '1. Listen & follow the glowing word', () => {
          littleStepRef.current = 'repeat';
          runCurrentStepRef.current();
        });
      } else if (step === 'repeat') {
        playWindow(sa, ea, '2. Repeat together with the reciter', () => {
          littleStepRef.current = 'myturn';
          runCurrentStepRef.current();
        });
      } else {
        startSilence(chunkDur * 1.15, '3. My Turn! Recite out loud', () => {
          littleStepRef.current = 'listen';
          runCurrentStepRef.current();
        });
      }
      return;
    }

    // Big Reader: 5-stage loop
    const stage = bigStageRef.current;
    if (stage === 'listen') {
      playWindow(sa, ea, 'Listen carefully to the chunk', () => {
        bigStageRef.current = 'along';
        runCurrentStepRef.current();
      });
    } else if (stage === 'along') {
      playWindow(sa, ea, 'Recite along with the reciter', () => {
        bigStageRef.current = 'echo';
        bigSubPhaseRef.current = 'audio';
        runCurrentStepRef.current();
      });
    } else if (stage === 'echo') {
      if (bigSubPhaseRef.current === 'audio') {
        playWindow(sa, ea, 'Echo: listen first…', () => {
          bigSubPhaseRef.current = 'silence';
          runCurrentStepRef.current();
        });
      } else {
        startSilence(chunkDur * 1.15, 'Echo: your turn to repeat!', () => {
          bigSubPhaseRef.current = 'audio';
          bigStageRef.current = 'recall';
          runCurrentStepRef.current();
        });
      }
    } else if (stage === 'recall') {
      startSilence(chunkDur * 1.25, 'Recall from memory (words hidden)', () => {
        bigStageRef.current = 'link';
        bigSubPhaseRef.current = 'audio';
        runCurrentStepRef.current();
      });
    } else {
      // Link: play from previous ayah (if sa > 1) into current chunk, then silence
      const linkStart = Math.max(1, sa - 1);
      if (bigSubPhaseRef.current === 'audio') {
        playWindow(
          linkStart,
          ea,
          sa > 1 ? `Link: joining Ayah ${linkStart} → ${ea}` : 'Link: lock in the chunk',
          () => {
            bigSubPhaseRef.current = 'silence';
            runCurrentStepRef.current();
          }
        );
      } else {
        const linkWin = getWindowMs(linkStart, ea);
        startSilence((linkWin.endMs - linkWin.startMs) * 1.15, 'Link: recite the joined flow!', () => {
          bigSubPhaseRef.current = 'audio';
          bigStageRef.current = 'listen';
          runCurrentStepRef.current();
        });
      }
    }
  };

  const play = useCallback(async () => {
    try {
      await ensureLoaded();
      playingRef.current = true;
      runCurrentStepRef.current();
    } catch (e: any) {
      playingRef.current = false;
      setState((s) => ({
        ...s,
        isLoading: false,
        isPlaying: false,
        error: e?.message || 'Could not start audio',
      }));
    }
  }, [ensureLoaded]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      stopPlayback();
    } else {
      void play();
    }
  }, [play, stopPlayback]);

  const replayCurrent = useCallback(() => {
    if (playingRef.current) {
      bigSubPhaseRef.current = 'audio';
      runCurrentStepRef.current();
    } else {
      void play();
    }
  }, [play]);

  const jumpLittleStep = useCallback(
    (step: LittleStep) => {
      if (!LITTLE_ORDER.includes(step)) return;
      littleStepRef.current = step;
      setState((s) => ({ ...s, littleStep: step }));
      if (playingRef.current) {
        runCurrentStepRef.current();
      }
    },
    []
  );

  const jumpBigStage = useCallback(
    (stage: BigStage) => {
      if (!BIG_ORDER.includes(stage)) return;
      bigStageRef.current = stage;
      bigSubPhaseRef.current = 'audio';
      setState((s) => ({ ...s, bigStage: stage }));
      if (playingRef.current) {
        runCurrentStepRef.current();
      }
    },
    []
  );

  // Media Session API for Lock Screen / steering wheel controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !surah || !reciter) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${surah.englishName} · Ayah ${startAyah}${endAyah > startAyah ? `–${endAyah}` : ''}`,
        artist: reciter.name,
        album: 'AyahGarden · Juz Amma',
      });
      navigator.mediaSession.setActionHandler('play', () => void play());
      navigator.mediaSession.setActionHandler('pause', () => stopPlayback());
    } catch {}
  }, [surah, reciter, startAyah, endAyah, play, stopPlayback]);

  return {
    ...state,
    play,
    pause: stopPlayback,
    togglePlay,
    replayCurrent,
    jumpLittleStep,
    jumpBigStage,
  };
}
