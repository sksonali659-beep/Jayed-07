import React, { useState } from 'react';
import { Character, WordChainWord } from '../types';
import { playCoinSound, playSuccessSound } from '../soundEngine';
import { addXPAndCoins } from '../storage';
import { secureApiFetch } from '../aiClient';

interface WordChainViewProps {
  character: Character;
  language: string;
  onBack: () => void;
  onCoinsUpdated: () => void;
}

export const WordChainView: React.FC<WordChainViewProps> = ({ character, language, onBack, onCoinsUpdated }) => {
  const [turnCount, setTurnCount] = useState(0);
  const [history, setHistory] = useState<{ sender: 'user' | 'ai'; word: string; meaning: string }[]>([
    {
      sender: 'ai',
      word: language === 'Bengali' ? 'আড্ডা (Adda)' : 'अंंताक्षरी (Antakshari)',
      meaning: 'Starting word for the chain',
    },
  ]);
  const [currentLetter, setCurrentLetter] = useState(language === 'Bengali' ? 'A' : 'I');
  const [userWord, setUserWord] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const handleUserPlay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userWord.trim() || isLoading || gameOver) return;

    const wordText = userWord.trim();
    const newHistory = [...history, { sender: 'user' as const, word: wordText, meaning: 'Player word' }];
    setHistory(newHistory);
    setUserWord('');
    setIsLoading(true);

    const nextLetter = wordText.slice(-1).toUpperCase() || 'A';
    setCurrentLetter(nextLetter);

    try {
      const res = await secureApiFetch('/api/games/word-chain-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousWord: wordText,
          lastLetter: nextLetter,
          language,
          history: newHistory.map((h) => h.word),
        }),
      });
      const data: WordChainWord = await res.json();

      setHistory((prev) => [
        ...prev,
        {
          sender: 'ai',
          word: data.word || `${character.name} played a word`,
          meaning: data.meaning || 'AI Antakshari word',
        },
      ]);

      const newTurns = turnCount + 1;
      setTurnCount(newTurns);
      setCurrentLetter(data.lastLetter?.toUpperCase() || 'A');
      playCoinSound();

      // Milestone rewards every 3 turns
      if (newTurns % 3 === 0) {
        addXPAndCoins(30, 20, 'word_chain', `Word Chain Streak (${newTurns} Turns)`);
        playSuccessSound();
        onCoinsUpdated();
      }
    } catch {
      // Handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndGame = () => {
    setGameOver(true);
    if (turnCount > 0) {
      addXPAndCoins(20 * turnCount, 15 * turnCount, 'word_chain', `Word Chain Match (${turnCount} Turns)`);
      onCoinsUpdated();
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-xl mx-auto w-full animate-fadeIn">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="p-2 text-slate-300 hover:text-white rounded-xl bg-slate-800/80 border border-slate-700 flex items-center gap-1 text-xs"
        >
          ← Back to Games
        </button>
        <div className="text-center">
          <h2 className="text-base font-bold text-white flex items-center gap-1">
            <span>🔤</span> Word Chain Antakshari
          </h2>
          <span className="text-[11px] text-amber-400">vs {character.name}</span>
        </div>
        <div className="w-16 text-right font-mono font-bold text-amber-400 text-xs">{turnCount} Turns</div>
      </div>

      {/* Main Chain Card */}
      <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        {/* Letter Indicator */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-600/20 via-purple-600/20 to-pink-600/20 border border-purple-500/30 text-center space-y-1">
          <span className="text-xs text-purple-300 uppercase tracking-wider">Target Letter</span>
          <div className="text-4xl font-extrabold text-white font-mono">{currentLetter}</div>
          <p className="text-xs text-slate-400">Play a word starting or ending with letter '{currentLetter}'</p>
        </div>

        {/* Conversation / Chain History */}
        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
          {history.map((item, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-2xl border text-xs transition-all ${
                item.sender === 'user'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200 ml-6 text-right'
                  : 'bg-slate-800/80 border-slate-700 text-slate-200 mr-6'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5 justify-between mb-0.5">
                <span className="text-amber-400">{item.sender === 'user' ? 'You' : character.name}</span>
                <span className="text-[10px] text-slate-400">Turn #{idx + 1}</span>
              </div>
              <div className="text-sm font-semibold">{item.word}</div>
              <div className="text-[11px] text-slate-400">{item.meaning}</div>
            </div>
          ))}

          {isLoading && (
            <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700 text-xs text-slate-400 animate-pulse">
              {character.name} is thinking of the next word...
            </div>
          )}
        </div>

        {/* Input Form */}
        {!gameOver ? (
          <form onSubmit={handleUserPlay} className="space-y-3 pt-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={userWord}
                onChange={(e) => setUserWord(e.target.value)}
                placeholder={`Type a ${language} word starting with '${currentLetter}'...`}
                className="flex-1 px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-sm"
              />
              <button
                type="submit"
                disabled={!userWord.trim() || isLoading}
                className="px-5 py-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-2xl shadow-md transition-all active:scale-95"
              >
                Send 🔤
              </button>
            </div>

            <button
              type="button"
              onClick={handleEndGame}
              className="w-full py-2 text-xs text-slate-400 hover:text-rose-400 underline"
            >
              Finish Word Chain Match
            </button>
          </form>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-950 text-center space-y-3">
            <span className="text-3xl">🎉</span>
            <h3 className="text-base font-bold text-white">Word Chain Completed!</h3>
            <p className="text-xs text-slate-400">Total Turns Reached: {turnCount}</p>
            <button
              onClick={() => {
                setGameOver(false);
                setTurnCount(0);
                setHistory([
                  {
                    sender: 'ai',
                    word: language === 'Bengali' ? 'আড্ডা (Adda)' : 'अंंताक्षरी (Antakshari)',
                    meaning: 'Starting word for the chain',
                  },
                ]);
              }}
              className="w-full py-2.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
