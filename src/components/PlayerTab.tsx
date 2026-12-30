import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Headphones,
  Leaf,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { splitWords } from '../engine/words';
import { useAudioLoop } from '../engine/audioLoop';
import { getChunkAyahs, getSurahProgress } from '../engine/storage';
import type { BigStage, ChildProfile, LittleStep, Reciter, Surah } from '../engine/types';

interface PlayerTabProps {
  profile: ChildProfile;
  surah: Surah;
  reciter: Reciter;
  isDownloaded: boolean;
  downloadingPct: number | null;
  onDownloadSurah: (surah: Surah) => void;
  onSelectAyah: (ayahNumber: number) => void;
  onChangeBigChunkSize: (size: 1 | 2 | 3) => void;
  onISaidIt: (ayahNumbers: number[]) => { starsAdded: number; surahJustBloomed: boolean };
  onOpenParent: () => void;
  onOpenJourney: () => void;
}

const LITTLE_STEPS: { id: LittleStep; num: string; label: string }[] = [
  { id: 'listen', num: '1', label: 'Listen' },
  { id: 'repeat', num: '2', label: 'Repeat' },
  { id: 'myturn', num: '3', label: 'My Turn!' },
];

const BIG_STAGES: { id: BigStage; label: string }[] = [
  { id: 'listen', label: 'Listen' },
  { id: 'along', label: 'Along' },
  { id: 'echo', label: 'Echo' },
  { id: 'recall', label: 'Recall' },
  { id: 'link', label: 'Link' },
];

export const PlayerTab: React.FC<PlayerTabProps> = ({
  profile,
  surah,
  reciter,
  isDownloaded,
  downloadingPct,
  onDownloadSurah,
  onSelectAyah,
  onChangeBigChunkSize,
  onISaidIt,
  onOpenParent,
  onOpenJourney,
}) => {
  const [peekInSilence, setPeekInSilence] = useState(false);
  const [celebration, setCelebration] = useState<{ text: string; bloomed: boolean } | null>(null);

  const chunk = useMemo(
    () => getChunkAyahs(surah, profile.activeAyahNumber, profile.mode, profile.bigChunkSize),
    [surah, profile.activeAyahNumber, profile.mode, profile.bigChunkSize]
  );

  const surahProg = getSurahProgress(profile, surah.id);
  const loop = useAudioLoop({
    surah,
    reciter,
    mode: profile.mode,
    startAyah: chunk.startAyah,
    endAyah: chunk.endAyah,
  });

  const stepIndex = LITTLE_STEPS.findIndex((s) => s.id === loop.littleStep);
  const stepSize = profile.mode === 'little' ? 1 : profile.bigChunkSize;
  const canPrev = chunk.startAyah > 1;
  const canNext = chunk.endAyah < surah.numberOfAyahs;

  const handlePrev = () => {
    setPeekInSilence(false);
    onSelectAyah(Math.max(1, chunk.startAyah - stepSize));
  };

  const handleNext = () => {
    setPeekInSilence(false);
    onSelectAyah(Math.min(surah.numberOfAyahs, chunk.endAyah + 1));
  };

  const handleReward = () => {
    const ayahNums = chunk.ayahs.map((a) => a.number);
    const { starsAdded, surahJustBloomed } = onISaidIt(ayahNums);
    setPeekInSilence(false);
    if (surahJustBloomed) {
      setCelebration({
        text: `🌸 ${surah.englishName} bloomed in your garden! +${starsAdded} ⭐`,
        bloomed: true,
      });
    } else {
      setCelebration({
        text: `MashaAllah! +${starsAdded} ⭐ earned`,
        bloomed: false,
      });
      if (canNext) {
        window.setTimeout(() => {
          onSelectAyah(Math.min(surah.numberOfAyahs, chunk.endAyah + 1));
        }, 550);
      }
    }
    window.setTimeout(() => {
      setCelebration((cur) => (cur?.bloomed ? cur : null));
    }, 2400);
  };

  const chunkCompleted = chunk.ayahs.every((a) => surahProg.completedAyahs.includes(a.number));
  const hideWords = loop.inSilence && !peekInSilence;

  return (
    <div className="relative px-4 pb-6 space-y-3.5 max-w-md mx-auto">
      {/* Decorative sunlit bubbles */}
      <svg
        className="absolute -top-10 inset-x-0 w-full h-64 pointer-events-none -z-0"
        viewBox="0 0 390 260"
        aria-hidden="true"
      >
        <circle cx="350" cy="70" r="64" fill="#E4F1F7" opacity="0.75" />
        <circle cx="330" cy="24" r="16" fill="#FBE7B8" opacity="0.9" />
        <circle cx="24" cy="180" r="42" fill="#EAF4E8" opacity="0.9" />
      </svg>

      {/* Surah title row */}
      <div className="relative z-10 flex items-start justify-between gap-2 pt-1">
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#2E7D5B]">
            SURAH {surah.id} ·{' '}
            {chunk.startAyah === chunk.endAyah
              ? `AYAH ${chunk.startAyah} OF ${surah.numberOfAyahs}`
              : `AYAHS ${chunk.startAyah}–${chunk.endAyah} OF ${surah.numberOfAyahs}`}
          </div>
          <h1 className="font-display font-semibold text-[26px] leading-tight text-[#24382E] truncate">
            {surah.englishName}
          </h1>
          <div className="text-[13px] font-semibold text-[#6F7F74]">{surah.englishTranslation}</div>
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="font-arabic text-[24px] font-bold text-[#2E7D5B] leading-none" dir="rtl" lang="ar">
            {surah.arabicName}
          </div>
          <button
            type="button"
            onClick={() => onDownloadSurah(surah)}
            disabled={downloadingPct !== null}
            aria-label={isDownloaded ? 'Saved for offline' : 'Download surah for offline'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition cursor-pointer ${
              isDownloaded
                ? 'bg-[#E6F1E9] text-[#2E7D5B] border-[#C6E0CE]'
                : 'bg-white text-[#5E7065] border-[#EFE7D8] hover:border-[#2E7D5B]'
            }`}
          >
            {downloadingPct !== null ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" /> {downloadingPct}%
              </>
            ) : isDownloaded ? (
              <>
                <Check className="w-3 h-3" /> Offline Ready
              </>
            ) : (
              <>
                <Download className="w-3 h-3" /> Save Offline
              </>
            )}
          </button>
        </div>
      </div>

      {/* Reciter pill + Big chunk size */}
      <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={onOpenParent}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#EFE7D8] shadow-xs text-[12px] font-bold text-[#24382E] hover:border-[#2E7D5B] transition cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-[#E6F1E9] text-[#2E7D5B] grid place-items-center">
            <Headphones className="w-3 h-3" />
          </span>
          <span>{reciter.name}</span>
          <span className="text-[#6F7F74] font-semibold">· {reciter.style}</span>
        </button>

        {profile.mode === 'big' && (
          <div className="inline-flex items-center gap-1 bg-[#EFE8DA] p-0.5 rounded-full border border-[#E6DEC9]">
            {([1, 2, 3] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeBigChunkSize(sz)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                  profile.bigChunkSize === sz
                    ? 'bg-white text-[#2E7D5B] shadow-xs'
                    : 'text-[#6F7F74]'
                }`}
              >
                {sz} {sz === 1 ? 'Ayah' : 'Ayahs'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Karaoke Arabic Card */}
      <div className="relative z-10 bg-white rounded-[26px] border border-[#EFE7D8] shadow-[0_10px_28px_rgba(36,56,46,0.06)] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[12px] font-bold text-[#6F7F74] truncate">{loop.statusLabel}</span>
          <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#E6F1E9] text-[#2E7D5B] text-[11px] font-extrabold">
            {profile.mode === 'little'
              ? `Step ${stepIndex + 1} of 3`
              : BIG_STAGES.find((s) => s.id === loop.bigStage)?.label}
          </span>
        </div>

        {/* Arabic display or silence veil */}
        {hideWords ? (
          <div className="min-h-[124px] flex flex-col items-center justify-center text-center px-3 py-4 rounded-2xl bg-[#FDF9F1] border border-dashed border-[#DFD2B8]">
            <div className="text-3xl mb-1.5 animate-float">🌟</div>
            <div className="font-display font-semibold text-lg text-[#24382E]">
              Your Turn! Recite Out Loud
            </div>
            <div className="text-xs font-semibold text-[#6F7F74] mt-0.5">
              Words are hidden so your memory grows strong
            </div>
            <button
              type="button"
              onClick={() => setPeekInSilence(true)}
              className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#EFE7D8] text-[11px] font-extrabold text-[#2E7D5B] cursor-pointer"
            >
              <Eye className="w-3 h-3" /> Peek
            </button>
          </div>
        ) : (
          <div
            className={`min-h-[118px] flex flex-col justify-center gap-2.5 py-2 px-1 text-center`}
            dir="rtl"
            lang="ar"
          >
            {chunk.ayahs.map((ayah) => {
              const words = splitWords(ayah.arabic);
              const isAyahActive = loop.isPlaying && !loop.inSilence && loop.activeAyahNumber === ayah.number;
              const isAyahPassed =
                loop.isPlaying &&
                !loop.inSilence &&
                loop.activeAyahNumber !== null &&
                ayah.number < loop.activeAyahNumber;

              return (
                <div
                  key={ayah.number}
                  className={`font-arabic flex flex-wrap items-center justify-center gap-x-2 gap-y-2 leading-[2.05] ${
                    profile.mode === 'little'
                      ? words.length <= 5
                        ? 'text-[36px]'
                        : words.length <= 9
                          ? 'text-[30px]'
                          : 'text-[25px]'
                      : chunk.ayahs.length === 1
                        ? 'text-[28px]'
                        : 'text-[23px]'
                  }`}
                >
                  {words.map((word, wIdx) => {
                    const isActiveWord = isAyahActive && loop.activeWordIndex === wIdx;
                    const isPassedWord =
                      isAyahPassed || (isAyahActive && wIdx < loop.activeWordIndex);

                    return (
                      <span
                        key={`${ayah.number}-${wIdx}`}
                        data-active-word={isActiveWord ? 'true' : undefined}
                        className={`inline-block transition-colors duration-150 px-2 py-0.5 rounded-2xl ${
                          isActiveWord
                            ? 'bg-[#FBEBC8] text-[#24382E] ring-2 ring-[#E8A838] shadow-xs font-bold'
                            : isPassedWord
                              ? 'text-[#2E7D5B]'
                              : loop.isPlaying && !loop.inSilence
                                ? 'text-[#9BA89F]'
                                : 'text-[#24382E]'
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#E6F1E9] text-[#2E7D5B] text-[12px] font-bold font-sans">
                    {ayah.number}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Progress bar */}
        <div className="mt-3 h-2 rounded-full bg-[#EFE8DA] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              loop.inSilence
                ? 'bg-[#E8A838]'
                : 'bg-gradient-to-r from-[#2E7D5B] via-[#4BA37B] to-[#E8A838]'
            }`}
            style={{ width: `${Math.max(4, Math.round(loop.progress * 100))}%` }}
          />
        </div>

        {loop.error && (
          <div className="mt-2.5 px-3 py-2 rounded-xl bg-[#FDF0ED] text-[#A43E2D] text-xs font-bold">
            {loop.error}
          </div>
        )}
      </div>

      {/* Step Indicator: Little (3 steps) vs Big (5 stages) */}
      {profile.mode === 'little' ? (
        <div className="relative z-10 flex items-center justify-between px-3 pt-0.5">
          {LITTLE_STEPS.map((st, idx) => {
            const isCurrent = loop.littleStep === st.id;
            const isDone = idx < stepIndex;
            return (
              <React.Fragment key={st.id}>
                <button
                  type="button"
                  onClick={() => loop.jumpLittleStep(st.id)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-10 h-10 rounded-full grid place-items-center font-display font-semibold text-base transition ${
                      isCurrent
                        ? 'bg-[#2E7D5B] text-white shadow-[0_6px_14px_rgba(46,125,91,0.3)] scale-105'
                        : isDone
                          ? 'bg-[#4BA37B] text-white'
                          : 'bg-white text-[#6F7F74] border border-[#E5DEC9] group-hover:border-[#2E7D5B]'
                    }`}
                  >
                    {isDone ? <Check className="w-5 h-5" /> : st.num}
                  </span>
                  <span
                    className={`text-[12px] font-extrabold ${
                      isCurrent ? 'text-[#24382E]' : 'text-[#6F7F74]'
                    }`}
                  >
                    {st.label}
                  </span>
                </button>
                {idx < LITTLE_STEPS.length - 1 && (
                  <div className="flex-1 h-0.5 border-t-2 border-dashed border-[#D8CEB8] mx-2 -mt-5" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div className="relative z-10 grid grid-cols-5 gap-1.5">
          {BIG_STAGES.map((st) => {
            const active = loop.bigStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => loop.jumpBigStage(st.id)}
                className={`py-2 rounded-2xl text-[11px] font-extrabold transition cursor-pointer border ${
                  active
                    ? 'bg-[#2E7D5B] text-white border-[#2E7D5B] shadow-xs'
                    : 'bg-white text-[#5A6C61] border-[#EFE7D8] hover:border-[#2E7D5B]'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Playback controls */}
      <div className="relative z-10 flex items-center justify-center gap-5 pt-0.5">
        <button
          type="button"
          onClick={canPrev ? handlePrev : loop.replayCurrent}
          aria-label={canPrev ? 'Previous ayah' : 'Replay ayah'}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <span className="w-12 h-12 rounded-full bg-white border border-[#EFE7D8] shadow-xs grid place-items-center text-[#24382E] group-hover:border-[#2E7D5B] transition">
            {canPrev ? <ChevronLeft className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
          </span>
          <span className="text-[11px] font-extrabold text-[#5E7065]">
            {canPrev ? 'Prev' : 'Again'}
          </span>
        </button>

        <button
          type="button"
          onClick={loop.togglePlay}
          disabled={loop.isLoading}
          aria-label={loop.isPlaying ? 'Pause recitation' : 'Play recitation'}
          className="w-[74px] h-[74px] rounded-full bg-[#2E7D5B] hover:bg-[#256A4C] active:scale-95 text-white grid place-items-center shadow-[0_12px_24px_rgba(46,125,91,0.34)] ring-4 ring-[#E6F1E9] transition cursor-pointer"
        >
          {loop.isLoading ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : loop.isPlaying ? (
            <Pause className="w-8 h-8 fill-white" />
          ) : (
            <Play className="w-8 h-8 fill-white ml-1" />
          )}
        </button>

        <button
          type="button"
          onClick={canNext ? handleNext : loop.replayCurrent}
          aria-label={canNext ? 'Next ayah' : 'Replay ayah'}
          className="flex flex-col items-center gap-1 cursor-pointer group"
        >
          <span className="w-12 h-12 rounded-full bg-white border border-[#EFE7D8] shadow-xs grid place-items-center text-[#24382E] group-hover:border-[#2E7D5B] transition">
            {canNext ? <ChevronRight className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
          </span>
          <span className="text-[11px] font-extrabold text-[#5E7065]">
            {canNext ? 'Next' : 'Again'}
          </span>
        </button>
      </div>

      {/* Meaning Card */}
      <div className="relative z-10 bg-[#F4F0E4] rounded-2xl px-3.5 py-2.5 flex items-start gap-3 border border-[#EAE2D0]">
        <div className="w-8 h-8 rounded-xl bg-white grid place-items-center shrink-0 mt-0.5 shadow-2xs">
          <Leaf className="w-4 h-4 text-[#2E7D5B]" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#6F7F74]">
            Meaning
          </div>
          <div className="text-[13px] font-bold text-[#24382E] leading-snug space-y-1">
            {chunk.ayahs.map((a) => (
              <p key={a.number}>
                {chunk.ayahs.length > 1 && (
                  <span className="text-[#2E7D5B] font-extrabold mr-1">{a.number}.</span>
                )}
                {a.english}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Celebration Toast */}
      {celebration && (
        <div
          role="status"
          className="relative z-10 animate-pop-star rounded-2xl bg-[#E6F1E9] border border-[#B8D8C2] px-4 py-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#24382E]">
            <Sparkles className="w-4 h-4 text-[#E8A838] shrink-0" />
            <span>{celebration.text}</span>
          </div>
          {celebration.bloomed && (
            <button
              type="button"
              onClick={onOpenJourney}
              className="shrink-0 px-3 py-1 rounded-full bg-[#2E7D5B] text-white text-xs font-extrabold cursor-pointer"
            >
              See Garden
            </button>
          )}
        </div>
      )}

      {/* Honey-gold "I Said It! ⭐" reward button */}
      <button
        type="button"
        onClick={handleReward}
        className="relative z-10 w-full py-3.5 rounded-[20px] bg-[#E8A838] hover:bg-[#DC9B2B] active:scale-[0.98] text-[#24382E] font-display font-semibold text-[19px] shadow-[0_8px_20px_rgba(232,168,56,0.34)] flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <span>{chunkCompleted ? 'I Said It Again!' : 'I Said It!'}</span>
        <Star className="w-5 h-5 fill-[#FFFDF7] text-[#FFFDF7]" />
      </button>
    </div>
  );
};
