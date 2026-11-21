import React, { useState } from 'react';
import { playCoinSound, playSuccessSound } from '../soundEngine';
import { addXPAndCoins } from '../storage';

interface CoinStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCoinsUpdated: () => void;
}

export const CoinStoreModal: React.FC<CoinStoreModalProps> = ({ isOpen, onClose, onCoinsUpdated }) => {
  const [sparklingPackId, setSparklingPackId] = useState<string | null>(null);

  if (!isOpen) return null;

  const coinPacks = [
    {
      id: 'pack_100',
      title: 'Daily Sparkle Gift',
      coins: 100,
      icon: '✨',
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/40',
      btnBg: 'bg-emerald-600 hover:bg-emerald-500',
    },
    {
      id: 'pack_250',
      title: 'Bengal Treasure Pouch',
      coins: 250,
      icon: '💰',
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/40',
      btnBg: 'bg-amber-600 hover:bg-amber-500',
    },
    {
      id: 'pack_500',
      title: 'Chest of Fortune',
      coins: 500,
      icon: '👑',
      color: 'from-purple-500/20 to-violet-500/20 border-purple-500/40',
      btnBg: 'bg-purple-600 hover:bg-purple-500',
    },
    {
      id: 'pack_1000',
      title: 'Jackpot Royal Vault',
      coins: 1000,
      icon: '🏛️',
      color: 'from-pink-500/20 to-rose-500/20 border-pink-500/40',
      btnBg: 'bg-pink-600 hover:bg-pink-500',
    },
  ];

  const handleClaimFreePack = (pack: typeof coinPacks[0]) => {
    setSparklingPackId(pack.id);
    playCoinSound();

    setTimeout(() => {
      addXPAndCoins(15, pack.coins, 'store_free', `Free Claim: ${pack.title}`);
      playSuccessSound();
      setSparklingPackId(null);
      onCoinsUpdated();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg p-6 overflow-hidden bg-slate-900 border rounded-3xl border-slate-800 shadow-2xl text-slate-100 max-h-[90vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🪙</span>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">Free Coin Store</h2>
              <p className="text-xs text-emerald-400 font-medium">100% Free · No Payment Ever</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Free Banner Notice */}
        <div className="p-3 mb-4 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
          <span className="text-base">🎉</span>
          <span>Coins in Kahani AI are strictly for fun and games! Tap any pack below to add coins for free.</span>
        </div>

        {/* Coin Packs Grid */}
        <div className="grid grid-cols-1 gap-3 overflow-y-auto pr-1">
          {coinPacks.map((pack) => {
            const isSparkling = sparklingPackId === pack.id;
            return (
              <div
                key={pack.id}
                className={`relative p-4 rounded-2xl bg-gradient-to-r ${pack.color} border transition-all ${
                  isSparkling ? 'scale-105 shadow-lg shadow-emerald-500/20' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl animate-bounce">{pack.icon}</span>
                    <div>
                      <h3 className="text-base font-semibold text-white">{pack.title}</h3>
                      <p className="text-sm font-bold text-amber-400">+{pack.coins} Coins</p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleClaimFreePack(pack)}
                    disabled={isSparkling}
                    className={`px-4 py-2 text-xs font-bold text-white rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1 ${pack.btnBg}`}
                  >
                    {isSparkling ? (
                      <span className="animate-spin">✨ Claiming...</span>
                    ) : (
                      <>
                        <span>Claim Free</span>
                        <span>✨</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="mt-4 pt-3 border-t border-slate-800 text-center text-xs text-slate-400">
          Developed by Jayed · West Bengal, India
        </div>
      </div>
    </div>
  );
};
