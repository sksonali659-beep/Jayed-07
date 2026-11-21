import React from 'react';
import { Character } from '../types';
import { Heart, MessageCircle, Info } from 'lucide-react';
import { CharacterPortrait } from './CharacterPortrait';
import { StoryPoster } from './StoryPoster';
import { getCleanShortTitle } from './DesignIcons';

interface CharacterCardProps {
  character: Character;
  onSelect: (character: Character) => void;
  onViewProfile?: (character: Character, e: React.MouseEvent) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (characterId: string, e: React.MouseEvent) => void;
  compact?: boolean;
  customApiKey?: string;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  onSelect,
  onViewProfile,
  isFavorite = false,
  onToggleFavorite,
  compact = false,
  customApiKey,
}) => {
  const shortTitle = getCleanShortTitle(character);

  return (
    <div
      onClick={() => onSelect(character)}
      className={`kahani-card group relative flex flex-col justify-between transition-transform duration-150 hover:scale-[1.01] active:scale-[0.99] cursor-pointer select-none overflow-hidden p-3 ${
        compact ? 'w-52 flex-shrink-0' : 'w-full'
      }`}
    >
      {/* Top Cover Image */}
      {!compact && (
        <div className="w-full relative rounded-[12px] overflow-hidden">
          <StoryPoster
            character={character}
            customApiKey={customApiKey}
            showTitleOverlay={false}
          />
          <div className="absolute top-2 right-2 flex items-center gap-1 z-20">
            {onViewProfile && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onViewProfile(character, e);
                }}
                className="p-2 rounded-[12px] bg-black/60 backdrop-blur-md text-zinc-200 hover:text-white transition border border-white/15"
                title="View Profile"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}

            {onToggleFavorite && (
              <button
                onClick={(e) => onToggleFavorite(character.id, e)}
                className="p-2 rounded-[12px] bg-black/60 backdrop-blur-md text-zinc-200 hover:text-[#E5173F] transition border border-white/15"
                title="Favorite"
              >
                <Heart
                  className={`w-3.5 h-3.5 transition ${
                    isFavorite ? 'fill-[#E5173F] text-[#E5173F]' : ''
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Body */}
      <div className="pt-3 z-10 flex flex-col justify-between flex-1 space-y-2">
        {compact && (
          <div className="flex items-start justify-between gap-2">
            <CharacterPortrait
              character={character}
              size="md"
              customApiKey={customApiKey}
            />
            {onToggleFavorite && (
              <button
                onClick={(e) => onToggleFavorite(character.id, e)}
                className="p-2 rounded-[12px] bg-black/40 border border-white/10 text-zinc-400 hover:text-[#E5173F] transition"
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isFavorite ? 'fill-[#E5173F] text-[#E5173F]' : ''}`}
                />
              </button>
            )}
          </div>
        )}

        {/* Short Title (max 2 lines, no role brackets) */}
        <h3 className="font-brand-serif font-bold type-base text-white line-clamp-2">
          {shortTitle}
        </h3>

        {/* Genre & Language Tiny Chips + Action */}
        <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="px-2 py-0.5 rounded-[12px] type-xs font-semibold bg-white/[0.06] border border-white/[0.08] text-zinc-200">
              {character.genre}
            </span>
            <span className="px-2 py-0.5 rounded-[12px] type-xs font-medium bg-white/[0.04] border border-white/[0.08] text-zinc-400">
              {character.language}
            </span>
          </div>

          <button
            className="glow-crimson-btn flex items-center gap-1 px-3 py-1 rounded-[12px] type-xs font-semibold text-white active:scale-95"
          >
            <MessageCircle className="w-3 h-3" />
            <span>Chat</span>
          </button>
        </div>
      </div>
    </div>
  );
};
