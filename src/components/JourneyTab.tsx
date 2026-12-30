import React from 'react';
import { Check, Download, Loader2, Star } from 'lucide-react';
import { GardenPlantSvg } from './GardenArt';
import { countGrownSurahs, getSurahProgress } from '../engine/storage';
import { audioUrl } from '../engine/dataLoader';
import type { ChildProfile, Reciter, Surah } from '../engine/types';

interface JourneyTabProps {
  profile: ChildProfile;
  suwar: Surah[];
  reciter: Reciter;
  downloadedUrls: Set<string>;
  downloadingSurahId: number | null;
  onSelectSurah: (surahId: number) => void;
  onDownloadSurah: (surah: Surah) => void;
}

export const JourneyTab: React.FC<JourneyTabProps> = ({
  profile,
  suwar,
  reciter,
  downloadedUrls,
  downloadingSurahId,
  onSelectSurah,
  onDownloadSurah,
}) => {
  const grownCount = countGrownSurahs(profile);

  return (
    <div className="pb-8 max-w-md mx-auto">
      {/* Sunlit Sky & Hills Header */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#E5F2F8] via-[#EFF7F1] to-[#DDEDDD] px-4 pt-3 pb-5 border-b border-[#D5E6D6]">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 390 190"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="336" cy="40" r="24" fill="#FBE3A6" />
          <circle cx="336" cy="40" r="36" fill="#FBE3A6" opacity="0.35" />
          <ellipse cx="66" cy="36" rx="34" ry="12" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="88" cy="30" rx="22" ry="12" fill="#FFFFFF" opacity="0.85" />
          <path d="M0 156c65-24 125-8 190-20s125-24 200-8v70H0z" fill="#D5E9D7" opacity="0.85" />
        </svg>

        <div className="relative z-10">
          <div className="text-[12px] font-extrabold text-[#4E6B5B]">
            {profile.name}&apos;s Juz Amma Garden
          </div>
          <h1 className="font-display font-semibold text-[27px] leading-tight text-[#24382E] mt-0.5">
            My Garden Journey
          </h1>

          {/* Two stat cards matching Option 1 mockup */}
          <div className="grid grid-cols-2 gap-3 mt-3.5">
            <div className="bg-white/95 rounded-2xl p-3 border border-[#E7EFE8] shadow-xs flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E6F1E9] grid place-items-center shrink-0 text-lg">
                🌱
              </div>
              <div className="min-w-0">
                <div className="font-display font-semibold text-[15px] text-[#24382E] leading-tight">
                  {grownCount} of {suwar.length}
                </div>
                <div className="text-[11px] font-bold text-[#6F7F74] leading-tight">
                  Surahs blooming
                </div>
              </div>
            </div>

            <div className="bg-white/95 rounded-2xl p-3 border border-[#EFE7D8] shadow-xs flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FBEBC8] grid place-items-center shrink-0">
                <Star className="w-5 h-5 fill-[#E8A838] text-[#E8A838]" />
              </div>
              <div className="min-w-0">
                <div className="font-display font-semibold text-[15px] text-[#24382E] leading-tight">
                  {profile.stars} Stars
                </div>
                <div className="text-[11px] font-bold text-[#6F7F74] leading-tight">
                  collected
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Winding Garden Path */}
      <div className="relative px-4 pt-5 pb-4 bg-gradient-to-b from-[#E8F3E6] via-[#F2F7EE] to-[#FDF9F1]">
        {/* Vertical winding path behind cards */}
        <svg
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[260px] h-full pointer-events-none opacity-80"
          viewBox="0 0 260 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M130 0 C220 90, 40 180, 130 270 C220 360, 40 450, 130 540 C220 630, 40 720, 130 810 C220 900, 90 960, 130 1000"
            fill="none"
            stroke="#CDB998"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M130 0 C220 90, 40 180, 130 270 C220 360, 40 450, 130 540 C220 630, 40 720, 130 810 C220 900, 90 960, 130 1000"
            fill="none"
            stroke="#E5D5B8"
            strokeWidth="4"
            strokeDasharray="10 14"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 space-y-3.5">
          {suwar.map((surah, idx) => {
            const prog = getSurahProgress(profile, surah.id);
            const isActive = profile.activeSurahId === surah.id;
            const plantState: 'grown' | 'progress' | 'seed' = prog.grown
              ? 'grown'
              : prog.completedAyahs.length > 0 || isActive
                ? 'progress'
                : 'seed';
            const alignRight = idx % 2 === 1;
            const isDl = downloadedUrls.has(audioUrl(reciter, surah.id));
            const isBusy = downloadingSurahId === surah.id;

            return (
              <div
                key={surah.id}
                className={`flex items-center gap-3 ${alignRight ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Plant illustration */}
                <div className="shrink-0 w-14 h-14 grid place-items-center">
                  <GardenPlantSvg
                    plant={surah.plant}
                    isTree={surah.isTree}
                    state={plantState}
                    size={plantState === 'grown' ? 54 : 46}
                  />
                </div>

                {/* Surah Card */}
                <div
                  className={`flex-1 bg-white rounded-[20px] px-3.5 py-2.5 border-2 transition shadow-[0_6px_16px_rgba(36,56,46,0.06)] ${
                    prog.grown
                      ? 'border-[#7DBE95]'
                      : isActive
                        ? 'border-[#2E7D5B]'
                        : 'border-[#EFE7D8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSurah(surah.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-semibold text-[15px] text-[#24382E]">
                          {surah.id} · {surah.englishName}
                        </span>
                        <span className="font-arabic text-[15px] font-bold text-[#2E7D5B]" dir="rtl" lang="ar">
                          {surah.arabicName}
                        </span>
                      </div>

                      <div className="mt-0.5 text-[12px] font-bold">
                        {prog.grown ? (
                          <span className="text-[#2E7D5B]">✓ Grown · {surah.numberOfAyahs} ayahs</span>
                        ) : prog.completedAyahs.length > 0 ? (
                          <span className="text-[#C7831B]">
                            In Progress · {prog.completedAyahs.length} of {surah.numberOfAyahs} ayahs
                          </span>
                        ) : isActive ? (
                          <span className="text-[#2E7D5B]">
                            Planted · {surah.numberOfAyahs} ayahs
                          </span>
                        ) : (
                          <span className="text-[#7D8C82]">
                            Tap to plant · {surah.numberOfAyahs} ayahs
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDownloadSurah(surah)}
                      disabled={isBusy}
                      aria-label={isDl ? `${surah.englishName} saved offline` : `Download ${surah.englishName}`}
                      className={`w-7 h-7 rounded-full grid place-items-center shrink-0 border transition cursor-pointer ${
                        isDl
                          ? 'bg-[#E6F1E9] text-[#2E7D5B] border-[#C6E0CE]'
                          : 'bg-[#FDF9F1] text-[#7A8B80] border-[#EFE7D8] hover:border-[#2E7D5B]'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isDl ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {prog.recitedToParent && (
                    <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FBEBC8] text-[#8E5B10] text-[11px] font-extrabold">
                      <Star className="w-3 h-3 fill-[#E8A838] text-[#E8A838]" />
                      Recited to Mum/Dad ✓
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
