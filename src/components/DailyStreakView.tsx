import React, { useState, useEffect } from 'react';
import { UserProfile, UserProgress } from '../types';
import {
  claimDailyStreak,
  getDailyStreakInfo,
  getStoredProgress,
  restoreBrokenStreak,
  DAILY_STREAK_CONFIG,
  getSecondsUntilKolkataMidnight,
  formatCountdownHMS,
} from '../storage';
import { playCoinSound, playSuccessSound } from '../soundEngine';
import { triggerConfetti } from '../utils/confetti';
import {
  ArrowLeft,
  Check,
  Lock,
  HelpCircle,
  X,
  RotateCcw,
  Sparkles,
  Shield,
} from 'lucide-react';
import { KahaniCoinIcon, StreakFlameIcon } from './DesignIcons';
import { EmptyStreakIllustration } from './EmptyStateIllustrations';
import { getStreakDayCopy, getUiCopy } from '../utils/microcopy';
import { triggerCoinFly } from '../utils/microInteractions';

interface DailyStreakViewProps {
  profile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onBack: () => void;
}

export const DailyStreakView: React.FC<DailyStreakViewProps> = ({
  profile,
  onUpdateProfile,
  onBack,
}) => {
  const [progress, setProgress] = useState<UserProgress>(() => getStoredProgress());
  const [streakInfo, setStreakInfo] = useState(() => getDailyStreakInfo());
  const [countdown, setCountdown] = useState(() => formatCountdownHMS(getSecondsUntilKolkataMidnight()));
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showRestoreSheet, setShowRestoreSheet] = useState(streakInfo.isBroken);
  const [claimedDayAnim, setClaimedDayAnim] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const userLang = profile.preferredLanguage || 'Hinglish';
  const uiCopy = getUiCopy(userLang);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Live countdown to midnight in Asia/Kolkata (IST)
  useEffect(() => {
    const timer = setInterval(() => {
      const remainingSeconds = getSecondsUntilKolkataMidnight();
      setCountdown(formatCountdownHMS(remainingSeconds));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const refreshStreakData = () => {
    const updatedProg = getStoredProgress();
    const updatedInfo = getDailyStreakInfo();
    setProgress(updatedProg);
    setStreakInfo(updatedInfo);
    setShowRestoreSheet(updatedInfo.isBroken);
    onUpdateProfile({
      coins: updatedProg.coins,
      streak: updatedProg.streakCount,
    });
  };

  // Handle claiming today's reward
  const handleClaim = (dayNum: number, e?: React.MouseEvent<HTMLElement>) => {
    if (!streakInfo.canClaim || streakInfo.isBroken) return;

    playCoinSound();
    setClaimedDayAnim(dayNum);
    triggerCoinFly({
      fromElement: e?.currentTarget || null,
      count: dayNum === 7 ? 10 : 6,
    });

    claimDailyStreak();
    playSuccessSound();

    try {
      triggerConfetti();
    } catch {}

    const dayCelebration = getStreakDayCopy(dayNum, userLang);
    setTimeout(() => {
      setClaimedDayAnim(null);
      refreshStreakData();
      showToast(dayCelebration.toastLine);
    }, 450);
  };

  // Handle free streak restore
  const handleRestore = () => {
    playCoinSound();
    restoreBrokenStreak();
    playSuccessSound();
    try {
      triggerConfetti();
    } catch {}
    refreshStreakData();
    showToast(uiCopy.streakSafeToast);
  };

  const cycleLength = DAILY_STREAK_CONFIG.cycleLength;
  const currentStreak = progress.streakCount || 0;
  const isClaimedToday = !streakInfo.canClaim && !streakInfo.isBroken;
  const targetTodayDay = streakInfo.cycleDayNumber;
  const activeDayCopy = getStreakDayCopy(targetTodayDay, userLang);

  const daysTimeline = Array.from({ length: cycleLength }, (_, i) => {
    const dayNum = i + 1;
    const reward = DAILY_STREAK_CONFIG.rewards[i] || 20;
    const isBonus = dayNum === DAILY_STREAK_CONFIG.bonusDay;

    let isClaimed = false;
    let isToday = false;
    let isTomorrow = false;
    let isLocked = false;

    if (streakInfo.isBroken) {
      isLocked = dayNum > 1;
      isToday = dayNum === 1;
    } else if (isClaimedToday) {
      if (dayNum <= targetTodayDay) {
        isClaimed = true;
      }
      if (dayNum === targetTodayDay) {
        isToday = true;
      } else if (dayNum === (targetTodayDay % cycleLength) + 1) {
        isTomorrow = true;
      } else if (dayNum > targetTodayDay) {
        isLocked = true;
      }
    } else {
      if (dayNum < targetTodayDay) {
        isClaimed = true;
      } else if (dayNum === targetTodayDay) {
        isToday = true;
      } else if (dayNum === (targetTodayDay % cycleLength) + 1) {
        isTomorrow = true;
      } else {
        isLocked = true;
      }
    }

    return {
      dayNum,
      reward,
      isBonus,
      isClaimed,
      isToday,
      isTomorrow,
      isLocked,
    };
  });

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#0B0B0B] text-white overflow-y-auto no-scrollbar pb-28 select-none screen-transition-enter">
      {/* 1. TOP BAR */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/10 pt-safe">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-[12px] bg-[#1F2126] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition active:scale-95 cursor-pointer shadow-sm"
            aria-label={uiCopy.goBack}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="type-lg font-bold font-brand-serif text-white tracking-tight">
            Daily Streaks
          </h1>
        </div>

        <div
          data-coin-pill="true"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-amber-500/15 border border-amber-500/30 text-amber-200 type-xs font-bold shadow-sm"
          title={`Coin Balance: ${profile.coins}`}
        >
          <KahaniCoinIcon className="w-4 h-4" />
          <span className="font-mono">{profile.coins.toLocaleString()}</span>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="max-w-xl w-full mx-auto px-4 py-4 space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-extrabold type-xs flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 2. HERO / EMPTY STREAK SECTION */}
        <div className="relative overflow-hidden rounded-[20px] kahani-card border-amber-500/25 p-6">
          <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-[#E5173F]/10 blur-2xl pointer-events-none" />

          <button
            onClick={() => setShowHelpModal(true)}
            className="absolute top-4 right-4 p-2 rounded-[12px] bg-black/40 hover:bg-black/60 border border-white/10 text-zinc-300 hover:text-white transition active:scale-90 cursor-pointer"
            title="How streaks work"
            aria-label="How streaks work"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {currentStreak === 0 ? (
            <div
              className="flex flex-col items-center justify-center text-center py-2 relative z-10 space-y-3"
              data-testid="empty-streak-state"
            >
              <EmptyStreakIllustration className="w-24 h-24 mx-auto" />
              <div className="space-y-1 max-w-xs">
                <h2 className="type-lg font-extrabold text-white font-brand-serif">
                  {uiCopy.emptyStreakTitle}
                </h2>
                <p className="type-xs text-zinc-300">
                  {uiCopy.emptyStreakBody}
                </p>
              </div>
              {streakInfo.canClaim && !streakInfo.isBroken && (
                <button
                  type="button"
                  onClick={(e) => handleClaim(targetTodayDay, e)}
                  className="glow-crimson-btn px-6 py-2.5 rounded-[12px] text-white font-bold type-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  <span>{uiCopy.emptyStreakCta}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-2 relative z-10">
              <div className="flex items-center justify-center gap-3">
                <span className="text-5xl sm:text-6xl font-extrabold text-white tracking-tight font-brand-serif drop-shadow-md">
                  {currentStreak}
                </span>
                <StreakFlameIcon className="w-11 h-11 drop-shadow-[0_0_12px_rgba(245,158,11,0.4)]" />
              </div>
              <div className="mt-1 type-sm font-extrabold tracking-widest uppercase text-amber-300 font-brand-serif">
                {activeDayCopy.title}
              </div>
              <p className="mt-2 type-xs text-zinc-300 max-w-xs">
                {activeDayCopy.celebrationLine}
              </p>
            </div>
          )}
        </div>

        {/* 3. VERTICAL TIMELINE OF 7 DAY CARDS */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-1 mb-2">
            <h2 className="type-sm font-bold text-zinc-300 uppercase tracking-wider">
              7-Day Reward Cycle
            </h2>
            <span className="type-xs text-zinc-500 font-mono">Asia/Kolkata (IST)</span>
          </div>

          <div className="relative pl-6 space-y-4">
            {daysTimeline.map((item, index) => {
              const isLast = index === daysTimeline.length - 1;
              const nextItem = daysTimeline[index + 1];
              const lineIsGold = item.isClaimed && (nextItem ? nextItem.isClaimed : false);
              const dayCopy = getStreakDayCopy(item.dayNum, userLang);

              return (
                <div key={item.dayNum} className="relative flex items-center gap-4">
                  {!isLast && (
                    <div
                      className={`absolute left-4 top-8 bottom-0 w-0.5 -translate-x-1/2 z-0 ${
                        lineIsGold ? 'bg-amber-400' : 'bg-zinc-800'
                      }`}
                      style={{ height: 'calc(100% + 16px)' }}
                    />
                  )}

                  {/* Hexagon Node on the line */}
                  <div className="relative z-10 w-8 h-8 flex items-center justify-center flex-shrink-0">
                    <svg viewBox="0 0 32 32" className="w-8 h-8 drop-shadow-sm">
                      <polygon
                        points="16,2 29,9 29,23 16,30 3,23 3,9"
                        fill={item.isClaimed || (item.isToday && streakInfo.canClaim) ? '#D97706' : '#27272A'}
                        stroke={item.isClaimed || (item.isToday && streakInfo.canClaim) ? '#FBBF24' : '#3F3F46'}
                        strokeWidth="2"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      {item.isClaimed ? (
                        <Check className="w-4 h-4 text-white stroke-[3]" />
                      ) : item.isToday && streakInfo.canClaim ? (
                        <StreakFlameIcon className="w-3.5 h-3.5 text-white fill-white" />
                      ) : (
                        <Lock className="w-3 h-3 text-zinc-400" />
                      )}
                    </div>
                  </div>

                  {/* Card */}
                  <div
                    className={`flex-1 flex items-center justify-between p-4 rounded-[12px] kahani-card transition-all duration-150 ${
                      item.isToday && streakInfo.canClaim
                        ? 'border-amber-500/50 ring-1 ring-amber-500/20'
                        : item.isClaimed
                        ? 'text-zinc-300'
                        : 'text-zinc-400 opacity-85'
                    }`}
                  >
                    <div className="space-y-1 pr-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold type-sm text-white font-brand-serif">
                          {dayCopy.title}
                        </span>
                        {item.isBonus && (
                          <span className="type-xs font-extrabold uppercase tracking-wide text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-[12px] border border-amber-500/40">
                            Day 7 Bonus
                          </span>
                        )}
                      </div>

                      <p className="type-xs text-zinc-400 leading-snug">
                        {dayCopy.celebrationLine}
                      </p>

                      <div className="pt-1">
                        {item.isClaimed ? (
                          <span className="inline-flex items-center gap-1 type-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-[12px] border border-emerald-500/20">
                            <Check className="w-3 h-3" />
                            <span>{uiCopy.badgeEarnedLabel}</span>
                          </span>
                        ) : item.isTomorrow ? (
                          <span className="type-xs font-mono font-medium text-amber-400">
                            {uiCopy.opensInPrefix} {countdown}
                          </span>
                        ) : item.isToday && streakInfo.canClaim ? (
                          <button
                            onClick={(e) => handleClaim(item.dayNum, e)}
                            disabled={claimedDayAnim === item.dayNum}
                            className="px-4 py-1.5 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3 h-3 text-amber-200" />
                            <span>{uiCopy.letUsStart}</span>
                          </button>
                        ) : item.isToday && !streakInfo.canClaim ? (
                          <span className="inline-flex items-center gap-1 type-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-[12px] border border-emerald-500/20">
                            <Check className="w-3 h-3" />
                            <span>{uiCopy.badgeEarnedLabel}</span>
                          </span>
                        ) : (
                          <span className="type-xs text-zinc-500 flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>{uiCopy.badgeLockedLabel}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right side: Coin badge */}
                    <div className="flex flex-col items-center justify-center pl-3 text-center shrink-0">
                      <div className="w-8 h-8 rounded-[12px] flex items-center justify-center">
                        <KahaniCoinIcon
                          className={`w-6 h-6 ${
                            item.isClaimed || item.isToday ? 'opacity-100' : 'opacity-40 grayscale'
                          }`}
                        />
                      </div>
                      <span
                        className={`type-xs font-extrabold mt-0.5 font-mono ${
                          item.isClaimed || item.isToday ? 'text-amber-300' : 'text-zinc-500'
                        }`}
                      >
                        +{item.reward}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-center type-xs text-zinc-500 pt-2">
          After Day 7, the cycle restarts with continuous bonus rewards.
        </p>
      </div>

      {/* 4. HELP MODAL */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowHelpModal(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <StreakFlameIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="type-lg font-bold text-white font-brand-serif">
                  How Streaks Work
                </h3>
                <p className="type-xs text-zinc-400">Asia/Kolkata (IST) daily timer</p>
              </div>
            </div>

            <div className="space-y-2.5 type-xs text-zinc-300 leading-relaxed">
              <div className="p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <strong className="text-white flex items-center gap-1.5 mb-0.5">
                  <StreakFlameIcon className="w-3.5 h-3.5" />
                  <span>Daily Check-in</span>
                </strong>
                Check in once every calendar day before midnight IST to keep your flame alive.
              </div>
              <div className="p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <strong className="text-amber-300 flex items-center gap-1.5 mb-0.5">
                  <KahaniCoinIcon className="w-3.5 h-3.5" />
                  <span>Escalating Rewards</span>
                </strong>
                Day 1 starts at 20 coins, scaling up to 100 Bonus Coins on Day 7. After Day 7, the cycle smoothly restarts!
              </div>
              <div className="p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <strong className="text-emerald-300 flex items-center gap-1.5 mb-0.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Zero Penalty Guarantee</span>
                </strong>
                Missed a day? Don't worry! Kahani AI provides a free "Restore streak" button with zero payment or penalty.
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-sm transition active:scale-95 cursor-pointer"
            >
              Got it!
            </button>
          </div>
        </div>
      )}

      {/* 5. STREAK BROKEN SHEET */}
      {showRestoreSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md kahani-card rounded-t-[20px] sm:rounded-[20px] p-6 relative space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/20 border border-[#E5173F]/30 flex items-center justify-center text-[#E5173F]">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="type-lg font-bold text-white font-brand-serif">
                  Streak Broken!
                </h3>
                <p className="type-xs text-zinc-400">
                  You missed checking in yesterday.
                </p>
              </div>
            </div>

            <p className="type-xs text-zinc-300 leading-relaxed bg-zinc-900/80 p-4 rounded-[12px] border border-white/10">
              In Kahani AI, you are family! You never lose your hard-earned record. Restore your {currentStreak}-day streak right now for free with zero penalties.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleRestore}
                className="flex-1 py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-extrabold type-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <StreakFlameIcon className="w-4 h-4 text-white fill-white" />
                <span>Restore Streak (Free)</span>
              </button>

              <button
                onClick={() => setShowRestoreSheet(false)}
                className="px-4 py-3 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 type-xs font-semibold transition active:scale-95 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
