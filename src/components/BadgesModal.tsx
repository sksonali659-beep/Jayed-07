import React from 'react';
import { Award, X, Check } from 'lucide-react';
import { ALL_BADGES } from '../badges';
import { UserProgress, AppLanguage } from '../types';
import { BadgeLineIcon } from './DesignIcons';
import { EmptyBadgesIllustration } from './EmptyStateIllustrations';
import { getUiCopy } from '../utils/microcopy';
import { getProfile } from '../storage';

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: UserProgress;
  language?: AppLanguage;
}

export const BadgesModal: React.FC<BadgesModalProps> = ({ isOpen, onClose, progress, language }) => {
  if (!isOpen) return null;

  const unlockedSet = new Set(progress.unlockedBadgeIds || []);
  const resolvedLang = language || getProfile().preferredLanguage || 'Hinglish';
  const uiCopy = getUiCopy(resolvedLang);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl p-6 overflow-hidden kahani-card rounded-[20px] text-white max-h-[85vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 mb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="type-lg font-bold font-brand-serif tracking-tight text-white">Badges & Achievements</h2>
              <p className="type-xs text-zinc-400">
                {uiCopy.badgeEarnedLabel}: {unlockedSet.size} / {ALL_BADGES.length}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-[12px] hover:bg-zinc-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Empty Badges State Banner when 0 badges earned yet */}
        {unlockedSet.size === 0 ? (
          <div
            className="p-4 mb-4 rounded-[12px] bg-[#0B0B0B]/70 border border-white/[0.08] flex flex-col items-center text-center space-y-2"
            data-testid="empty-badges-state"
          >
            <EmptyBadgesIllustration className="w-20 h-20 mx-auto" />
            <h3 className="type-base font-bold font-brand-serif text-white">
              {uiCopy.emptyBadgesTitle}
            </h3>
            <p className="type-xs text-zinc-400 max-w-xs">
              {uiCopy.emptyBadgesBody}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="glow-crimson-btn px-4 py-1.5 rounded-[12px] text-white font-bold type-xs transition active:scale-95 cursor-pointer"
            >
              {uiCopy.emptyBadgesCta}
            </button>
          </div>
        ) : (
          <div className="p-4 mb-4 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/20 border border-[#E5173F]/40 flex items-center justify-center type-lg font-bold font-mono text-white">
                L{progress.level}
              </div>
              <div>
                <h3 className="type-sm font-bold text-white">Level {progress.level} Explorer</h3>
                <p className="type-xs text-zinc-300 font-mono tabular-nums">{progress.xp} Total XP</p>
              </div>
            </div>
            <div className="text-right">
              <span className="type-xs text-zinc-400">Next Level</span>
              <div className="w-24 h-2 bg-zinc-800 rounded-full mt-1 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-[#E5173F] rounded-full transition-all"
                  style={{ width: `${progress.xp % 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Badges Grid */}
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3 pr-1">
          {ALL_BADGES.map((badge) => {
            const isEarned = unlockedSet.has(badge.id);
            return (
              <div
                key={badge.id}
                className={`p-3 rounded-[12px] border transition-all flex flex-col items-center text-center ${
                  isEarned
                    ? 'bg-zinc-900 border-amber-500/40 shadow-md'
                    : 'bg-zinc-900/40 border-white/5 opacity-55'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-[12px] mb-2 flex items-center justify-center ${
                    isEarned
                      ? 'bg-amber-500/15 border border-amber-400/40 text-amber-400'
                      : 'bg-zinc-800 border border-white/10 text-zinc-500'
                  }`}
                >
                  <BadgeLineIcon badgeId={badge.id} className="w-5 h-5" />
                </div>
                <h4 className="type-xs font-bold text-white mb-0.5 line-clamp-1">{badge.title}</h4>
                <p className="type-xs text-zinc-400 line-clamp-2 leading-snug mb-1.5">{badge.description}</p>
                <span
                  className={`type-xs font-semibold px-2 py-0.5 rounded-[12px] border inline-flex items-center gap-1 ${
                    isEarned
                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                      : 'bg-zinc-800 text-zinc-400 border-white/10'
                  }`}
                >
                  {isEarned ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>{uiCopy.badgeEarnedLabel}</span>
                    </>
                  ) : (
                    badge.requirementText
                  )}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 text-center type-xs text-zinc-400">
          Developed by Jayed · Kahani AI Badges
        </div>
      </div>
    </div>
  );
};
