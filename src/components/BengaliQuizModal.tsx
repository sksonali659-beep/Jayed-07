import React, { useState } from 'react';
import { INDIA_QUIZ_QUESTIONS, WORD_CHAIN_STARTERS } from '../data/indiaQuizData';
import { QuizQuestion, UserProfile } from '../types';
import {
  X,
  Sparkles,
  HelpCircle,
  CheckCircle,
  XCircle,
  Coins,
  ArrowRight,
  RotateCcw,
  Trophy,
  Repeat,
  Send,
} from 'lucide-react';
import { triggerConfetti } from '../utils/confetti';

interface BengaliQuizModalProps {
  profile: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onClose: () => void;
}

export const BengaliQuizModal: React.FC<BengaliQuizModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'quiz' | 'wordchain'>('quiz');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [score, setScore] = useState(0);

  // Word chain game states
  const langStarters = WORD_CHAIN_STARTERS[profile.preferredLanguage] || WORD_CHAIN_STARTERS.Bengali;
  const [starterObj] = useState(() => langStarters[Math.floor(Math.random() * langStarters.length)]);
  const [chainWords, setChainWords] = useState<string[]>(() => [starterObj.word]);
  const [wordInput, setWordInput] = useState('');
  const [chainError, setChainError] = useState<string | null>(null);

  const CATEGORIES = [
    'All',
    'Dhadha (Bengali Riddles)',
    'Paheli (Hindi Riddles)',
    'Bollywood & Cinema',
    'Cricket & Football',
    'Literature & History',
    'Geography & Festivals',
    'Food & Culture',
  ];

  const filteredQuestions = React.useMemo(() => {
    if (selectedCategory === 'All') return INDIA_QUIZ_QUESTIONS;
    return INDIA_QUIZ_QUESTIONS.filter((q) => q.category === selectedCategory);
  }, [selectedCategory]);

  const currentQ: QuizQuestion | undefined = filteredQuestions[currentIndex % filteredQuestions.length];

  const handleSelectOption = (idx: number) => {
    if (hasAnswered || !currentQ) return;
    setSelectedOption(idx);
    setHasAnswered(true);

    if (idx === currentQ.answerIndex) {
      setScore((prev) => prev + 1);
      onUpdateProfile({ coins: profile.coins + 10 });
      triggerConfetti();
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    setHasAnswered(false);
    setCurrentIndex((prev) => (prev + 1) % filteredQuestions.length);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setHasAnswered(false);
    setScore(0);
  };

  // Word chain submission
  const handleWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = wordInput.trim();
    if (!clean) return;

    const lastWord = chainWords[chainWords.length - 1];
    const lastChar = lastWord.slice(-1).toLowerCase();
    const firstChar = clean.charAt(0).toLowerCase();

    if (chainWords.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      setChainError('Word already used in this chain!');
      return;
    }

    if (firstChar !== lastChar && profile.preferredLanguage === 'English') {
      setChainError(`Must start with letter "${lastChar.toUpperCase()}"!`);
      return;
    }

    setChainError(null);
    const newChain = [...chainWords, clean];
    setChainWords(newChain);
    setWordInput('');
    onUpdateProfile({ coins: profile.coins + 5 });

    // AI bot reply word
    setTimeout(() => {
      const nextLastChar = clean.slice(-1);
      const botWord = `${nextLastChar.toUpperCase()}${clean.slice(0, 3)}...`;
      setChainWords((prev) => [...prev, botWord]);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none font-['Noto_Sans_Bengali']">
      <div className="w-full max-w-lg rounded-3xl bg-[#141424] border border-zinc-800 p-6 shadow-2xl relative text-white max-h-[92vh] flex flex-col overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 pr-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base font-['Outfit'] text-white">
                India & Bengal Quiz & Games
              </h3>
              <p className="text-xs text-zinc-400">
                Play Dhadha, Paheli, Trivia & Word Chain for +10 Coins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-xs">
            <Coins className="w-3.5 h-3.5" />
            <span>{profile.coins}</span>
          </div>
        </div>

        {/* Game Mode Tabs: Quiz & Riddles vs Word Chain */}
        <div className="flex items-center gap-2 pt-3">
          <button
            onClick={() => setActiveTab('quiz')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'quiz'
                ? 'bg-gradient-to-r from-purple-600 to-teal-500 text-white shadow-md'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Trivia & Riddles</span>
          </button>

          <button
            onClick={() => setActiveTab('wordchain')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'wordchain'
                ? 'bg-gradient-to-r from-purple-600 to-teal-500 text-white shadow-md'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>Word Chain ({profile.preferredLanguage})</span>
          </button>
        </div>

        {/* TAB 1: TRIVIA & RIDDLES */}
        {activeTab === 'quiz' && (
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pt-3">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentIndex(0);
                      setSelectedOption(null);
                      setHasAnswered(false);
                    }}
                    className={`flex-shrink-0 px-3 py-1 rounded-xl text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-teal-500 text-black font-bold'
                        : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {currentQ && (
              <div className="space-y-4">
                {/* Question Card */}
                <div className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-800/40 text-purple-300 font-semibold">
                      {currentQ.category}
                    </span>
                    <span>
                      Question {(currentIndex % filteredQuestions.length) + 1} of{' '}
                      {filteredQuestions.length}
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-bold text-zinc-100 leading-relaxed pt-1">
                    {currentQ.question}
                  </h4>
                </div>

                {/* Options List */}
                <div className="space-y-2">
                  {currentQ.options.map((opt, idx) => {
                    const isOptionSelected = selectedOption === idx;
                    const isCorrectAnswer = idx === currentQ.answerIndex;

                    let btnStyle = 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700 text-zinc-200';
                    if (hasAnswered) {
                      if (isCorrectAnswer) {
                        btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200 font-bold';
                      } else if (isOptionSelected) {
                        btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-200';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectOption(idx)}
                        disabled={hasAnswered}
                        className={`w-full p-3.5 rounded-2xl border text-xs sm:text-sm text-left transition flex items-center justify-between gap-3 active:scale-[0.99] ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {hasAnswered && (
                          <span>
                            {isCorrectAnswer ? (
                              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            ) : isOptionSelected ? (
                              <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                            ) : null}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Answer Explanation */}
                {hasAnswered && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs space-y-1 animate-fadeIn ${
                      selectedOption === currentQ.answerIndex
                        ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {selectedOption === currentQ.answerIndex ? (
                        <>
                          <Trophy className="w-3.5 h-3.5 text-amber-400" />
                          <span>Correct! +10 Coins earned!</span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="w-3.5 h-3.5 text-rose-400" />
                          <span>Explanation</span>
                        </>
                      )}
                    </div>
                    <p className="text-zinc-300 text-[11px] leading-relaxed">{currentQ.explanation}</p>
                  </div>
                )}

                {/* Footer Navigation */}
                <div className="pt-2 flex items-center justify-between">
                  <button
                    onClick={handleRestart}
                    className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-white transition flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart Quiz</span>
                  </button>

                  {hasAnswered && (
                    <button
                      onClick={handleNext}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-teal-500 text-xs font-bold text-white shadow-md active:scale-95 transition flex items-center gap-1.5"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WORD CHAIN GAME */}
        {activeTab === 'wordchain' && (
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pt-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800/80 text-xs text-zinc-300 leading-relaxed">
                <span className="font-bold text-teal-300">Rules:</span> Add a word starting with the
                last letter of the previous word in <strong className="text-white">{profile.preferredLanguage}</strong>! Each valid word earns +5 coins.
              </div>

              {/* Chain Words Bubbles */}
              <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 min-h-[160px] flex flex-wrap gap-2 items-start content-start">
                {chainWords.map((w, idx) => (
                  <span
                    key={idx}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm ${
                      idx % 2 === 0
                        ? 'bg-purple-950/80 border border-purple-800/60 text-purple-200'
                        : 'bg-teal-950/80 border border-teal-800/60 text-teal-200'
                    }`}
                  >
                    {w}
                  </span>
                ))}
              </div>

              {chainError && (
                <div className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/40 py-1.5 px-3 rounded-xl">
                  {chainError}
                </div>
              )}
            </div>

            {/* Form Input */}
            <form onSubmit={handleWordSubmit} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={wordInput}
                onChange={(e) => setWordInput(e.target.value)}
                placeholder={`Type next word in ${profile.preferredLanguage}...`}
                className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-teal-500 text-white font-bold text-xs shadow-md active:scale-95 transition flex items-center gap-1.5"
              >
                <span>Add</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
