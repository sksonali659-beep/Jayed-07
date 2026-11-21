import React, { useState, useMemo, useEffect } from 'react';
import {
  Character,
  GenreType,
  AppLanguage,
  UserProfile,
  getStoryAudience,
  getAudienceBadgeLabel,
  matchesAudienceSection,
  sortCharactersByUserGender,
} from '../types';
import { StoryPoster } from './StoryPoster';
import { Search, Plus, Sparkles, X, Heart } from 'lucide-react';
import { getCleanShortTitle } from './DesignIcons';
import { EmptyFavouritesIllustration } from './EmptyStateIllustrations';
import { getUiCopy } from '../utils/microcopy';
import {
  computeStaggerDelayMs,
  setSharedPosterOrigin,
  triggerHaptic,
} from '../utils/microInteractions';

interface ExploreViewProps {
  characters: Character[];
  profile?: UserProfile;
  onSelectCharacter: (char: Character) => void;
  onViewProfile?: (char: Character) => void;
  favorites: string[];
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  initialMood?: any;
  onOpenCreate?: () => void;
}

const GENRE_CHIPS: (GenreType | 'Gen Z Romance' | 'All')[] = [
  'All',
  'Gen Z Romance',
  'Romance',
  'Comedy',
  'Mystery',
  'Friendship',
  'Motivation',
  'Mythology',
  'Study Buddy',
  'Adventure',
  'Sci-Fi',
  'Wisdom',
];

const LANGUAGE_CHIPS: (AppLanguage | 'All')[] = [
  'All',
  'Bengali',
  'Banglish',
  'Hinglish',
  'Hindi',
  'English',
];

export type AudienceFilterChip = 'For Him' | 'For Her' | null;

export function getDefaultAudienceChip(profile?: UserProfile): AudienceFilterChip {
  if (!profile || profile.showAllStories) return null;
  if (profile.gender === 'male') return 'For Him';
  if (profile.gender === 'female') return 'For Her';
  return null;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  characters,
  profile,
  onSelectCharacter,
  favorites,
  onToggleFavorite,
  onOpenCreate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAudience, setSelectedAudience] = useState<AudienceFilterChip>(() =>
    getDefaultAudienceChip(profile)
  );
  const [selectedGenre, setSelectedGenre] = useState<GenreType | 'Gen Z Romance' | 'All'>('All');
  const [selectedLanguage, setSelectedLanguage] = useState<AppLanguage | 'All'>('All');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const uiCopy = useMemo(() => getUiCopy(profile?.preferredLanguage), [profile?.preferredLanguage]);

  const handleSelectWithCardOrigin = (char: Character, e?: React.MouseEvent<HTMLElement>) => {
    triggerHaptic(10);
    if (e?.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      setSharedPosterOrigin({
        characterId: char.id,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        timestamp: Date.now(),
      });
    }
    onSelectCharacter(char);
  };

  useEffect(() => {
    setSelectedAudience(getDefaultAudienceChip(profile));
  }, [profile?.gender, profile?.showAllStories]);

  const filteredCharacters = useMemo(() => {
    const filtered = characters.filter((c) => {
      if (showFavoritesOnly && !favorites.includes(c.id)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName =
          c.name.toLowerCase().includes(q) ||
          Boolean(c.storyTitle?.toLowerCase().includes(q)) ||
          Boolean(c.displayName?.toLowerCase().includes(q)) ||
          Boolean(c.fullName?.toLowerCase().includes(q));
        const matchesCity = Boolean(c.city?.toLowerCase().includes(q));
        const matchesTagline = c.tagline.toLowerCase().includes(q);
        const matchesTags = c.tags.some((t) => t.toLowerCase().includes(q));
        const matchesGenre = c.genre.toLowerCase().includes(q);
        if (!matchesName && !matchesCity && !matchesTagline && !matchesTags && !matchesGenre) {
          return false;
        }
      }

      if (selectedAudience === 'For Him') {
        if (!matchesAudienceSection(c, 'male')) return false;
      } else if (selectedAudience === 'For Her') {
        if (!matchesAudienceSection(c, 'female')) return false;
      }

      if (selectedGenre === 'Gen Z Romance') {
        if (!c.isGenZRomance && !c.tags.includes('Gen Z Romance')) {
          return false;
        }
      } else if (selectedGenre !== 'All' && c.genre !== selectedGenre) {
        return false;
      }

      if (selectedLanguage !== 'All' && c.language !== selectedLanguage) {
        return false;
      }

      return true;
    });

    if (selectedAudience === 'For Him') {
      return sortCharactersByUserGender(filtered, 'male', false);
    }
    if (selectedAudience === 'For Her') {
      return sortCharactersByUserGender(filtered, 'female', false);
    }
    return sortCharactersByUserGender(filtered, profile?.gender, profile?.showAllStories);
  }, [
    characters,
    showFavoritesOnly,
    favorites,
    searchQuery,
    selectedAudience,
    selectedGenre,
    selectedLanguage,
    profile?.gender,
    profile?.showAllStories,
  ]);

  const renderAudienceTag = (char: Character) => {
    const label = getAudienceBadgeLabel(getStoryAudience(char));
    const isAccent = label === 'For Him' || label === 'For Her';
    return (
      <span
        data-testid={`explore-audience-tag-${char.id}`}
        className={`inline-block px-2 py-0.5 rounded-[12px] type-xs font-semibold border ${
          isAccent
            ? 'bg-[#E5173F]/15 text-white border-[#E5173F]/35'
            : 'bg-white/[0.06] text-zinc-300 border-white/[0.08]'
        }`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 pb-28 no-scrollbar select-none text-white bg-[#0B0B0B] max-w-2xl mx-auto w-full screen-transition-enter relative z-10">
      {/* 1. SEARCH BAR */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Kirdaar ya kahani dhoondho..."
          className="w-full pl-11 pr-10 py-3 rounded-[12px] bg-[#1F2126] border border-white/[0.08] text-white placeholder-zinc-500 focus:outline-none focus:border-[#E5173F] type-base transition"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 2. FILTER CHIPS */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            data-testid="filter-chip-favourites"
            aria-pressed={showFavoritesOnly}
            onClick={() => {
              triggerHaptic(10);
              setShowFavoritesOnly((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-[12px] type-xs font-bold whitespace-nowrap transition cursor-pointer border flex items-center gap-1.5 ${
              showFavoritesOnly
                ? 'glow-crimson-btn border-[#E5173F] text-white chip-pop-active'
                : 'bg-[#1F2126] text-zinc-200 hover:text-white border-white/[0.08]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-white' : 'text-[#E5173F]'}`} />
            <span>{uiCopy.favouritesChip}</span>
          </button>

          {(['For Him', 'For Her'] as const).map((audChip) => {
            const isSelected = selectedAudience === audChip;
            return (
              <button
                key={audChip}
                type="button"
                data-testid={`filter-chip-${audChip === 'For Him' ? 'for-him' : 'for-her'}`}
                aria-pressed={isSelected}
                onClick={() => {
                  triggerHaptic(10);
                  setSelectedAudience((prev) => (prev === audChip ? null : audChip));
                }}
                className={`px-3 py-1.5 rounded-[12px] type-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                  isSelected
                    ? 'glow-crimson-btn border-[#E5173F] chip-pop-active'
                    : 'bg-[#1F2126] text-zinc-200 hover:text-white border-white/[0.08]'
                }`}
              >
                {audChip}
              </button>
            );
          })}

          {GENRE_CHIPS.map((genre) => {
            const isSelected =
              !showFavoritesOnly && selectedGenre === genre && (genre !== 'All' || !selectedAudience);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setShowFavoritesOnly(false);
                  setSelectedGenre(genre);
                  if (genre === 'All') {
                    setSelectedAudience(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-[12px] type-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                  isSelected
                    ? 'glow-crimson-btn border-[#E5173F] chip-pop-active'
                    : 'bg-[#1F2126] text-zinc-400 hover:text-white border-white/[0.08]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {LANGUAGE_CHIPS.map((lang) => {
            const isSelected = selectedLanguage === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setSelectedLanguage(lang);
                }}
                className={`px-3 py-1 rounded-[12px] type-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                  isSelected
                    ? 'bg-white text-black border-white font-bold chip-pop-active'
                    : 'bg-[#1F2126] text-zinc-400 hover:text-white border-white/[0.08]'
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. "CREATE YOUR OWN" CARD */}
      <div
        onClick={onOpenCreate}
        className="kahani-card p-4 hover:border-white/20 transition cursor-pointer flex items-center justify-between gap-4 group active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/15 border border-[#E5173F]/30 flex items-center justify-center text-[#E5173F] flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold type-lg text-white font-brand-serif">
              Apna kirdaar khud banao
            </h3>
            <p className="type-sm text-zinc-400 mt-0.5">
              Studio mein naam, andaaz aur pehla scene set karo
            </p>
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onOpenCreate) onOpenCreate();
          }}
          className="glow-crimson-btn px-4 py-2 rounded-[12px] text-white font-bold type-xs uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create</span>
        </button>
      </div>

      {/* 4. 2-COLUMN GRID OF POSTERS */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="type-xs font-semibold text-zinc-400 tracking-wider uppercase">
            {filteredCharacters.length} {filteredCharacters.length === 1 ? 'Story' : 'Stories'}
          </span>
          {(showFavoritesOnly ||
            selectedAudience !== null ||
            selectedGenre !== 'All' ||
            selectedLanguage !== 'All' ||
            searchQuery) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setShowFavoritesOnly(false);
                setSelectedAudience(null);
                setSelectedGenre('All');
                setSelectedLanguage('All');
              }}
              className="type-xs text-[#E5173F] hover:underline cursor-pointer"
            >
              {uiCopy.allStoriesChip}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {filteredCharacters.map((char, idx) => {
            const isFav = favorites.includes(char.id);
            return (
              <div
                key={char.id}
                data-pressable="true"
                onClick={(e) => handleSelectWithCardOrigin(char, e)}
                style={{ animationDelay: `${computeStaggerDelayMs(idx)}ms` }}
                className="kahani-card kahani-stagger-card p-3 hover:border-white/20 transition cursor-pointer flex flex-col gap-3 group"
              >
                <div className="w-full aspect-square rounded-[12px] overflow-hidden bg-[#0B0B0B] relative">
                  <StoryPoster
                    character={char}
                    customApiKey={profile?.customApiKey}
                    aspect="square"
                    showTitleOverlay={false}
                    className="w-full h-full"
                  />
                  <button
                    type="button"
                    onClick={(e) => onToggleFavorite(char.id, e)}
                    aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
                    className="absolute top-2 right-2 z-20 w-8 h-8 rounded-[12px] bg-black/65 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:border-[#E5173F] transition cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFav ? 'text-[#E5173F] fill-[#E5173F]' : 'text-zinc-200'
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-1">
                  <div>{renderAudienceTag(char)}</div>
                  <h4 className="font-brand-serif font-bold type-base text-white line-clamp-2 min-h-[2.4rem]">
                    {getCleanShortTitle(char)}
                  </h4>
                  <div className="flex items-center gap-1 flex-nowrap overflow-hidden pt-1">
                    <span className="px-2 py-0.5 rounded-[12px] bg-white/[0.06] border border-white/[0.08] type-xs font-medium text-zinc-300 truncate">
                      {char.genre}
                    </span>
                    <span className="px-2 py-0.5 rounded-[12px] bg-white/[0.04] border border-white/[0.08] type-xs text-zinc-400 shrink-0">
                      {char.language}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredCharacters.length === 0 && (
          <div
            className="kahani-card text-center py-12 p-6 space-y-4 flex flex-col items-center"
            data-testid={showFavoritesOnly ? 'empty-favourites-state' : 'empty-search-state'}
          >
            <EmptyFavouritesIllustration className="w-28 h-28 mx-auto" />
            <div className="space-y-1 max-w-xs">
              <p className="type-lg font-bold font-brand-serif text-white">
                {showFavoritesOnly ? uiCopy.emptyFavouritesTitle : uiCopy.emptySearchTitle}
              </p>
              <p className="type-sm text-zinc-400">
                {showFavoritesOnly ? uiCopy.emptyFavouritesBody : uiCopy.emptySearchBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly(false);
                setSearchQuery('');
                setSelectedAudience(null);
                setSelectedGenre('All');
                setSelectedLanguage('All');
              }}
              className="glow-crimson-btn px-6 py-2.5 rounded-[12px] text-white font-bold type-xs transition active:scale-95 cursor-pointer"
            >
              {showFavoritesOnly ? uiCopy.emptyFavouritesCta : uiCopy.emptySearchCta}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
