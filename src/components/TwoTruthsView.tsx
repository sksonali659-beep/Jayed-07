import React, { useEffect, useState } from 'react';
import { Character, TwoTruthsCard } from '../types';
import { playCoinSound, playErrorSound, playSuccessSound } from '../soundEngine';
import { addXPAndCoins } from '../storage';
import { shareOrDownloadCard } from '../shareCanvas';
import { secureApiFetch } from '../aiClient';

interface TwoTruthsViewProps {
  character: Character;
  language: string;
  onBack: () => void;
  onCoinsUpdated: () => void;
}

export const TwoTruthsView: React.FC<TwoTruthsViewProps> = ({ character, language, onBack, onCoinsUpdated }) => {
  const [gameData, setGameData] = useState<TwoTruthsCard | null>(null);
  const [selectedStatementIndex, setSelectedStatementIndex] = useState<number | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchTwoTruths();
  }, [character.id, language]);

  const fetchTwoTruths = async () => {
    setIsLoading(true);
    setSelectedStatementIndex(null);
    setIsCompleted(false);

    try {
      const res = await secureApiFetch('/api/games/two-truths-lie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ character, language }),
      });
      const data = await res.json();
      setGameData(data);
    } catch {
      // Handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectStatement = (index: number) => {
    if (selectedStatementIndex !== null || !gameData) return;
    setSelectedStatementIndex(index);
    setIsCompleted(true);

    const isLie = index === gameData.lieIndex;

    if (isLie) {
      playCoinSound();
      setTimeout(() => playSuccessSound(), 300);
      addXPAndCoins(40, 30, 'two_truths', `Spot the Lie Victory vs ${character.name}`);
    } else {
      playErrorSound();
      addXPAndCoins(10, 5, 'two_truths', `Spot the Lie Match vs ${character.name}`);
    }
    onCoinsUpdated();
  };

  const handleShareResult = async () => {
    if (!gameData) return;
    const isCorrect = selectedStatementIndex === gameData.lieIndex;
    await shareOrDownloadCard({
      title: isCorrect ? `🕵️ Master Detective!` : `🕵️ 2 Truths 1 Lie`,
      subtitle: `Spotted the lie in ${character.name}'s backstory!`,
      scoreText: isCorrect ? `Found the Lie!` : `Fun Backstory Quiz`,
      badgeIcon: '🕵️',
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-xl mx-auto w-full animate-fadeIn">
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="p-2 text-slate-300 hover:text-white rounded-xl bg-slate-800/80 border border-slate-700 flex items-center gap-1 text-xs"
        >
          ← Back to Games
        </button>
        <div className="text-center">
          <h2 className="text-base font-bold text-white flex items-center gap-1">
            <span>🕵️</span> Two Truths & A Lie
          </h2>
          <span className="text-[11px] text-amber-400">vs {character.name}</span>
        </div>
        <div className="w-16"></div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
          Parde ke peeche fusfusahat chal rahi hai... do sach aur ek jhooth tayyar ho rahe hain!
        </div>
      ) : (
        gameData && (
          <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="text-center space-y-1">
              <span className="text-4xl">{character.avatarEmoji || '🕵️'}</span>
              <h3 className="text-base font-bold text-white">Spot the Lie!</h3>
              <p className="text-xs text-slate-400">
                {character.name} tells 2 true statements about their backstory and 1 lie. Can you spot the lie?
              </p>
            </div>

            {/* Statements List */}
            <div className="space-y-2.5">
              {[gameData.statement1, gameData.statement2, gameData.statement3].map((stmt, idx) => {
                const isSelected = selectedStatementIndex === idx;
                const isLie = idx === gameData.lieIndex;
                const showFeedback = selectedStatementIndex !== null;

                let cardStyle = 'bg-slate-800/80 border-slate-700/80 text-slate-200 hover:bg-slate-800';

                if (showFeedback) {
                  if (isLie) {
                    cardStyle = 'bg-amber-950/80 border-amber-500 text-amber-200 font-bold';
                  } else if (isSelected && !isLie) {
                    cardStyle = 'bg-rose-950/80 border-rose-500 text-rose-200';
                  } else {
                    cardStyle = 'bg-slate-950/50 border-slate-800 opacity-50';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectStatement(idx)}
                    disabled={selectedStatementIndex !== null}
                    className={`w-full p-4 text-left rounded-2xl border text-xs transition-all flex items-center justify-between gap-2 ${cardStyle}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-bold text-slate-400 shrink-0">#{idx + 1}</span>
                      <span>{stmt}</span>
                    </div>

                    {showFeedback && isLie && <span className="text-amber-400 shrink-0 font-bold">🤥 THE LIE!</span>}
                    {showFeedback && isSelected && !isLie && <span className="text-rose-400 shrink-0">✓ Truth</span>}
                  </button>
                );
              })}
            </div>

            {/* Explanation & Share */}
            {isCompleted && (
              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                  <div className="font-bold text-amber-400 mb-1">
                    {selectedStatementIndex === gameData.lieIndex
                      ? '🎉 Excellent Detection!'
                      : '😅 Oops! You picked a Truth!'}
                  </div>
                  <div>{gameData.explanation}</div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleShareResult}
                    className="flex-1 py-3 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1"
                  >
                    <span>Share Card</span>
                    <span>📲</span>
                  </button>

                  <button
                    onClick={fetchTwoTruths}
                    className="flex-1 py-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-2xl shadow-md transition-all active:scale-95"
                  >
                    Play Next Round 🕵️
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
