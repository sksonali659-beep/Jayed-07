import React, { useEffect, useState } from 'react';
import { Character, QuizDuelQuestion } from '../types';
import { playCoinSound, playErrorSound, playSuccessSound } from '../soundEngine';
import { addXPAndCoins, updateMissionProgress } from '../storage';
import { shareOrDownloadCard } from '../shareCanvas';
import { secureApiFetch } from '../aiClient';

interface QuizDuelViewProps {
  character: Character;
  language: string;
  onBack: () => void;
  onCoinsUpdated: () => void;
}

export const QuizDuelView: React.FC<QuizDuelViewProps> = ({ character, language, onBack, onCoinsUpdated }) => {
  const [topic, setTopic] = useState('Bollywood & Cinema');
  const [gameState, setGameState] = useState<'topic_select' | 'playing' | 'completed'>('topic_select');
  const [questions, setQuestions] = useState<QuizDuelQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userScore, setUserScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isLoading, setIsLoading] = useState(false);

  const topics = [
    'Bollywood & Cinema',
    'Cricket & Football',
    'Literature & History',
    'Geography & Festivals',
    'Food & Culture',
    'Bengali Culture & Heritage',
    'General Knowledge',
  ];

  // Timer loop for 15s countdown per question
  useEffect(() => {
    if (gameState !== 'playing' || selectedOption !== null) return;

    if (timeLeft <= 0) {
      handleTimeExpired();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, timeLeft, selectedOption]);

  const handleStartGame = async () => {
    setIsLoading(true);
    setGameState('playing');
    setUserScore(0);
    setAiScore(0);
    setCurrentIndex(0);
    setSelectedOption(null);
    setTimeLeft(15);

    const cacheKey = `kahani_quiz_cache_${topic}_${language}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed);
          setIsLoading(false);
          return;
        }
      }
    } catch (e) {
      // cache miss
    }

    try {
      const res = await secureApiFetch('/api/games/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, language }),
      });
      const data = await res.json();
      const qList = data.questions || [];
      setQuestions(qList);
      if (qList.length > 0) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify(qList));
        } catch (e) {}
      }
    } catch {
      // Handled silently
    } finally {
      setIsLoading(false);
    }
  };

  const handleTimeExpired = () => {
    setSelectedOption(-1); // Missed
    playErrorSound();

    // AI gets random chance to answer
    if (Math.random() > 0.3) {
      setAiScore((prev) => prev + 1);
    }

    setTimeout(advanceQuestion, 1500);
  };

  const handleSelectOption = (index: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(index);

    const currentQ = questions[currentIndex];
    const isCorrect = index === currentQ.answerIndex;

    if (isCorrect) {
      setUserScore((prev) => prev + 1);
      playCoinSound();
    } else {
      playErrorSound();
    }

    // AI score simulation (80% accuracy for rival)
    if (Math.random() < 0.8) {
      setAiScore((prev) => prev + 1);
    }

    setTimeout(advanceQuestion, 1800);
  };

  const advanceQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimeLeft(15);
    } else {
      finishGame();
    }
  };

  const finishGame = () => {
    setGameState('completed');
    const won = userScore > aiScore;

    if (won) {
      playSuccessSound();
      addXPAndCoins(60, 50, 'quiz_win', `Quiz Victory vs ${character.name}`);
      updateMissionProgress('quiz', 1);
    } else {
      addXPAndCoins(20, 10, 'quiz_win', `Quiz Match vs ${character.name}`);
    }
    onCoinsUpdated();
  };

  const handleShareResult = async () => {
    const isWin = userScore > aiScore;
    await shareOrDownloadCard({
      title: isWin ? `🏆 Quiz Duel Champion!` : `⚔️ Quiz Duel Arena`,
      subtitle: `Scored ${userScore}/${questions.length} vs ${character.name} in ${topic}`,
      scoreText: `${userScore} - ${aiScore} Match Result`,
      badgeIcon: isWin ? '👑' : '🧠',
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-xl mx-auto w-full animate-fadeIn">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <button
          onClick={onBack}
          className="p-2 text-slate-300 hover:text-white rounded-xl bg-slate-800/80 border border-slate-700 flex items-center gap-1 text-xs"
        >
          ← Back to Games
        </button>
        <div className="text-center">
          <h2 className="text-base font-bold text-white flex items-center gap-1">
            <span>⚔️</span> Quiz Duel vs {character.name}
          </h2>
          <span className="text-[11px] text-amber-400">Win +50 Coins</span>
        </div>
        <div className="w-16"></div>
      </div>

      {/* Screen 1: Topic Selector */}
      {gameState === 'topic_select' && (
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="text-center space-y-1">
            <span className="text-4xl">{character.avatarEmoji || '🧠'}</span>
            <h3 className="text-lg font-bold text-white">Choose Quiz Topic</h3>
            <p className="text-xs text-slate-400">
              5 questions · 15 seconds per question · High speed 1v1 battle!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {topics.map((t) => (
              <button
                key={t}
                onClick={() => setTopic(t)}
                className={`p-3 text-left rounded-2xl border text-xs font-semibold transition-all ${
                  topic === t
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-md'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                🎯 {t}
              </button>
            ))}
          </div>

          <button
            onClick={handleStartGame}
            disabled={isLoading}
            className="w-full py-3 text-sm font-extrabold text-slate-950 bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 rounded-2xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? '⚔️ Preparing Arena...' : `Start Duel in ${topic}`}
          </button>
        </div>
      )}

      {/* Screen 2: Playing Match */}
      {gameState === 'playing' && (
        <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          {/* VS Match Scoreboard */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-2xl">👤</span>
              <div>
                <div className="text-xs text-slate-400">You</div>
                <div className="text-lg font-bold font-mono text-emerald-400">{userScore}</div>
              </div>
            </div>

            {/* Timer Circle */}
            <div className="w-12 h-12 rounded-full border-2 border-amber-500 flex items-center justify-center font-mono font-bold text-amber-400 text-sm">
              {timeLeft}s
            </div>

            <div className="flex items-center gap-2 text-right">
              <div>
                <div className="text-xs text-slate-400">{character.name}</div>
                <div className="text-lg font-bold font-mono text-rose-400">{aiScore}</div>
              </div>
              <span className="text-2xl">{character.avatarEmoji || '🤖'}</span>
            </div>
          </div>

          {/* Question Box */}
          {isLoading ? (
            <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
              Chai ban rahi hai... mazedar sawaal tayyar ho rahe hain!
            </div>
          ) : (
            questions[currentIndex] && (
              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Question {currentIndex + 1} of 5</span>
                  <span>{topic}</span>
                </div>

                <h3 className="text-base font-bold text-white leading-snug">
                  {questions[currentIndex].question}
                </h3>

                <div className="space-y-2">
                  {questions[currentIndex].options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === questions[currentIndex].answerIndex;
                    const showFeedback = selectedOption !== null;

                    let btnStyle = 'bg-slate-800/80 border-slate-700/80 text-slate-200 hover:bg-slate-800';

                    if (showFeedback) {
                      if (isCorrect) {
                        btnStyle = 'bg-emerald-950 border-emerald-500 text-emerald-200 font-bold';
                      } else if (isSelected && !isCorrect) {
                        btnStyle = 'bg-rose-950 border-rose-500 text-rose-200 font-bold';
                      } else {
                        btnStyle = 'bg-slate-900 border-slate-800 opacity-50';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectOption(idx)}
                        disabled={selectedOption !== null}
                        className={`w-full p-3.5 text-left rounded-2xl border text-xs transition-all flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {showFeedback && isCorrect && <span>✅</span>}
                        {showFeedback && isSelected && !isCorrect && <span>❌</span>}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 animate-fadeIn">
                    <span className="font-bold text-amber-400">Explanation: </span>
                    {questions[currentIndex].explanation}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Screen 3: Match Result */}
      {gameState === 'completed' && (
        <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl text-center space-y-4 animate-scaleUp">
          <span className="text-5xl">{userScore > aiScore ? '🏆' : '⚔️'}</span>
          <div>
            <h3 className="text-xl font-extrabold text-white">
              {userScore > aiScore ? 'Victory! You Won!' : userScore === aiScore ? 'It is a Tie Match!' : 'Nice Effort!'}
            </h3>
            <p className="text-xs text-slate-400">
              Final Score: You {userScore} - {aiScore} {character.name}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold font-mono">
            {userScore > aiScore ? '+50 Coins & +60 XP Earned!' : '+10 Coins & +20 XP Earned!'}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleShareResult}
              className="flex-1 py-3 text-xs font-bold text-white bg-violet-600 hover:bg-violet-500 rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1"
            >
              <span>Share Scorecard</span>
              <span>📲</span>
            </button>

            <button
              onClick={handleStartGame}
              className="flex-1 py-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-2xl shadow-md transition-all active:scale-95"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
