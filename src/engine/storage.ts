import type { AppState, BadgeDef, ChildProfile, ReaderMode, Surah, SurahProgress } from './types';

export const STORAGE_KEY = 'ayahgarden-state-v1';
export const DEFAULT_RECITER_ID = '114'; // Al-Minshawi Mu'allim (Teacher + Kids)
export const AVATAR_OPTIONS = ['🌱', '🌻', '🐝', '🦋', '🌙', '⭐', '🐢', '🌷'];

export function createProfile(name: string, avatar: string, mode: ReaderMode): ChildProfile {
  return {
    id: 'child-' + Math.random().toString(36).slice(2, 9),
    name: name.trim() || 'Little Gardener',
    avatar: avatar || '🌱',
    mode,
    bigChunkSize: 2,
    reciterId: DEFAULT_RECITER_ID,
    activeSurahId: 112, // Start with Al-Ikhlas
    activeAyahNumber: 1,
    stars: 0,
    progress: {},
    createdAt: new Date().toISOString(),
  };
}

export function defaultState(): AppState {
  const initial = createProfile('Yusuf', '🌱', 'little');
  return {
    version: 1,
    onboarded: false,
    activeProfileId: initial.id,
    profiles: [initial],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return defaultState();
    }
    if (!parsed.profiles.some((p) => p.id === parsed.activeProfileId)) {
      parsed.activeProfileId = parsed.profiles[0].id;
    }
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function getActiveProfile(state: AppState): ChildProfile {
  return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
}

export function getSurahProgress(profile: ChildProfile, surahId: number): SurahProgress {
  return (
    profile.progress[surahId] || {
      completedAyahs: [],
      grown: false,
      recitedToParent: false,
    }
  );
}

export function countGrownSurahs(profile: ChildProfile): number {
  return Object.values(profile.progress).filter((p) => p.grown).length;
}

export function countParentVerified(profile: ChildProfile): number {
  return Object.values(profile.progress).filter((p) => p.recitedToParent).length;
}

export function computeBadges(profile: ChildProfile): BadgeDef[] {
  const grown = countGrownSurahs(profile);
  const parentCount = countParentVerified(profile);
  const totalAyahs = Object.values(profile.progress).reduce(
    (sum, p) => sum + p.completedAyahs.length,
    0
  );

  return [
    {
      id: 'first-seed',
      title: 'First Seed',
      description: 'Recited your very first ayah',
      emoji: '🌱',
      unlocked: totalAyahs >= 1,
    },
    {
      id: 'first-bloom',
      title: 'First Bloom',
      description: 'Finished 1 whole surah',
      emoji: '🌸',
      unlocked: grown >= 1,
    },
    {
      id: 'ten-stars',
      title: 'Star Collector',
      description: 'Earned 10 honey-gold stars',
      emoji: '⭐',
      unlocked: profile.stars >= 10,
    },
    {
      id: 'parent-proud',
      title: 'Parent Approved',
      description: 'Recited a surah to Mum or Dad',
      emoji: '💛',
      unlocked: parentCount >= 1,
    },
    {
      id: 'garden-patch',
      title: 'Sunny Patch',
      description: 'Bloomed 3 surahs in your garden',
      emoji: '🌻',
      unlocked: grown >= 3,
    },
    {
      id: 'fifty-stars',
      title: 'Shining Garden',
      description: 'Earned 50 honey-gold stars',
      emoji: '✨',
      unlocked: profile.stars >= 50,
    },
    {
      id: 'halfway',
      title: 'Meadow Keeper',
      description: 'Bloomed 18 surahs in Juz Amma',
      emoji: '🌳',
      unlocked: grown >= 18,
    },
    {
      id: 'juz-amma',
      title: 'Juz Amma Garden',
      description: 'Bloomed all 37 surahs of Juz Amma',
      emoji: '🏆',
      unlocked: grown >= 37,
    },
  ];
}

export function getChunkAyahs(surah: Surah, startAyah: number, mode: ReaderMode, bigChunkSize: 1 | 2 | 3) {
  const size = mode === 'little' ? 1 : bigChunkSize;
  const clampedStart = Math.max(1, Math.min(startAyah, surah.numberOfAyahs));
  const endAyah = Math.min(surah.numberOfAyahs, clampedStart + size - 1);
  return {
    startAyah: clampedStart,
    endAyah,
    ayahs: surah.ayahs.filter((a) => a.number >= clampedStart && a.number <= endAyah),
  };
}
