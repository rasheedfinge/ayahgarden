export type ReaderMode = 'little' | 'big';

export type LittleStep = 'listen' | 'repeat' | 'myturn';
export type BigStage = 'listen' | 'along' | 'echo' | 'recall' | 'link';

export interface Ayah {
  number: number;
  arabic: string;
  english: string;
  page: number;
}

export interface Surah {
  id: number;
  order: number;
  arabicName: string;
  englishName: string;
  englishTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  plant: string;
  isTree: boolean;
  ayahs: Ayah[];
}

export interface Reciter {
  id: string;
  name: string;
  fullName: string;
  arabicName: string;
  style: string;
  isTeacherKids: boolean;
  server: string;
}

export interface JuzAmmaCatalog {
  version: number;
  basmala: string;
  reciters: Reciter[];
  suwar: Surah[];
}

export interface Timing {
  ayah: number;
  start_ms: number;
  end_ms: number;
}

export interface SurahProgress {
  /** Ayah numbers (1-indexed) where the child tapped "I Said It!" */
  completedAyahs: number[];
  /** True once all ayahs in the surah are completed (flower/tree blooms!) */
  grown: boolean;
  grownAt?: string;
  /** Marked by Mum/Dad in Parent Corner */
  recitedToParent: boolean;
  recitedToParentAt?: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatar: string;
  mode: ReaderMode;
  bigChunkSize: 1 | 2 | 3;
  reciterId: string;
  activeSurahId: number;
  activeAyahNumber: number;
  stars: number;
  progress: Record<number, SurahProgress>;
  createdAt: string;
}

export interface AppState {
  version: 1;
  onboarded: boolean;
  activeProfileId: string;
  profiles: ChildProfile[];
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
}
