import React from 'react';
import { UserProfile } from '../types';
import { PWAInstallButton } from '../PWAInstallButton';
import { Moon, Sun } from 'lucide-react';
import { KahaniCoinIcon, StreakFlameIcon } from './DesignIcons';

interface TopHeaderProps {
  profile: UserProfile;
  onOpenLanguagePicker: () => void;
  onToggleTheme: () => void;
  onOpenStreak?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  profile,
  onToggleTheme,
  onOpenStreak,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/[0.08] select-none pt-safe">
      {/* Brand logo & title */}
      <div className="flex items-center gap-2">
        <img
          src="/logo.png"
          alt="Kahani AI"
          className="w-9 h-9 object-contain rounded-[12px] drop-shadow-md flex-shrink-0"
        />
        <span className="font-bold type-lg tracking-tight font-brand-serif text-white">
          Kahani AI
        </span>
      </div>

      {/* Right Stats & Tools */}
      <div className="flex items-center gap-2">
        {/* Streak Pill (Gold) */}
        <button
          onClick={onOpenStreak}
          className="flex items-center gap-1 px-3 py-1 rounded-[12px] bg-[#1F2126] border border-amber-500/30 hover:border-amber-400/50 text-amber-300 type-xs font-bold transition active:scale-95 cursor-pointer"
          title={`Daily Streak: ${profile.streak} days - Click to open timeline`}
          aria-label="Open Daily Streaks"
        >
          <StreakFlameIcon className="w-3.5 h-3.5" />
          <span className="tabular-nums">{profile.streak}d</span>
        </button>

        {/* Coins Pill (Gold) */}
        <div
          className="flex items-center gap-1 px-3 py-1 rounded-[12px] bg-[#1F2126] border border-amber-500/30 text-amber-200 type-xs font-bold"
          title={`Story Coins: ${profile.coins}`}
        >
          <KahaniCoinIcon className="w-3.5 h-3.5" />
          <span className="tabular-nums">{profile.coins}</span>
        </div>

        {/* Compact PWA Install Button */}
        <PWAInstallButton compact />

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className="p-2 rounded-[12px] bg-[#1F2126] border border-white/[0.08] text-zinc-300 hover:text-white transition active:scale-95"
          title={`Switch to ${profile.theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle theme"
        >
          {profile.theme === 'dark' ? (
            <Sun className="w-4 h-4 text-zinc-200" />
          ) : (
            <Moon className="w-4 h-4 text-zinc-200" />
          )}
        </button>
      </div>
    </header>
  );
};
