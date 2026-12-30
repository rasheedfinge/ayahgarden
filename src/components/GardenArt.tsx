import React from 'react';

export const SproutLogo: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <div
    style={{ width: size, height: size }}
    className="rounded-[11px] bg-[#E3F0E6] grid place-items-center shrink-0"
  >
    <svg width={Math.round(size * 0.68)} height={Math.round(size * 0.68)} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21V11" stroke="#2E7D5B" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M12 13C12 8 8.5 6 4 6c0 4.5 3.5 7 8 7z" fill="#7DBE95" />
      <path d="M12 11c0-4.5 3-7 8-7 0 4.5-3.5 7-8 7z" fill="#2E7D5B" />
    </svg>
  </div>
);

interface PlantProps {
  plant: string;
  isTree?: boolean;
  state: 'grown' | 'progress' | 'seed';
  size?: number;
}

const FLOWER_PALETTES: Record<string, { petal: string; center: string; stem?: string }> = {
  daisy: { petal: '#F29CA8', center: '#F6C453' },
  tulip: { petal: '#E86F68', center: '#F8B195' },
  sunflower: { petal: '#F3B63A', center: '#7B5233' },
  lavender: { petal: '#A78BFA', center: '#EDE9FE' },
  marigold: { petal: '#F59E0B', center: '#FEF3C7' },
  rose: { petal: '#E87996', center: '#FDE68A' },
  bluebell: { petal: '#6CA6CD', center: '#E0F2FE' },
  clover: { petal: '#52B788', center: '#D8F3DC' },
  poppy: { petal: '#EB6A5B', center: '#3B2F2F' },
  jasmine: { petal: '#FFFDF7', center: '#F4B942' },
  hibiscus: { petal: '#F28482', center: '#F6BD60' },
  'olive-sprout': { petal: '#74B49B', center: '#2E7D5B' },
};

export const GardenPlantSvg: React.FC<PlantProps> = ({ plant, isTree, state, size = 46 }) => {
  if (state === 'seed') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="38" rx="14" ry="4.5" fill="#DFD5C0" />
        <path d="M24 37V31" stroke="#8DAE97" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M24 33c0-3-2.4-4.6-5-4.6 0 2.6 2.2 4.6 5 4.6z" fill="#A5C9B0" />
        <path d="M24 32c0-3 2.4-4.6 5-4.6 0 2.6-2.2 4.6-5 4.6z" fill="#7DBE95" />
      </svg>
    );
  }

  if (state === 'progress') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="40" rx="13" ry="4" fill="#D4E6D8" />
        <path d="M24 39V22" stroke="#2E7D5B" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M24 31c0-5-4-7.5-9-7.5 0 4.5 4 7.5 9 7.5z" fill="#7DBE95" />
        <path d="M24 27c0-5 4-7.5 9-7.5 0 4.5-4 7.5-9 7.5z" fill="#4BA37B" />
        <circle cx="24" cy="18" r="5" fill="#F3B63A" />
        <circle cx="24" cy="18" r="2.2" fill="#FFF7DF" />
      </svg>
    );
  }

  if (isTree || plant.includes('tree') || plant.includes('palm') || plant.includes('sapling') || plant.includes('pomegranate')) {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="42" rx="14" ry="3.8" fill="#CBE2D1" />
        <path d="M24 41V24" stroke="#8C6245" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="24" cy="18" r="11" fill="#2E7D5B" />
        <circle cx="17" cy="21" r="7.5" fill="#4BA37B" />
        <circle cx="31" cy="21" r="7.5" fill="#4BA37B" />
        <circle cx="24" cy="13" r="7" fill="#6BBF8E" />
        <circle cx="20" cy="19" r="2.2" fill="#F3B63A" />
        <circle cx="28" cy="16" r="2.2" fill="#F3B63A" />
        <circle cx="25" cy="23" r="2" fill="#F29CA8" />
      </svg>
    );
  }

  if (plant === 'tulip') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="42" rx="12" ry="3.5" fill="#CBE2D1" />
        <path d="M24 41V22" stroke="#2E7D5B" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M24 35c-5 0-8-3.5-8-7.5 3.5 0 7 2.5 8 7.5z" fill="#6BBF8E" />
        <path d="M24 34c5 0 8-3.5 8-7.5-3.5 0-7 2.5-8 7.5z" fill="#4BA37B" />
        <path d="M16 14c0 7 3.5 11 8 11s8-4 8-11c-2.5 1.5-4 3-4 3l-4-5-4 5s-1.5-1.5-4-3z" fill="#E86F68" />
      </svg>
    );
  }

  const pal = FLOWER_PALETTES[plant] || FLOWER_PALETTES.daisy;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <ellipse cx="24" cy="42" rx="12" ry="3.5" fill="#CBE2D1" />
      <path d="M24 41V23" stroke="#2E7D5B" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 35c-5 0-8-3-8-6.5 3.5 0 6.8 2 8 6.5z" fill="#7DBE95" />
      <path d="M24 33c5 0 8-3 8-6.5-3.5 0-6.8 2-8 6.5z" fill="#4BA37B" />
      <circle cx="24" cy="11.5" r="5.2" fill={pal.petal} stroke="#EFE7D8" strokeWidth="0.6" />
      <circle cx="30.5" cy="15.5" r="5.2" fill={pal.petal} stroke="#EFE7D8" strokeWidth="0.6" />
      <circle cx="28" cy="22.5" r="5.2" fill={pal.petal} stroke="#EFE7D8" strokeWidth="0.6" />
      <circle cx="20" cy="22.5" r="5.2" fill={pal.petal} stroke="#EFE7D8" strokeWidth="0.6" />
      <circle cx="17.5" cy="15.5" r="5.2" fill={pal.petal} stroke="#EFE7D8" strokeWidth="0.6" />
      <circle cx="24" cy="17.5" r="4.8" fill={pal.center} />
    </svg>
  );
};
