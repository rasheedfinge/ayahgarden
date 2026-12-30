import React, { useState } from 'react';
import { SproutLogo } from './GardenArt';
import { AVATAR_OPTIONS } from '../engine/storage';
import type { ReaderMode } from '../engine/types';

interface OnboardingProps {
  onComplete: (name: string, avatar: string, mode: ReaderMode) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('🌱');
  const [mode, setMode] = useState<ReaderMode>('little');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(name.trim() || 'Little Gardener', avatar, mode);
  };

  return (
    <div className="min-h-full bg-[#FDF9F1] relative overflow-hidden flex flex-col justify-center px-5 py-8 pt-safe pb-safe">
      {/* Soft sunlit background shapes */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="345" cy="95" r="68" fill="#E4F1F7" opacity="0.85" />
        <circle cx="332" cy="70" r="24" fill="#FBE3A6" opacity="0.95" />
        <circle cx="32" cy="220" r="52" fill="#EAF4E8" opacity="0.95" />
        <path d="M0 740c90-35 190-10 390-38v150H0z" fill="#E3F0E6" opacity="0.85" />
      </svg>

      <div className="relative max-w-md w-full mx-auto">
        <div className="flex items-center justify-center gap-2.5 mb-4">
          <SproutLogo size={42} />
          <span className="font-display font-semibold text-3xl text-[#24382E] tracking-tight">AyahGarden</span>
        </div>

        <p className="text-center text-[#5A6D62] text-[15px] font-semibold mb-6">
          Plant Juz Amma one ayah at a time — watch every memorized surah bloom into a flower or tree!
        </p>

        <form onSubmit={handleSubmit} className="bg-white rounded-[28px] border border-[#EFE7D8] shadow-[0_12px_32px_rgba(36,56,46,0.06)] p-6 space-y-5">
          <div>
            <label htmlFor="child-name" className="block font-display font-semibold text-[15px] text-[#24382E] mb-2">
              Child&apos;s Name
            </label>
            <input
              id="child-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Yusuf, Maryam, Adam…"
              maxLength={24}
              className="w-full px-4 py-3 rounded-2xl border-2 border-[#EFE7D8] bg-[#FDF9F1] text-[#24382E] font-bold text-base focus:outline-none focus:border-[#2E7D5B]"
            />
          </div>

          <div>
            <div className="font-display font-semibold text-[15px] text-[#24382E] mb-2">
              Pick a Garden Buddy
            </div>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_OPTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setAvatar(em)}
                  aria-label={`Choose avatar ${em}`}
                  className={`h-12 rounded-2xl text-2xl grid place-items-center border-2 transition ${
                    avatar === em
                      ? 'bg-[#E6F1E9] border-[#2E7D5B] scale-105'
                      : 'bg-[#FDF9F1] border-[#EFE7D8] hover:border-[#C7DBC9]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="font-display font-semibold text-[15px] text-[#24382E] mb-2">
              Reading Age Mode
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('little')}
                className={`text-left p-3.5 rounded-2xl border-2 transition ${
                  mode === 'little'
                    ? 'bg-[#E6F1E9] border-[#2E7D5B]'
                    : 'bg-[#FDF9F1] border-[#EFE7D8]'
                }`}
              >
                <div className="font-display font-semibold text-[16px] text-[#24382E]">Little · 4–7</div>
                <div className="text-xs font-semibold text-[#5E7065] mt-0.5 leading-snug">
                  1 ayah at a time · 3-step Listen, Repeat, My Turn!
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMode('big')}
                className={`text-left p-3.5 rounded-2xl border-2 transition ${
                  mode === 'big'
                    ? 'bg-[#E6F1E9] border-[#2E7D5B]'
                    : 'bg-[#FDF9F1] border-[#EFE7D8]'
                }`}
              >
                <div className="font-display font-semibold text-[16px] text-[#24382E]">Big · 8–12</div>
                <div className="text-xs font-semibold text-[#5E7065] mt-0.5 leading-snug">
                  1–3 ayah chunks · 5-stage hifz loop &amp; meanings
                </div>
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 rounded-[20px] bg-[#E8A838] hover:bg-[#DC9B2B] active:scale-[0.99] text-[#24382E] font-display font-semibold text-lg shadow-[0_6px_18px_rgba(232,168,56,0.35)] transition cursor-pointer"
          >
            Start Growing! 🌱
          </button>

          <p className="text-center text-xs font-semibold text-[#7A8B80]">
            100% free · No ads · No accounts · All progress stays on this device
          </p>
        </form>
      </div>
    </div>
  );
};
