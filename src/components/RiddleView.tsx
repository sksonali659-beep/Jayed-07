import React, { useEffect, useState } from 'react';
import { RiddleItem } from '../types';
import { playCoinSound, playErrorSound, playSuccessSound } from '../soundEngine';
import { addXPAndCoins, updateMissionProgress } from '../storage';
import { shareOrDownloadCard } from '../shareCanvas';
import { secureApiFetch } from '../aiClient';

interface RiddleViewProps {
  language: string;
  onBack: () => void;
  onCoinsUpdated: () => void;
}

export const RiddleView: React.FC<RiddleViewProps> = ({ language, onBack, onCoinsUpdated }) => {
  const [riddle, setRiddle] = useState<RiddleItem | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetchNewRiddle();
  }, [language]);

  const fetchNewRiddle = async () => {
    setIsLoading(true);
    setIsSolved(false);
    setUserAnswer('');
    setHintsRevealed(0);
    setFeedback(null);

    const cacheKey = `kahani_riddle_cache_${language}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsedList = JSON.parse(cached);
        if (Array.isArray(parsedList) && parsedList.length > 0) {
          const randomIndex = Math.floor(Math.random() * parsedList.length);
          setRiddle(parsedList[randomIndex]);
          setIsLoading(false);
          return;
        }
      }
    } catch (e) {
      // cache miss
    }

    try {
      const res = await secureApiFetch('/api/games/generate-riddle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      });
      const data = await res.json();
      setRiddle(data);
      if (data && data.title) {
        try {
          const existing = JSON.parse(localStorage.getItem(cacheKey) || '[]');
          existing.push(data);
          localStorage.setItem(cacheKey, JSON.stringify(existing.slice(-10))); // keep up to 10
        } catch (e) {}
      }
    } catch {
      // Handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevealNextHint = () => {
    if (!riddle || hintsRevealed >= (riddle.hints?.length || 0)) return;
    setHintsRevealed((prev) => prev + 1);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riddle || !userAnswer.trim()) return;

    const inputClean = userAnswer.trim().toLowerCase();
    const acceptable = (riddle.acceptableAnswers || [riddle.answer]).map((a) => a.toLowerCase());

    const isMatch = acceptable.some((ans) => inputClean.includes(ans) || ans.includes(inputClean));

    if (isMatch) {
      setIsSolved(true);
      setFeedback('🎉 Correct Answer! Subhashita/Brilliant solving!');
      playCoinSound();
      setTimeout(() => playSuccessSound(), 300);

      addXPAndCoins(40, 30, 'riddle_win', `Riddle Master: ${riddle.title}`);
      updateMissionProgress('riddle', 1);
      onCoinsUpdated();
    } else {
      playErrorSound();
      setFeedback('❌ Not quite right. Try another guess or reveal a hint!');
    }
  };

  const handleShareRiddle = async () => {
    if (!riddle) return;
    await shareOrDownloadCard({
      title: `🧩 Riddle Master Victory!`,
      subtitle: `Solved: "${riddle.riddleText.slice(0, 40)}..."`,
      scoreText: `Answer: ${riddle.answer}`,
      badgeIcon: '🧩',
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
            <span>🧩</span> {language === 'Bengali' ? 'ধাঁধা সময় (Dhadha)' : 'पहेली टाइम (Paheli)'}
          </h2>
          <span className="text-[11px] text-amber-400">Win +30 Coins</span>
        </div>
        <div className="w-16"></div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
          Chai ban rahi hai... ek mast paheli soch rahe hain!
        </div>
      ) : (
        riddle && (
          <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
            {/* Title & Style Tag */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-500/30">
                {riddle.style}
              </span>
              <span className="text-xs text-slate-400 font-mono">ID: {riddle.id.slice(0, 8)}</span>
            </div>

            {/* Riddle Verse Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950 border border-purple-500/30 text-center space-y-2">
              <span className="text-3xl">📜</span>
              <p className="text-base font-bold text-amber-200 whitespace-pre-line leading-relaxed font-serif">
                "{riddle.riddleText}"
              </p>
            </div>

            {/* Progressive Hints */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Hints ({hintsRevealed}/{riddle.hints?.length || 0})</span>
                {hintsRevealed < (riddle.hints?.length || 0) && !isSolved && (
                  <button
                    onClick={handleRevealNextHint}
                    className="text-amber-400 hover:underline font-semibold"
                  >
                    💡 Reveal Next Hint
                  </button>
                )}
              </div>

              {hintsRevealed > 0 && (
                <div className="space-y-1.5">
                  {riddle.hints.slice(0, hintsRevealed).map((h, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2 animate-fadeIn"
                    >
                      <span>💡</span>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Feedback alert */}
            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium ${
                  isSolved
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                    : 'bg-rose-950 border-rose-500 text-rose-200'
                }`}
              >
                {feedback}
              </div>
            )}

            {/* Answer Form */}
            {!isSolved ? (
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <input
                  type="text"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-sm"
                />

                <button
                  type="submit"
                  disabled={!userAnswer.trim()}
                  className="w-full py-3 text-sm font-extrabold text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 rounded-2xl shadow-lg active:scale-95 transition-all"
                >
                  Jawab lock karo ✨
                </button>
              </form>
            ) : (
              <div className="space-y-3 pt-2">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                  <span className="font-bold text-amber-400">Explanation: </span>
                  {riddle.explanation}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleShareRiddle}
                    className="flex-1 py-3 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1"
                  >
                    <span>Share Card</span>
                    <span>📲</span>
                  </button>

                  <button
                    onClick={fetchNewRiddle}
                    className="flex-1 py-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-2xl shadow-md transition-all active:scale-95"
                  >
                    Next Riddle 🧩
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
