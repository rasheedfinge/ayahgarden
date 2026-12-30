import React from 'react';
import { Lock } from 'lucide-react';
import { SproutLogo } from './GardenArt';
import type { ReaderMode } from '../engine/types';

interface TopBarProps {
  mode: ReaderMode;
  onModeChange: (mode: ReaderMode) => void;
  avatar?: string;
  showLock?: boolean;
  onRightAction: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onModeChange,
  avatar,
  showLock,
  onRightAction,
}) => {
  return (
    <header className="relative z-10 flex items-center justify-between gap-2 px-4 pt-safe pb-2">
      <div className="flex items-center gap-2 min-w-0">
        <SproutLogo size={32} />
        <span className="font-display font-semibold text-[18px] text-[#24382E] tracking-tight truncate">
          AyahGarden
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div
          role="group"
          aria-label="Reader age mode"
          className="flex items-center bg-[#EFE8DA] p-0.5 rounded-full border border-[#E6DEC9]"
        >
          <button
            type="button"
            onClick={() => onModeChange('little')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
              mode === 'little'
                ? 'bg-white text-[#2E7D5B] shadow-xs'
                : 'text-[#6F7F74] hover:text-[#24382E]'
            }`}
          >
            Little · 4–7
          </button>
          <button
            type="button"
            onClick={() => onModeChange('big')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
              mode === 'big'
                ? 'bg-white text-[#2E7D5B] shadow-xs'
                : 'text-[#6F7F74] hover:text-[#24382E]'
            }`}
          >
            Big · 8–12
          </button>
        </div>

        <button
          type="button"
          onClick={onRightAction}
          aria-label={showLock ? 'Open Parent Corner' : 'Switch child profile'}
          className="w-8 h-8 rounded-full bg-white border border-[#EFE7D8] grid place-items-center text-sm shadow-xs hover:border-[#2E7D5B] transition cursor-pointer"
        >
          {showLock ? <Lock className="w-4 h-4 text-[#6F7F74]" /> : <span>{avatar || '🌱'}</span>}
        </button>
      </div>
    </header>
  );
};
