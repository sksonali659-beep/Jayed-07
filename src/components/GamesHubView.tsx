import React, { useState } from 'react';
import { Character, UserProgress } from '../types';
import { getStoredProgress } from '../storage';
import { QuizDuelView } from './QuizDuelView';
import { RiddleView } from './RiddleView';
import { WordChainView } from './WordChainView';
import { TwoTruthsView } from './TwoTruthsView';
import { BadgesModal } from './BadgesModal';

interface GamesHubViewProps {
  characters: Character[];
  language: string;
  onRefreshProfile: () => void;
}

export const GamesHubView: React.FC<GamesHubViewProps> = ({ characters, language, onRefreshProfile }) => {
  const [activeGame, setActiveGame] = useState<'hub' | 'quiz' | 'riddle' | 'wordchain' | 'twotruths'>('hub');
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(characters[0] || {
    id: 'debu-sen',
    name: 'Debu Sen',
    tagline: 'College Street Boipara Adda',
    personality: 'Friendly',
    backstory: 'Kolkata resident',
    greeting: 'Nomoshkar',
    tags: ['Adda'],
    genre: 'Friendship',
    language: 'Bengali',
    accentColor: '#8B5CF6',
    avatarEmoji: '☕',
  });

  const [isBadgesOpen, setIsBadgesOpen] = useState(false);
  const [progress, setProgress] = useState<UserProgress>(getStoredProgress());

  const refreshAll = () => {
    setProgress(getStoredProgress());
    onRefreshProfile();
  };

  if (activeGame === 'quiz') {
    return (
      <QuizDuelView
        character={selectedCharacter}
        language={language}
        onBack={() => setActiveGame('hub')}
        onCoinsUpdated={refreshAll}
      />
    );
  }

  if (activeGame === 'riddle') {
    return (
      <RiddleView
        language={language}
        onBack={() => setActiveGame('hub')}
        onCoinsUpdated={refreshAll}
      />
    );
  }

  if (activeGame === 'wordchain') {
    return (
      <WordChainView
        character={selectedCharacter}
        language={language}
        onBack={() => setActiveGame('hub')}
        onCoinsUpdated={refreshAll}
      />
    );
  }

  if (activeGame === 'twotruths') {
    return (
      <TwoTruthsView
        character={selectedCharacter}
        language={language}
        onBack={() => setActiveGame('hub')}
        onCoinsUpdated={refreshAll}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5 pb-24 max-w-2xl mx-auto w-full animate-fadeIn">
      {/* Top Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-purple-600/20 via-indigo-600/10 to-violet-600/20 border border-purple-500/30 shadow-xl flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
            <span>🎮</span> AI Mini-Games Arena
          </h1>
          <p className="text-xs text-purple-200 mt-0.5">
            Play games in {language} with your favorite characters!
          </p>
        </div>

        <button
          onClick={() => setIsBadgesOpen(true)}
          className="px-3.5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-2xl shadow-md transition-all active:scale-95 flex items-center gap-1.5 shrink-0"
        >
          <span>🎖️ Badges</span>
          <span className="bg-purple-900 px-1.5 py-0.5 rounded-full text-[10px] font-mono">
            {progress.unlockedBadgeIds?.length || 0}/12
          </span>
        </button>
      </div>

      {/* Rival Character Selector Bar */}
      <div className="p-4 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-2">
        <label className="text-xs font-semibold text-slate-300 block">
          Select Rival AI Companion:
        </label>
        <select
          value={selectedCharacter.id}
          onChange={(e) => {
            const found = characters.find((c) => c.id === e.target.value);
            if (found) setSelectedCharacter(found);
          }}
          className="w-full px-4 py-2.5 rounded-2xl bg-slate-800 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-purple-400"
        >
          {characters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.avatarEmoji || '✨'} {c.name} ({c.genre})
            </option>
          ))}
        </select>
      </div>

      {/* 4 Mini-Game Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Game 1: Quiz Duel */}
        <div
          onClick={() => setActiveGame('quiz')}
          className="p-5 rounded-3xl bg-gradient-to-b from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer shadow-lg group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-3xl p-2 rounded-2xl bg-amber-500/20 border border-amber-400/30">⚔️</span>
            <span className="text-[10px] font-bold text-amber-300 px-2 py-0.5 rounded-full bg-amber-950 border border-amber-500/30">
              Win +50 Coins
            </span>
          </div>
          <h2 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
            Quiz Duel 1v1
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Fast-paced 5 question battle in 15 seconds against {selectedCharacter.name}.
          </p>
        </div>

        {/* Game 2: Riddle Time */}
        <div
          onClick={() => setActiveGame('riddle')}
          className="p-5 rounded-3xl bg-gradient-to-b from-purple-500/10 via-slate-900 to-slate-900 border border-purple-500/30 hover:border-purple-400/60 transition-all cursor-pointer shadow-lg group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-3xl p-2 rounded-2xl bg-purple-500/20 border border-purple-400/30">🧩</span>
            <span className="text-[10px] font-bold text-purple-300 px-2 py-0.5 rounded-full bg-purple-950 border border-purple-500/30">
              Win +30 Coins
            </span>
          </div>
          <h2 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
            {language === 'Bengali' ? 'ধাঁধা সময় (Dhadha)' : 'पहेली टाइम (Paheli)'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Solve authentic traditional riddles with progressive hints.
          </p>
        </div>

        {/* Game 3: Word Chain Antakshari */}
        <div
          onClick={() => setActiveGame('wordchain')}
          className="p-5 rounded-3xl bg-gradient-to-b from-emerald-500/10 via-slate-900 to-slate-900 border border-emerald-500/30 hover:border-emerald-400/60 transition-all cursor-pointer shadow-lg group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-3xl p-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/30">🔤</span>
            <span className="text-[10px] font-bold text-emerald-300 px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/30">
              Antakshari Style
            </span>
          </div>
          <h2 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
            Word Chain
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Take turns building words in {language} starting with matching letters.
          </p>
        </div>

        {/* Game 4: Two Truths and a Lie */}
        <div
          onClick={() => setActiveGame('twotruths')}
          className="p-5 rounded-3xl bg-gradient-to-b from-pink-500/10 via-slate-900 to-slate-900 border border-pink-500/30 hover:border-pink-400/60 transition-all cursor-pointer shadow-lg group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-3xl p-2 rounded-2xl bg-pink-500/20 border border-pink-400/30">🕵️</span>
            <span className="text-[10px] font-bold text-pink-300 px-2 py-0.5 rounded-full bg-pink-950 border border-pink-500/30">
              Spot the Lie
            </span>
          </div>
          <h2 className="text-base font-bold text-white group-hover:text-pink-300 transition-colors">
            Two Truths & A Lie
          </h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Test how well you know {selectedCharacter.name}'s backstory and spot the fake clue!
          </p>
        </div>
      </div>

      {/* Local Leaderboard Card */}
      <div className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏆</span>
            <h2 className="text-base font-bold text-white">Personal Leaderboard</h2>
          </div>
          <span className="text-xs font-mono text-purple-400">Level {progress.level}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <div className="text-xs text-slate-400">Max Streak</div>
            <div className="text-lg font-bold font-mono text-amber-400">{progress.stats?.maxStreak || 1} Days</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <div className="text-xs text-slate-400">Quizzes Won</div>
            <div className="text-lg font-bold font-mono text-emerald-400">{progress.stats?.quizzesWon || 0}</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <div className="text-xs text-slate-400">Riddles Solved</div>
            <div className="text-lg font-bold font-mono text-purple-400">{progress.stats?.riddlesSolved || 0}</div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50">
            <div className="text-xs text-slate-400">Total Coins</div>
            <div className="text-lg font-bold font-mono text-yellow-400">{progress.stats?.totalCoinsEarned || progress.coins}</div>
          </div>
        </div>
      </div>

      {/* Badges Modal */}
      <BadgesModal
        isOpen={isBadgesOpen}
        onClose={() => setIsBadgesOpen(false)}
        progress={progress}
      />
    </div>
  );
};
