import React from 'react';
import {
  Flame,
  MessageSquare,
  BookOpen,
  Moon,
  Brain,
  Puzzle,
  Type,
  Disc,
  Trophy,
  Users,
  Coffee,
  Star,
  Award,
} from 'lucide-react';
import { Character } from '../types';
import { stripBracketedRole } from '../utils/characterNames';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Custom SVG Coin Icon for Kahani AI:
 * A hand-crafted gold coin with an outer rim, inner facet ring, and the "K" mark.
 */
export const KahaniCoinIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    width={size}
    height={size}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" fill="#F59E0B" stroke="#FBBF24" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="7.5" fill="#D97706" stroke="#FDE68A" strokeWidth="1" strokeOpacity="0.75" />
    <path
      d="M9.5 8V16M9.5 12L14.5 8M11.2 10.7L14.8 16"
      stroke="#FFFBEB"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Single unified Flame icon style for streaks across the entire app.
 */
export const StreakFlameIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <Flame className={`shrink-0 text-amber-400 fill-amber-400/25 animate-flame-flicker ${className}`} aria-hidden="true" />
);

/**
 * Maps badge IDs or icon strings to a single unified Lucide line-icon set.
 */
export const BadgeLineIcon: React.FC<{ badgeId: string; className?: string }> = ({
  badgeId,
  className = 'w-5 h-5',
}) => {
  switch (badgeId) {
    case 'first_chat':
      return <MessageSquare className={className} />;
    case 'streak_7':
      return <Flame className={className} />;
    case 'story_creator':
      return <BookOpen className={className} />;
    case 'night_owl':
      return <Moon className={className} />;
    case 'quiz_master':
      return <Brain className={className} />;
    case 'riddle_solver':
      return <Puzzle className={className} />;
    case 'word_smith':
      return <Type className={className} />;
    case 'wheel_spinner':
      return <Disc className={className} />;
    case 'high_roller':
      return <Trophy className={className} />;
    case 'social_butterfly':
      return <Users className={className} />;
    case 'bengal_connoisseur':
      return <Coffee className={className} />;
    case 'level_10_hero':
      return <Star className={className} />;
    default:
      return <Award className={className} />;
  }
};

/**
 * Returns a clean, short story or character title without role brackets, parentheses, or long descriptions.
 */
export function getCleanShortTitle(
  character: Pick<Character, 'name' | 'storyTitle' | 'displayName' | 'fullName'>
): string {
  const raw = (character.storyTitle || character.displayName || character.name || '').trim();
  if (!raw) return 'Story';

  // Strip [Role] and (Role)
  const stripped = stripBracketedRole(raw).cleanName;

  // Strip trailing separators like " • Mentor", " — Detective", " - Role"
  const withoutTrailingRole = stripped
    .split(/\s+(?:•|—|–|-|:|\|)\s+/)[0]
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*\[[^\]]*\]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return withoutTrailingRole || stripped || raw;
}
