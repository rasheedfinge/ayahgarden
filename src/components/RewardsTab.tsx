import React from 'react';
import { Award, Star } from 'lucide-react';
import { GardenPlantSvg } from './GardenArt';
import { computeBadges, countGrownSurahs, countParentVerified } from '../engine/storage';
import type { ChildProfile, Surah } from '../engine/types';

interface RewardsTabProps {
  profile: ChildProfile;
  suwar: Surah[];
  onSelectSurah: (surahId: number) => void;
}

export const RewardsTab: React.FC<RewardsTabProps> = ({ profile, suwar, onSelectSurah }) => {
  const grownSurahs = suwar.filter((s) => profile.progress[s.id]?.grown);
  const grownCount = countGrownSurahs(profile);
  const parentCount = countParentVerified(profile);
  const badges = computeBadges(profile);

  return (
    <div className="px-4 pt-2 pb-8 space-y-5 max-w-md mx-auto">
      {/* Header */}
      <div>
        <div className="text-[12px] font-extrabold text-[#2E7D5B] uppercase tracking-[0.12em]">
          {profile.avatar} {profile.name}&apos;s Rewards
        </div>
        <h1 className="font-display font-semibold text-[27px] leading-tight text-[#24382E]">
          Stars &amp; Blooming Garden
        </h1>
      </div>

      {/* Honey-gold Stars Banner */}
      <div className="bg-gradient-to-br from-[#FBEBC8] via-[#FDF4DC] to-[#FFFFFF] rounded-[26px] border border-[#F0D9A3] p-5 shadow-[0_8px_22px_rgba(232,168,56,0.14)] flex items-center justify-between gap-4">
        <div>
          <div className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-[#8E5B10]">
            Total Stars Earned
          </div>
          <div className="font-display font-bold text-[44px] leading-none text-[#24382E] mt-1">
            {profile.stars}
          </div>
          <div className="text-[13px] font-bold text-[#6E5C38] mt-1.5">
            {grownCount} surahs bloomed · {parentCount} recited to Mum/Dad
          </div>
        </div>
        <div className="w-16 h-16 rounded-2xl bg-[#E8A838] grid place-items-center shadow-[0_8px_18px_rgba(232,168,56,0.35)] shrink-0">
          <Star className="w-9 h-9 fill-white text-white" />
        </div>
      </div>

      {/* My Garden Meadow */}
      <section className="bg-white rounded-[26px] border border-[#EFE7D8] overflow-hidden shadow-xs">
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <h2 className="font-display font-semibold text-[18px] text-[#24382E]">
            My Garden Bed
          </h2>
          <span className="text-xs font-extrabold text-[#2E7D5B] bg-[#E6F1E9] px-2.5 py-0.5 rounded-full">
            {grownCount} / {suwar.length}
          </span>
        </div>

        <div className="relative bg-gradient-to-b from-[#EBF5FA] via-[#EDF6EC] to-[#D6EAD7] px-4 pt-4 pb-5 min-h-[146px]">
          {grownSurahs.length === 0 ? (
            <div className="text-center py-5">
              <div className="inline-block mb-1">
                <GardenPlantSvg plant="daisy" state="seed" size={56} />
              </div>
              <div className="font-display font-semibold text-base text-[#24382E]">
                Your first flower is waiting!
              </div>
              <div className="text-xs font-semibold text-[#5E7065] mt-0.5">
                Tap “I Said It! ⭐” on every ayah of Al-Ikhlaas to bloom it here.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2.5">
              {grownSurahs.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSurah(s.id)}
                  className="bg-white/85 hover:bg-white rounded-2xl p-2 border border-[#DCEAD9] flex flex-col items-center text-center transition cursor-pointer"
                >
                  <GardenPlantSvg plant={s.plant} isTree={s.isTree} state="grown" size={44} />
                  <span className="text-[11px] font-extrabold text-[#24382E] leading-tight mt-0.5 truncate w-full">
                    {s.englishName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Badges */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-5 h-5 text-[#2E7D5B]" />
          <h2 className="font-display font-semibold text-[18px] text-[#24382E]">Garden Badges</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl p-3.5 border transition ${
                b.unlocked
                  ? 'bg-white border-[#D6E6DA] shadow-xs'
                  : 'bg-[#F7F3EA] border-[#EFE7D8] opacity-65'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-2xl ${b.unlocked ? '' : 'grayscale'}`}>{b.emoji}</span>
                {b.unlocked && (
                  <span className="px-2 py-0.5 rounded-full bg-[#E6F1E9] text-[#2E7D5B] text-[10px] font-extrabold">
                    Earned ✓
                  </span>
                )}
              </div>
              <div className="font-display font-semibold text-[14px] text-[#24382E] leading-tight">
                {b.title}
              </div>
              <div className="text-[11px] font-semibold text-[#6F7F74] mt-0.5 leading-snug">
                {b.description}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
