import React from 'react';
import { Wallet, X } from 'lucide-react';
import { formatTime12Hour, getStoredWalletTxs } from '../storage';
import { KahaniCoinIcon } from './DesignIcons';

interface WalletHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  coins: number;
}

export const WalletHistoryModal: React.FC<WalletHistoryModalProps> = ({ isOpen, onClose, coins }) => {
  if (!isOpen) return null;

  const txs = getStoredWalletTxs();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg p-6 overflow-hidden kahani-card rounded-[20px] text-white max-h-[85vh] flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 mb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="type-lg font-bold font-brand-serif tracking-tight text-white">Wallet & History</h2>
              <p className="type-xs text-zinc-400">Transaction log in IST (Asia/Kolkata)</p>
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

        {/* Current Balance Card */}
        <div className="p-4 mb-4 rounded-[12px] bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
          <div>
            <span className="type-xs font-semibold text-amber-300 uppercase tracking-wider">Current Balance</span>
            <div className="type-xl font-extrabold text-amber-400 flex items-center gap-2 mt-0.5">
              <KahaniCoinIcon className="w-6 h-6" />
              <span className="font-mono tabular-nums">{coins}</span>
              <span className="type-xs font-normal text-zinc-300">Coins</span>
            </div>
          </div>
          <div className="px-3 py-1 type-xs font-bold text-amber-300 bg-amber-950/80 rounded-[12px] border border-amber-500/40">
            100% Free
          </div>
        </div>

        {/* History List */}
        <h3 className="type-sm font-semibold text-zinc-300 mb-2">Recent Coin Activity</h3>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {txs.length === 0 ? (
            <div className="p-6 text-center text-zinc-400 type-xs">No transactions recorded yet.</div>
          ) : (
            txs.map((tx) => (
              <div
                key={tx.id}
                className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 flex items-center justify-between"
              >
                <div>
                  <div className="type-sm font-medium text-zinc-200">{tx.description}</div>
                  <div className="type-xs text-zinc-400">{formatTime12Hour(tx.timestamp)} IST</div>
                </div>

                <div
                  className={`type-sm font-bold font-mono tabular-nums flex items-center gap-1 ${
                    tx.amount >= 0 ? 'text-amber-400' : 'text-[#E5173F]'
                  }`}
                >
                  <span>{tx.amount >= 0 ? `+${tx.amount}` : tx.amount}</span>
                  <KahaniCoinIcon className="w-3.5 h-3.5" />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 text-center type-xs text-zinc-400">
          Developed by Jayed · Kahani AI
        </div>
      </div>
    </div>
  );
};
