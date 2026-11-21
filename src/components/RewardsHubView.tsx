import React, { useState } from 'react';
import { claimDailyMission, claimDailyStreak, getDailyMissions, getDailyStreakInfo, getStoredProgress, restoreBrokenStreak, STREAK_REWARDS } from '../storage';
import { playCoinSound, playSuccessSound } from '../soundEngine';
import { shareOrDownloadCard } from '../shareCanvas';
import { SpinWheelCanvas } from './SpinWheelCanvas';
import { CoinStoreModal } from './CoinStoreModal';
import { WalletHistoryModal } from './WalletHistoryModal';

interface RewardsHubViewProps {
  onRefreshProfile: () => void;
}

export const RewardsHubView: React.FC<RewardsHubViewProps> = ({ onRefreshProfile }) => {
  const [progress, setProgress] = useState(getStoredProgress());
  const [streakInfo, setStreakInfo] = useState(getDailyStreakInfo());
  const [missions, setMissions] = useState(getDailyMissions());

  const [isStoreOpen, setIsStoreOpen] = useState(false);
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [claimedMissionId, setClaimedMissionId] = useState<string | null>(null);

  const refreshAllState = () => {
    const p = getStoredProgress();
    setProgress(p);
    setStreakInfo(getDailyStreakInfo());
    setMissions(getDailyMissions());
    onRefreshProfile();
  };

  const handleClaimStreak = () => {
    if (!streakInfo.canClaim) return;
    playCoinSound();
    const { coinsEarned } = claimDailyStreak();
    playSuccessSound();
    refreshAllState();
  };

  const handleRestoreStreak = () => {
    restoreBrokenStreak();
    playCoinSound();
    refreshAllState();
  };

  const handleClaimMission = (missionId: string) => {
    setClaimedMissionId(missionId);
    playCoinSound();

    setTimeout(() => {
      claimDailyMission(missionId);
      playSuccessSound();
      setClaimedMissionId(null);
      refreshAllState();
    }, 400);
  };

  const handleShareStreak = async () => {
    await shareOrDownloadCard({
      title: `🔥 ${progress.streakCount}-Day Streak Champion!`,
      subtitle: `Consistent daily adda & stories on Kahani AI`,
      scoreText: `${progress.streakCount} Day Streak Record`,
      badgeIcon: '🔥',
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5 pb-24 max-w-2xl mx-auto w-full animate-fadeIn">
      {/* 1. Header & Coin Wallet Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-amber-500/30 shadow-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-2xl">
            🪙
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">Wallet Balance</div>
            <div className="text-2xl font-extrabold text-amber-400 font-mono tabular-nums flex items-center gap-1.5">
              <span>{progress.coins}</span>
              <span className="text-xs font-normal text-slate-300">Coins</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsWalletOpen(true)}
            className="px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800/80 hover:bg-slate-700/80 rounded-xl border border-slate-700 transition-all active:scale-95"
          >
            📜 Logs
          </button>
          <button
            onClick={() => setIsStoreOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1"
          >
            <span>+ Refill</span>
            <span>✨</span>
          </button>
        </div>
      </div>

      {/* 2. Daily Streak Section */}
      <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl animate-pulse">🔥</span>
            <div>
              <h2 className="text-base font-bold text-white">7-Day Login Streak</h2>
              <p className="text-xs text-slate-400">Resets at IST Midnight (Asia/Kolkata)</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono font-bold text-amber-400">{progress.streakCount} Day Streak</span>
          </div>
        </div>

        {/* Broken Streak Warning Card */}
        {streakInfo.isBroken && (
          <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">💔</span>
              <div>
                <div className="text-xs font-bold text-rose-300">Streak Broken!</div>
                <div className="text-[11px] text-slate-300">You missed a day, but you can restore it for free!</div>
              </div>
            </div>
            <button
              onClick={handleRestoreStreak}
              className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-md transition-all active:scale-95 shrink-0"
            >
              Restore Free
            </button>
          </div>
        )}

        {/* 7-Day Calendar Nodes */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {STREAK_REWARDS.map((reward, idx) => {
            const dayNum = idx + 1;
            const isCompleted = !streakInfo.isBroken && dayNum < progress.streakCount;
            const isToday = !streakInfo.isBroken && dayNum === progress.streakCount;

            return (
              <div
                key={dayNum}
                className={`p-2 rounded-2xl border text-center flex flex-col items-center justify-between transition-all ${
                  isToday
                    ? 'bg-amber-500/20 border-amber-400/80 shadow-md shadow-amber-500/10'
                    : isCompleted
                    ? 'bg-emerald-950/40 border-emerald-500/40 opacity-75'
                    : 'bg-slate-800/40 border-slate-700/50 opacity-50'
                }`}
              >
                <span className="text-[10px] font-semibold text-slate-400">D{dayNum}</span>
                <span className="text-sm my-0.5">{isCompleted ? '✅' : isToday ? '🔥' : '🪙'}</span>
                <span className="text-[10px] font-mono font-bold text-amber-300">+{reward}</span>
              </div>
            );
          })}
        </div>

        {/* Claim Button */}
        {streakInfo.canClaim && !streakInfo.isBroken && (
          <button
            onClick={handleClaimStreak}
            className="w-full py-3 text-sm font-extrabold text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 rounded-2xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <span>Claim Day {progress.streakCount} Reward (+{streakInfo.nextRewardCoins} Coins)</span>
            <span>✨</span>
          </button>
        )}

        {/* Share Streak Milestone Card */}
        <button
          onClick={handleShareStreak}
          className="w-full py-2.5 px-4 text-xs font-bold text-amber-300 bg-amber-950/40 border border-amber-500/30 hover:bg-amber-900/40 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-1.5"
        >
          <span>Share Streak Milestone Card</span>
          <span>📲</span>
        </button>
      </div>

      {/* 3. Spin Wheel Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>🎡</span> 4-Hour Spin Wheel
          </h2>
          <span className="text-xs text-slate-400">Win up to 50 Coins</span>
        </div>
        <SpinWheelCanvas onSpinCompleted={refreshAllState} />
      </div>

      {/* 4. Daily Missions Section */}
      <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎯</span>
            <h2 className="text-base font-bold text-white">Daily Missions</h2>
          </div>
          <span className="text-xs text-emerald-400 font-medium">Refreshed Daily at IST</span>
        </div>

        <div className="space-y-2">
          {missions.map((m) => {
            const isCompleted = m.currentCount >= m.targetCount;
            const isClaiming = claimedMissionId === m.id;

            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  m.claimed
                    ? 'bg-slate-950/40 border-slate-800/80 opacity-60'
                    : isCompleted
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-slate-800/60 border-slate-700/50'
                }`}
              >
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{m.title}</span>
                    {m.claimed && <span className="text-xs text-emerald-400">✓ Claimed</span>}
                  </h3>
                  <p className="text-xs text-slate-400">{m.description}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${(m.currentCount / m.targetCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-300">
                      {m.currentCount}/{m.targetCount}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-amber-400 mb-1">
                    +{m.rewardCoins} 🪙 | +{m.rewardXP} XP
                  </div>

                  {!m.claimed && isCompleted && (
                    <button
                      onClick={() => handleClaimMission(m.id)}
                      disabled={isClaiming}
                      className="px-3 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1"
                    >
                      {isClaiming ? <span className="animate-spin">✓</span> : <span>Claim Reward</span>}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <CoinStoreModal isOpen={isStoreOpen} onClose={() => setIsStoreOpen(false)} onCoinsUpdated={refreshAllState} />
      <WalletHistoryModal isOpen={isWalletOpen} onClose={() => setIsWalletOpen(false)} coins={progress.coins} />
    </div>
  );
};
