import React from 'react';

interface TeamCrestProps {
  code: string;
  primaryColor: string;
  secondaryColor?: string;
  size?: 'sm' | 'md' | 'lg';
  name?: string;
}

export function TeamCrest({
  code,
  primaryColor,
  secondaryColor = '#FFFFFF',
  size = 'md',
  name,
}: TeamCrestProps) {
  const dimensions =
    size === 'sm' ? 'w-7 h-7 text-[10px]' : size === 'lg' ? 'w-14 h-14 text-base' : 'w-9 h-9 text-xs';

  const label = code.slice(0, 3).toUpperCase();

  return (
    <div
      className={`${dimensions} shrink-0 rounded-lg flex items-center justify-center font-mono font-semibold tracking-tight border border-slate-200 dark:border-slate-700/80 select-none`}
      style={{
        backgroundColor: primaryColor,
        color: isLightHex(primaryColor) ? '#0F172A' : secondaryColor,
      }}
      aria-label={name ? `${name} crest` : `${label} crest`}
      title={name}
    >
      {label}
    </div>
  );
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
}
