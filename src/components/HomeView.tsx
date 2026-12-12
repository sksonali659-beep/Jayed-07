import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Character,
  Conversation,
  UserProfile,
  getStoryAudience,
  matchesAudienceSection,
  sortCharactersByUserGender,
} from '../types';
import { getCachedPoster } from '../posterStorage';
import { getCachedPortraits } from '../storage';
import { getGenZStoryById } from '../data/genZStories';
import { getPosterTitleOverlayData } from '../utils/imagePromptBuilder';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  ArrowRight,
  User,
  CloudRain,
  Sparkles,
  RefreshCw,
  Heart,
  Search,
  Smile,
  Compass,
  BookOpen,
  Flame,
  Coffee,
  Clapperboard,
  Cpu,
  X,
  ExternalLink,
} from 'lucide-react';
import { KahaniCoinIcon, StreakFlameIcon, getCleanShortTitle } from './DesignIcons';
import { getHomeGreetingData, getUiCopy } from '../utils/microcopy';
import { PullToRefreshIndicator } from './MicroInteractionWidgets';
import {
  computeStaggerDelayMs,
  setSharedPosterOrigin,
  triggerHaptic,
} from '../utils/microInteractions';
import {
  RemoteUpdateNoticeConfig,
  shouldShowConfigUpdateNotice,
  dismissUpdateNoticeMessageId,
  isValidHttpsUpdateUrl,
} from '../utils/appUpdate';

interface HomeViewProps {
  profile: UserProfile;
  characters: Character[];
  favorites: string[];
  conversations?: Record<string, Conversation>;
  updateNotice?: RemoteUpdateNoticeConfig;
  userId?: string;
  onSelectCharacter: (char: Character) => void;
  onViewProfile?: (char: Character) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onClaimDailyReward: () => void;
  onOpenProfile: () => void;
  onOpenExploreWithMood?: (mood: any) => void;
  onOpenExplore: () => void;
  onOpenQuiz?: () => void;
  onOpenStreak?: () => void;
}

const HOME_TABS = [
  'For you',
  'For Him',
  'For Her',
  'Gen Z Romance',
  'New',
  'By Fans',
  'Top 50',
  'Romance',
  'Comedy',
  'Thriller',
  'Drama',
  'Fantasy',
  'Friendship',
  'Bengali',
] as const;

export const MAX_ROW_CARDS = 12;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface HomeSectionGroup {
  id: string;
  title: string;
  items: Character[];
  isTopPicks?: boolean;
  isNewSection?: boolean;
}

/**
 * Checks whether a story was added in the last 7 days (or belongs to the designated recent 7-day set).
 */
export function isStoryAddedInLast7Days(char: Character, newStoryIds?: Set<string>): boolean {
  if (newStoryIds && newStoryIds.has(char.id)) return true;
  if (typeof char.updatedAt === 'number' && char.updatedAt > 0) {
    return Date.now() - char.updatedAt <= SEVEN_DAYS_MS;
  }
  return Boolean(char.isCustom);
}

/**
 * Resolves any existing static or cached image URL for a character without triggering any AI image request.
 */
export function getExistingCharacterPosterUrl(
  character: Character,
  cachedPortraits?: Record<string, string>
): string | null {
  const genZStory = getGenZStoryById(character.id);
  if (genZStory?.posterUrl) {
    return genZStory.posterUrl;
  }
  if (
    character.avatarUrl &&
    (character.avatarUrl.startsWith('/posters/') ||
      character.avatarUrl.startsWith('/portraits/') ||
      character.avatarUrl.startsWith('/assets/') ||
      character.avatarUrl.startsWith('http') ||
      character.avatarUrl.startsWith('data:'))
  ) {
    return character.avatarUrl;
  }
  const cachedPoster = getCachedPoster(character.id);
  if (cachedPoster) return cachedPoster;

  const portraitMap = cachedPortraits || getCachedPortraits();
  if (portraitMap && portraitMap[character.id]) {
    return portraitMap[character.id];
  }
  return null;
}

/**
 * Returns mood gradient and genre line icon for code-made posters when a story has no image yet.
 * Strictly follows the app's crimson/obsidian/amber palette (no purple or teal).
 */
function getCodePosterMoodStyle(char: Character): {
  gradient: string;
  accentHex: string;
  IconComponent: React.FC<{ className?: string }>;
} {
  if (char.isNatok) {
    return {
      gradient: 'linear-gradient(155deg, #3B0A18 0%, #1C1317 55%, #0B0B0B 100%)',
      accentHex: '#E5173F',
      IconComponent: Clapperboard,
    };
  }
  switch (char.genre) {
    case 'Romance':
      return {
        gradient: 'linear-gradient(155deg, #3D0C1B 0%, #1F151A 55%, #0B0B0B 100%)',
        accentHex: '#E5173F',
        IconComponent: Heart,
      };
    case 'Mystery':
      return {
        gradient: 'linear-gradient(155deg, #271C12 0%, #18191E 55%, #0B0B0B 100%)',
        accentHex: '#F59E0B',
        IconComponent: Search,
      };
    case 'Comedy':
      return {
        gradient: 'linear-gradient(155deg, #33200D 0%, #1C1A17 55%, #0B0B0B 100%)',
        accentHex: '#FBBF24',
        IconComponent: Smile,
      };
    case 'Adventure':
      return {
        gradient: 'linear-gradient(155deg, #2E1610 0%, #1A181B 55%, #0B0B0B 100%)',
        accentHex: '#F97316',
        IconComponent: Compass,
      };
    case 'Mythology':
    case 'Wisdom':
      return {
        gradient: 'linear-gradient(155deg, #351E0E 0%, #1B1816 55%, #0B0B0B 100%)',
        accentHex: '#F59E0B',
        IconComponent: Flame,
      };
    case 'Sci-Fi':
      return {
        gradient: 'linear-gradient(155deg, #26141D 0%, #17181D 55%, #0B0B0B 100%)',
        accentHex: '#E5173F',
        IconComponent: Cpu,
      };
    case 'Study Buddy':
    case 'Motivation':
      return {
        gradient: 'linear-gradient(155deg, #2A1914 0%, #181A1F 55%, #0B0B0B 100%)',
        accentHex: '#F59E0B',
        IconComponent: BookOpen,
      };
    case 'Friendship':
    default:
      return {
        gradient: 'linear-gradient(155deg, #31121A 0%, #1A1B20 55%, #0B0B0B 100%)',
        accentHex: '#E5173F',
        IconComponent: Coffee,
      };
  }
}

interface KavanaStoryCardProps {
  character: Character;
  rankNumber?: number; // 1..10 in Top picks row
  isNewStory?: boolean;
  inGrid?: boolean;
  staggerIndex?: number;
  onSelect: (char: Character, e: React.MouseEvent) => void;
}

const KavanaStoryCard: React.FC<KavanaStoryCardProps> = ({
  character,
  rankNumber,
  isNewStory = false,
  inGrid = false,
  staggerIndex = 0,
  onSelect,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(staggerIndex < 4);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const existingUrl = useMemo(() => getExistingCharacterPosterUrl(character), [character]);
  const shortTitle = useMemo(() => getCleanShortTitle(character), [character]);
  const overlayData = useMemo(() => getPosterTitleOverlayData(character), [character]);
  const moodStyle = useMemo(() => getCodePosterMoodStyle(character), [character]);
  const { IconComponent } = moodStyle;

  useEffect(() => {
    setImgLoaded(false);
    setImgFailed(false);
  }, [existingUrl]);

  // Lazy load image only when card is near the viewport
  useEffect(() => {
    if (isNearViewport) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNearViewport]);

  const showImage = Boolean(existingUrl && !imgFailed);

  return (
    <div
      ref={cardRef}
      onClick={(e) => onSelect(character, e)}
      data-pressable="true"
      data-testid={`kavana-story-card-${character.id}`}
      style={{ animationDelay: `${computeStaggerDelayMs(staggerIndex)}ms` }}
      className={`kahani-stagger-card group cursor-pointer select-none flex flex-col active:scale-[0.97] transition-transform duration-150 ${
        inGrid
          ? 'w-full'
          : 'w-[140px] min-[400px]:w-[150px] flex-shrink-0 snap-start'
      }`}
    >
      {/* 3:4 Portrait Poster Container with 14px corners, thin inner border, and soft dark bottom gradient */}
      <div className="relative w-full aspect-[3/4] rounded-[14px] overflow-hidden bg-[#1F2126]">
        {/* Shimmer skeleton while image loads */}
        {showImage && !imgLoaded && (
          <div
            data-testid="poster-skeleton-shimmer"
            className="absolute inset-0 bg-[#1F2126] skeleton-shimmer z-10"
          />
        )}

        {/* Lazy-loaded Poster Image */}
        {showImage && isNearViewport && (
          <img
            src={existingUrl!}
            alt={shortTitle}
            loading="lazy"
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-opacity duration-200 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Code-made Poster when story has no image yet (no AI request made) */}
        {!showImage && (
          <div
            data-testid={`code-poster-${character.id}`}
            className="absolute inset-0 w-full h-full flex flex-col justify-between p-3 overflow-hidden"
            style={{ background: moodStyle.gradient }}
          >
            {/* Subtle decorative SVG geometry */}
            <svg
              className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
              viewBox="0 0 150 200"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="125" cy="36" r="44" fill={moodStyle.accentHex} fillOpacity="0.28" />
              <circle cx="22" cy="105" r="36" fill="#FFFFFF" fillOpacity="0.07" />
              <path
                d="M0 145 Q 75 120 150 145"
                stroke="#FFFFFF"
                strokeOpacity="0.14"
                strokeWidth="1"
              />
            </svg>

            {/* Top spacer for badges */}
            <div className="h-5" />

            {/* Genre shape / icon */}
            <div className="my-auto flex items-center justify-center z-10">
              <div className="w-10 h-10 rounded-[12px] bg-black/45 border border-white/15 flex items-center justify-center text-white/90">
                <IconComponent className="w-5 h-5 text-[#E5173F]" />
              </div>
            </div>

            {/* Stylish big title on the code-made poster (z-20 so it sits above the bottom gradient) */}
            <div className="relative z-20 pt-1">
              <div className="font-brand-serif font-extrabold text-[15px] leading-[1.2] text-white drop-shadow line-clamp-3 tracking-tight">
                {shortTitle}
              </div>
              {character.roleLabel && character.roleLabel !== shortTitle && (
                <div className="text-[10px] font-medium text-white/75 truncate mt-0.5">
                  {character.roleLabel}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Soft dark gradient at the bottom of the image */}
        <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none z-10" />

        {/* TINY BADGE 1: Language tag at top-left corner of the poster */}
        <span
          data-testid={`poster-lang-badge-${character.id}`}
          className="absolute top-2 left-2 z-20 px-1.5 py-0.5 rounded-[6px] bg-black/60 border border-white/10 text-[10px] font-medium text-white/90 leading-none pointer-events-none"
        >
          {overlayData.languageBadge}
        </span>

        {/* TINY BADGE 2: Rank "#1" to "#10" in the "Top picks" row */}
        {typeof rankNumber === 'number' && rankNumber >= 1 && rankNumber <= 10 && (
          <span
            data-testid={`poster-rank-badge-${rankNumber}`}
            className="absolute top-2 right-2 z-20 px-1.5 py-0.5 rounded-[6px] bg-black/75 border border-amber-400/35 text-amber-300 text-[10px] font-extrabold leading-none tabular-nums pointer-events-none"
          >
            #{rankNumber}
          </span>
        )}

        {/* TINY BADGE 3: Small "NEW" tag for stories added in the last 7 days */}
        {isNewStory && (
          <span
            data-testid={`poster-new-badge-${character.id}`}
            className={`absolute ${
              typeof rankNumber === 'number' ? 'bottom-2 right-2' : 'top-2 right-2'
            } z-20 px-1.5 py-0.5 rounded-[6px] bg-[#E5173F] text-white text-[9px] font-bold leading-none tracking-wider uppercase pointer-events-none`}
          >
            NEW
          </span>
        )}

        {/* Thin inner border */}
        <div className="absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/15 pointer-events-none z-20" />
      </div>

      {/* Text under the image: 2-line title + 1 small gray line "Roleplay · Genre" (fixed 52px height so all cards in a row have identical height) */}
      <div className="pt-2 flex flex-col justify-start gap-0.5 h-[52px]">
        <h4
          data-testid={`card-title-${character.id}`}
          className="font-brand-serif font-bold text-[13px] leading-[16px] text-white line-clamp-2 overflow-hidden text-ellipsis"
        >
          {shortTitle}
        </h4>
        <p
          data-testid={`card-subtitle-${character.id}`}
          className="text-[11px] leading-[14px] text-zinc-400 truncate"
        >
          Roleplay · {character.genre}
        </p>
      </div>
    </div>
  );
};

interface HorizontalStoryRowSectionProps {
  section: HomeSectionGroup;
  sectionIndex: number;
  staggerEpoch: number;
  isRefreshing: boolean;
  newStoryIds: Set<string>;
  onSelectCharacter: (char: Character, e: React.MouseEvent) => void;
  onSeeAll: (section: HomeSectionGroup) => void;
}

const HorizontalStoryRowSection: React.FC<HorizontalStoryRowSectionProps> = ({
  section,
  sectionIndex,
  staggerEpoch,
  isRefreshing,
  newStoryIds,
  onSelectCharacter,
  onSeeAll,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  // Render top 3 rows immediately; lazy-mount rows further down until user scrolls near them
  const [shouldRenderRow, setShouldRenderRow] = useState<boolean>(sectionIndex < 3);

  useEffect(() => {
    if (shouldRenderRow) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRenderRow(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldRenderRow(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRenderRow]);

  const visibleItems = useMemo(
    () => section.items.slice(0, MAX_ROW_CARDS),
    [section.items]
  );

  return (
    <section
      ref={sectionRef}
      data-testid={`home-section-${section.id}`}
      className="space-y-2.5"
    >
      {/* Section Header: Title on left, "See all" with arrow on right */}
      <div className="px-4 flex items-center justify-between gap-2">
        <h3 className="font-brand-serif type-lg font-bold text-white truncate">
          {section.title}
        </h3>
        <button
          type="button"
          data-testid={`see-all-btn-${section.id}`}
          onClick={() => {
            triggerHaptic(10);
            onSeeAll(section);
          }}
          className="type-xs text-zinc-400 hover:text-white flex items-center gap-1 transition cursor-pointer shrink-0 py-1 active:scale-95"
        >
          <span>See all</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Horizontal Scroll Row */}
      {!shouldRenderRow ? (
        <div className="h-[246px] px-4 flex items-start gap-3 overflow-hidden">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="w-[140px] min-[400px]:w-[150px] flex-shrink-0 space-y-2"
            >
              <div className="w-full aspect-[3/4] rounded-[14px] bg-[#1F2126]" />
              <div className="h-3.5 w-4/5 rounded bg-[#1F2126]" />
              <div className="h-3 w-3/5 rounded bg-[#1F2126]" />
            </div>
          ))}
        </div>
      ) : (
        <div
          data-testid={`home-row-scroll-${section.id}`}
          style={{
            overscrollBehaviorX: 'contain',
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-x pan-y',
          }}
          className="flex items-start gap-3 overflow-x-auto no-scrollbar px-4 scroll-pl-4 snap-x snap-mandatory overscroll-x-contain"
        >
          {isRefreshing
            ? Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={`skel-${section.id}-${idx}`}
                  data-testid="card-skeleton-shimmer"
                  className="w-[140px] min-[400px]:w-[150px] flex-shrink-0 snap-start flex flex-col"
                >
                  <div className="w-full aspect-[3/4] rounded-[14px] bg-[#1F2126] skeleton-shimmer" />
                  <div className="pt-2 space-y-1.5 h-[54px]">
                    <div className="h-3.5 w-4/5 rounded bg-white/[0.08] skeleton-shimmer" />
                    <div className="h-2.5 w-3/5 rounded bg-white/[0.05] skeleton-shimmer" />
                  </div>
                </div>
              ))
            : (
              <>
                {visibleItems.map((char, idx) => (
                  <KavanaStoryCard
                    key={`${staggerEpoch}-${section.id}-${char.id}`}
                    character={char}
                    rankNumber={section.isTopPicks ? idx + 1 : undefined}
                    isNewStory={
                      section.isNewSection || isStoryAddedInLast7Days(char, newStoryIds)
                    }
                    staggerIndex={idx}
                    onSelect={onSelectCharacter}
                  />
                ))}

                {/* Last card in the row: "See all" card */}
                <button
                  type="button"
                  data-testid={`row-last-see-all-card-${section.id}`}
                  onClick={() => {
                    triggerHaptic(10);
                    onSeeAll(section);
                  }}
                  className="w-[140px] min-[400px]:w-[150px] flex-shrink-0 snap-start flex flex-col text-left cursor-pointer group active:scale-[0.97] transition-transform duration-150"
                >
                  <div className="relative w-full aspect-[3/4] rounded-[14px] bg-[#1F2126] border border-white/10 group-hover:border-[#E5173F]/50 flex flex-col items-center justify-center p-4 text-center gap-2.5 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-[#E5173F]/15 border border-[#E5173F]/35 flex items-center justify-center text-[#E5173F] group-hover:translate-x-0.5 transition-transform">
                      <ArrowRight className="w-5 h-5" />
                    </div>
                    <span className="font-brand-serif font-bold text-sm text-white">
                      See all
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      {section.items.length} {section.items.length === 1 ? 'story' : 'stories'}
                    </span>
                  </div>
                  <div className="pt-2 h-[52px] flex flex-col justify-start gap-0.5">
                    <span className="font-brand-serif font-bold text-[13px] leading-[16px] text-zinc-300 line-clamp-2">
                      View all in {section.title}
                    </span>
                    <span className="text-[11px] leading-[14px] text-zinc-500 truncate">
                      Explore collection
                    </span>
                  </div>
                </button>
              </>
            )}
        </div>
      )}
    </section>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  characters,
  conversations = {},
  updateNotice,
  userId,
  onSelectCharacter,
  onOpenProfile,
  onOpenStreak,
}) => {
  const [activeTab, setActiveTab] = useState<string>('For you');
  const [heroIndex, setHeroIndex] = useState(0);
  const [tipSeed, setTipSeed] = useState<number>(() => new Date().getHours() + new Date().getDate());
  const [staggerEpoch, setStaggerEpoch] = useState<number>(0);
  const [seeAllSection, setSeeAllSection] = useState<HomeSectionGroup | null>(null);
  const [dismissedNoticeTick, setDismissedNoticeTick] = useState<number>(0);

  const effectiveUserId = userId || profile.userId || 'guest';
  const showUpdateNoticeCard = useMemo(
    () => shouldShowConfigUpdateNotice(updateNotice, effectiveUserId),
    [updateNotice, effectiveUserId, dismissedNoticeTick]
  );

  // Pull-down to refresh state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState<number>(0);
  const [isRefreshingRows, setIsRefreshingRows] = useState<boolean>(false);

  const handleSelectWithCardOrigin = (char: Character, e?: React.MouseEvent | React.TouchEvent) => {
    triggerHaptic(10);
    const targetEl = e?.currentTarget as HTMLElement | undefined;
    if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
      const r = targetEl.getBoundingClientRect();
      setSharedPosterOrigin({
        characterId: char.id,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        timestamp: Date.now(),
      });
    }
    onSelectCharacter(char);
  };

  const triggerHomePullRefresh = () => {
    if (isRefreshingRows) return;
    triggerHaptic(10);
    setIsRefreshingRows(true);
    setPullDistance(52);
    setTimeout(() => {
      setTipSeed((prev) => prev + 1);
      setHeroIndex((prev) => (prev + 1) % Math.max(1, heroCharacters.length));
      setStaggerEpoch((prev) => prev + 1);
      setIsRefreshingRows(false);
      setPullDistance(0);
    }, 360);
  };

  const handleContainerTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const el = scrollContainerRef.current;
    if (!el || el.scrollTop > 4 || isRefreshingRows) {
      pullStartYRef.current = null;
      return;
    }
    pullStartYRef.current = e.touches[0].clientY;
  };

  const handleContainerTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pullStartYRef.current === null || isRefreshingRows) return;
    const el = scrollContainerRef.current;
    if (el && el.scrollTop > 4) {
      pullStartYRef.current = null;
      setPullDistance(0);
      return;
    }
    const deltaY = e.touches[0].clientY - pullStartYRef.current;
    if (deltaY > 6) {
      setPullDistance(Math.min(84, Math.round(deltaY * 0.6)));
    } else {
      setPullDistance(0);
    }
  };

  const handleContainerTouchEnd = () => {
    if (pullStartYRef.current === null) return;
    pullStartYRef.current = null;
    if (pullDistance >= 44) {
      triggerHomePullRefresh();
    } else {
      setPullDistance(0);
    }
  };

  const heroCharacters = useMemo(() => {
    const picks = [
      characters.find((c) => c.id === 'gz03') || characters[0],
      characters.find((c) => c.id === 'gz01') || characters[1],
      characters.find((c) => c.name.includes('Feluda')) || characters[2],
      characters.find((c) => c.name.includes('Oindrila')) || characters[3],
      characters.find((c) => c.name.includes('Kabir')) || characters[4],
      characters.find((c) => c.name.includes('Rohan')) || characters[5],
    ].filter(Boolean);
    return picks;
  }, [characters]);

  const currentHero = heroCharacters[heroIndex] || heroCharacters[0] || characters[0];

  const userLang = profile.preferredLanguage || 'Hinglish';
  const uiCopy = useMemo(() => getUiCopy(userLang), [userLang]);
  const greetingData = useMemo(
    () =>
      getHomeGreetingData({
        language: userLang,
        userName: profile.name,
        heroCharacter: currentHero,
        tipIndex: tipSeed,
      }),
    [userLang, profile.name, currentHero, tipSeed]
  );

  useEffect(() => {
    if (heroCharacters.length <= 1) return;
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroCharacters.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [heroCharacters.length]);

  const touchStartXRef = useRef<number | null>(null);

  const handleNextHero = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setHeroIndex((prev) => (prev + 1) % heroCharacters.length);
  };

  const handlePrevHero = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setHeroIndex((prev) => (prev - 1 + heroCharacters.length) % heroCharacters.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const deltaX = touchEndX - touchStartXRef.current;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        handleNextHero();
      } else {
        handlePrevHero();
      }
    }
    touchStartXRef.current = null;
  };

  const recentChats = useMemo(() => {
    return Object.values(conversations)
      .map((conv) => {
        const char = characters.find((c) => c.id === conv.characterId);
        const lastMsg = conv.messages[conv.messages.length - 1];
        return {
          conv,
          char,
          lastMsg,
          updatedAt: conv.updatedAt || lastMsg?.timestamp || 0,
        };
      })
      .filter((item): item is typeof item & { char: Character } => !!item.char)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [conversations, characters]);

  const filteredTabCharacters = useMemo(() => {
    let base: Character[] = [];
    if (activeTab === 'For you') {
      base = characters;
    } else if (activeTab === 'For Him') {
      base = characters.filter(
        (c) => (c.isGenZRomance || c.genre === 'Romance') && matchesAudienceSection(c, 'male')
      );
      return sortCharactersByUserGender(base, 'male', false);
    } else if (activeTab === 'For Her') {
      base = characters.filter(
        (c) => (c.isGenZRomance || c.genre === 'Romance') && matchesAudienceSection(c, 'female')
      );
      return sortCharactersByUserGender(base, 'female', false);
    } else if (activeTab === 'Gen Z Romance') {
      base = characters.filter((c) => c.isGenZRomance || c.tags.includes('Gen Z Romance'));
    } else if (activeTab === 'New') {
      base = characters.filter((c) => c.isCustom).concat(characters.slice(15, 27));
    } else if (activeTab === 'By Fans') {
      base = characters.filter((c) => c.isCustom);
    } else if (activeTab === 'Top 50') {
      base = characters.slice(0, 20);
    } else if (activeTab === 'Bengali') {
      base = characters.filter(
        (c) =>
          c.language === 'Bengali' ||
          c.tags.some((t) => t.toLowerCase().includes('kolkata') || t.toLowerCase().includes('bengal')) ||
          c.backstory?.toLowerCase().includes('kolkata')
      );
    } else if (activeTab === 'Thriller') {
      base = characters.filter((c) => c.genre === 'Mystery' || c.tags.includes('Mystery'));
    } else if (activeTab === 'Drama') {
      base = characters.filter((c) => Boolean(c.isNatok) || c.tags.includes('Drama'));
    } else if (activeTab === 'Fantasy') {
      base = characters.filter(
        (c) => c.genre === 'Mythology' || c.genre === 'Adventure' || c.genre === 'Sci-Fi'
      );
    } else {
      base = characters.filter((c) => c.genre.toLowerCase() === activeTab.toLowerCase());
    }
    return sortCharactersByUserGender(base, profile.gender, profile.showAllStories);
  }, [characters, activeTab, profile.gender, profile.showAllStories]);

  const topPicksStories = useMemo(() => {
    const recentGenres = new Set(recentChats.map((r) => r.char.genre));
    const recentIds = new Set(recentChats.map((r) => r.char.id));
    const prefLang = profile.preferredLanguage || 'Hinglish';
    const userGender = profile.gender;

    const scored = characters.map((c) => {
      let score = 0;
      const aud = getStoryAudience(c);
      if (!profile.showAllStories && userGender === 'male') {
        if (aud === 'male') score += 50;
        else if (aud === 'both') score += 30;
        else score -= 40;
      } else if (!profile.showAllStories && userGender === 'female') {
        if (aud === 'female') score += 50;
        else if (aud === 'both') score += 30;
        else score -= 40;
      } else {
        if (aud === 'both') score += 20;
      }

      if (c.language === prefLang) score += 25;
      else if (c.language === 'Hinglish') score += 15;

      if (recentGenres.has(c.genre)) score += 15;
      if (recentIds.has(c.id)) score += 10;

      return { char: c, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .map((s) => s.char);
  }, [characters, recentChats, profile.gender, profile.preferredLanguage, profile.showAllStories]);

  const newReleaseStories = useMemo(() => {
    const customFirst = characters.filter((c) => c.isCustom);
    const freshGenZ = characters.filter((c) => !c.isCustom && c.isGenZRomance).slice(0, 6);
    const seedPicks = characters.filter((c) => !c.isCustom && !c.isGenZRomance).slice(4, 10);
    return [...customFirst, ...freshGenZ, ...seedPicks];
  }, [characters]);

  const newStoryIds = useMemo(() => {
    return new Set(newReleaseStories.slice(0, 8).map((c) => c.id));
  }, [newReleaseStories]);

  // All horizontal story sections in existing order, hiding any empty section
  const homeSections = useMemo((): HomeSectionGroup[] => {
    const romancePool = characters.filter((c) => c.isGenZRomance || c.genre === 'Romance');
    const forHimItems = sortCharactersByUserGender(
      romancePool.filter((c) => matchesAudienceSection(c, 'male')),
      'male',
      false
    );
    const forHerItems = sortCharactersByUserGender(
      romancePool.filter((c) => matchesAudienceSection(c, 'female')),
      'female',
      false
    );

    const sections: HomeSectionGroup[] = [];

    // 1. Continue Chat (only if the user has chats)
    if (recentChats.length > 0) {
      sections.push({
        id: 'Continue Chat',
        title: uiCopy.keepTalking || 'Continue Chat',
        items: recentChats.map((r) => r.char),
      });
    }

    // If user selected a specific tab filter in the top tab row, show that section right at the top
    if (activeTab !== 'For you' && filteredTabCharacters.length > 0) {
      sections.push({
        id: `tab-${activeTab}`,
        title: `${activeTab}`,
        items: filteredTabCharacters,
        isTopPicks: activeTab === 'Top 50',
        isNewSection: activeTab === 'New',
      });
    }

    // 2. Top picks for you (#1 to #10 badges)
    sections.push({
      id: 'Top picks for you',
      title: 'Top picks for you',
      items: topPicksStories,
      isTopPicks: true,
    });

    // 3. Gen Z Romance
    sections.push({
      id: 'Gen Z Romance',
      title: 'Gen Z Romance',
      items: sortCharactersByUserGender(
        characters.filter((c) => c.isGenZRomance || c.tags.includes('Gen Z Romance')),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 4. For Him / For Her (according to the user's gender)
    if (profile.showAllStories || !profile.gender || profile.gender === 'unspecified') {
      sections.push(
        {
          id: 'For Him',
          title: 'For Him',
          items: forHimItems,
        },
        {
          id: 'For Her',
          title: 'For Her',
          items: forHerItems,
        }
      );
    } else if (profile.gender === 'male') {
      sections.push({
        id: 'For Him',
        title: 'For Him',
        items: forHimItems,
      });
    } else if (profile.gender === 'female') {
      sections.push({
        id: 'For Her',
        title: 'For Her',
        items: forHerItems,
      });
    }

    // 5. Bengali
    sections.push({
      id: 'Bengali',
      title: 'Bengali',
      items: sortCharactersByUserGender(
        characters.filter(
          (c) =>
            c.language === 'Bengali' ||
            c.tags.some((t) => t.toLowerCase().includes('kolkata') || t.toLowerCase().includes('bengali')) ||
            c.name.includes('Feluda') ||
            c.name.includes('Oindrila') ||
            c.name.includes('Gopal')
        ),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 6. New
    sections.push({
      id: 'New',
      title: 'New',
      items: newReleaseStories,
      isNewSection: true,
    });

    // 7. Mystery
    sections.push({
      id: 'Mystery',
      title: 'Mystery',
      items: sortCharactersByUserGender(
        characters.filter(
          (c) =>
            c.genre === 'Mystery' ||
            c.tags.includes('Mystery') ||
            c.name.includes('Byomkesh') ||
            c.name.includes('Feluda')
        ),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 8. Comedy
    sections.push({
      id: 'Comedy',
      title: 'Comedy',
      items: sortCharactersByUserGender(
        characters.filter((c) => c.genre === 'Comedy' || c.tags.includes('Comedy')),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 9. Natok
    sections.push({
      id: 'Natok',
      title: 'Natok',
      items: sortCharactersByUserGender(
        characters.filter((c) => Boolean(c.isNatok)),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 10. Romance
    sections.push({
      id: 'Romance',
      title: 'Romance',
      items: sortCharactersByUserGender(
        characters.filter((c) => (c.genre === 'Romance' || c.tags.includes('Romance')) && !c.isGenZRomance),
        profile.gender,
        profile.showAllStories
      ),
    });

    // 11. Friendship
    sections.push({
      id: 'Friendship',
      title: 'Friendship',
      items: sortCharactersByUserGender(
        characters.filter((c) => c.genre === 'Friendship' || c.genre === 'Study Buddy'),
        profile.gender,
        profile.showAllStories
      ),
    });

    // Hide any section that has no stories
    return sections.filter((sec) => sec.items.length > 0);
  }, [
    characters,
    recentChats,
    uiCopy.keepTalking,
    activeTab,
    filteredTabCharacters,
    topPicksStories,
    newReleaseStories,
    profile.gender,
    profile.showAllStories,
  ]);

  // Requirement 5: Full-screen "See all" view with title, back button, and 2-column grid of the same small cards
  if (seeAllSection) {
    return (
      <div
        data-testid="home-see-all-screen"
        style={{ paddingBottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))' }}
        className="flex-1 overflow-y-auto no-scrollbar select-none text-white bg-[#0B0B0B] relative z-10 screen-transition-enter"
      >
        <header className="sticky top-0 z-30 flex items-center gap-3 px-4 py-3 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/[0.08] pt-safe">
          <button
            type="button"
            data-testid="see-all-back-btn"
            onClick={() => {
              triggerHaptic(10);
              setSeeAllSection(null);
            }}
            className="w-9 h-9 rounded-[12px] bg-[#1F2126] border border-white/10 flex items-center justify-center text-white hover:border-[#E5173F] transition cursor-pointer active:scale-95"
            aria-label="Back to Home"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="font-brand-serif type-lg font-bold text-white truncate">
              {seeAllSection.title}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {seeAllSection.items.length} {seeAllSection.items.length === 1 ? 'story' : 'stories'}
            </p>
          </div>
        </header>

        <div
          data-testid="see-all-grid"
          className="grid grid-cols-2 gap-x-3.5 gap-y-5 px-4 pt-4"
        >
          {seeAllSection.items.map((char, idx) => (
            <KavanaStoryCard
              key={`seeall-${seeAllSection.id}-${char.id}`}
              character={char}
              rankNumber={seeAllSection.isTopPicks && idx < 10 ? idx + 1 : undefined}
              isNewStory={
                seeAllSection.isNewSection || isStoryAddedInLast7Days(char, newStoryIds)
              }
              inGrid={true}
              staggerIndex={idx}
              onSelect={handleSelectWithCardOrigin}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onTouchStart={handleContainerTouchStart}
      onTouchMove={handleContainerTouchMove}
      onTouchEnd={handleContainerTouchEnd}
      data-testid="home-scroll-container"
      style={{ paddingBottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))' }}
      className="flex-1 overflow-y-auto space-y-5 no-scrollbar select-none text-white bg-[#0B0B0B] relative z-10 screen-transition-enter"
    >
      {/* 1. TOP BAR */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/[0.08] pt-safe">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="Kahani AI Logo"
            className="w-9 h-9 object-contain rounded-[12px] drop-shadow-md flex-shrink-0"
          />
          <h1 className="font-brand-serif type-lg font-extrabold tracking-tight text-white">
            Kahani AI
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenStreak}
            className="flex items-center gap-1 px-3 py-1 rounded-[12px] bg-[#1F2126] border border-amber-500/30 hover:border-amber-400/50 text-amber-300 type-xs font-bold transition cursor-pointer"
            title={`Daily Streak: ${profile.streak} Days (Asia/Kolkata IST) - Click to view timeline`}
            aria-label="Open Daily Streaks"
          >
            <StreakFlameIcon className="w-3.5 h-3.5" />
            <span className="tabular-nums">{profile.streak}d</span>
          </button>

          <div
            data-coin-pill="true"
            data-testid="header-coin-pill"
            className="flex items-center gap-1 px-3 py-1 rounded-[12px] bg-[#1F2126] border border-amber-500/30 text-amber-200 type-xs font-bold"
            title={`Story Coins: ${profile.coins}`}
          >
            <KahaniCoinIcon className="w-3.5 h-3.5" />
            <span className="tabular-nums">{profile.coins}</span>
          </div>

          <button
            onClick={onOpenProfile}
            className="w-9 h-9 rounded-[12px] bg-[#1F2126] border border-white/[0.08] overflow-hidden flex items-center justify-center type-sm hover:border-[#E5173F] transition cursor-pointer"
            title="Open My Profile"
            aria-label="Open My Profile"
          >
            {profile.avatar && profile.avatar.startsWith('data:') ? (
              <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-zinc-200" />
            )}
          </button>
        </div>
      </header>

      {/* Pull-down to refresh custom small animation */}
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshingRows} />

      {/* Requirement 4: Dismissible non-blocking update notice card from config/app.update */}
      {showUpdateNoticeCard && updateNotice && (
        <div className="px-4 pt-1" data-testid="home-config-update-card">
          <div className="kahani-card p-4 border-[#E5173F]/40 bg-[#1F2126] space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                {updateNotice.title && (
                  <h3
                    data-testid="home-config-update-title"
                    className="font-brand-serif type-sm font-bold text-white leading-snug"
                  >
                    {updateNotice.title}
                  </h3>
                )}
                {updateNotice.message && (
                  <p
                    data-testid="home-config-update-message"
                    className="type-xs text-zinc-300 leading-relaxed whitespace-pre-wrap"
                  >
                    {updateNotice.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                data-testid="home-config-update-dismiss-btn"
                onClick={() => {
                  const effectiveId =
                    (updateNotice.messageId || '').trim() ||
                    `${(updateNotice.title || '').trim()}_${(updateNotice.message || '').trim()}`.slice(
                      0,
                      80
                    );
                  dismissUpdateNoticeMessageId(effectiveId, effectiveUserId);
                  setDismissedNoticeTick((prev) => prev + 1);
                }}
                className="p-1.5 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.12] text-zinc-400 hover:text-white transition shrink-0 cursor-pointer"
                aria-label="Dismiss update notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isValidHttpsUpdateUrl(updateNotice.url) && (
              <div className="pt-1">
                <a
                  href={updateNotice.url.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="home-config-update-action-btn"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#E5173F] hover:bg-[#c81235] text-white font-bold type-xs transition active:scale-95 shadow-sm"
                >
                  <span>{updateNotice.buttonText || 'Update'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. DYNAMIC TIME, DAY, MONSOON, FESTIVAL & TIP OF THE DAY CARD */}
      <div className="px-4 pt-1" data-testid="home-greeting-banner">
        <div className="kahani-card p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-brand-serif type-lg font-bold text-white leading-snug">
                {greetingData.headline}
              </h2>
              <p className="type-xs text-zinc-300">
                {greetingData.warmLine} <span className="text-zinc-400">{greetingData.dayLine}</span>
              </p>
            </div>
          </div>

          {greetingData.festivalLine && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-amber-500/10 border border-amber-500/30 text-amber-200 type-xs font-medium"
              data-testid="home-festival-line"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{greetingData.festivalLine}</span>
            </div>
          )}

          {greetingData.monsoonLine && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/25 text-zinc-200 type-xs"
              data-testid="home-monsoon-line"
            >
              <CloudRain className="w-3.5 h-3.5 text-[#E5173F] shrink-0" />
              <span>{greetingData.monsoonLine}</span>
            </div>
          )}

          <div
            className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2"
            data-testid="home-tip-of-day"
          >
            <div className="flex items-start gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <p className="type-xs text-zinc-300 leading-relaxed">
                <span className="font-bold text-amber-300 mr-1.5">{greetingData.storyTipLabel}:</span>
                {greetingData.storyTip}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTipSeed((prev) => prev + 1)}
              className="p-1.5 rounded-[12px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-400 hover:text-white transition shrink-0 cursor-pointer"
              title="Next story tip"
              aria-label="Next story tip"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. HORIZONTALLY SCROLLING TAB ROW */}
      <div className="px-4 -mt-2">
        <div
          style={{ overscrollBehaviorX: 'contain' }}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 border-b border-white/[0.08] overscroll-x-contain"
        >
          {HOME_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => {
                  triggerHaptic(10);
                  setActiveTab(tab);
                }}
                className={`relative px-3 py-1.5 rounded-[12px] type-sm whitespace-nowrap cursor-pointer transition ${
                  isActive
                    ? 'bg-[#E5173F] text-white font-bold glow-crimson-tab chip-pop-active'
                    : 'text-zinc-400 hover:text-white font-medium'
                }`}
              >
                <span>{tab}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. BIG HERO POSTER CARD */}
      <div className="px-4">
        {currentHero && (
          <div
            onClick={(e) => handleSelectWithCardOrigin(currentHero, e)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            data-pressable="true"
            data-testid="home-hero-card"
            className="kahani-card relative w-full aspect-[4/5] sm:aspect-[16/10] max-h-[380px] sm:max-h-[440px] overflow-hidden group cursor-pointer"
          >
            <div className="absolute inset-0 w-full h-full">
              {(() => {
                const heroImgUrl = getExistingCharacterPosterUrl(currentHero);
                const heroMood = getCodePosterMoodStyle(currentHero);
                const HeroIcon = heroMood.IconComponent;
                return heroImgUrl ? (
                  <img
                    src={heroImgUrl}
                    alt={getCleanShortTitle(currentHero)}
                    className="w-full h-full object-cover"
                    decoding="async"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center relative overflow-hidden"
                    style={{ background: heroMood.gradient }}
                  >
                    <div className="w-16 h-16 rounded-[14px] bg-black/45 border border-white/15 flex items-center justify-center -translate-y-8">
                      <HeroIcon className="w-8 h-8 text-[#E5173F]" />
                    </div>
                  </div>
                );
              })()}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/55 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-transparent to-transparent pointer-events-none" />
            </div>

            <button
              onClick={handlePrevHero}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-[12px] bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition active:scale-95 border border-white/15"
              aria-label="Previous hero poster"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextHero}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-[12px] bg-black/55 hover:bg-black/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition active:scale-95 border border-white/15"
              aria-label="Next hero poster"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {(() => {
              const heroOverlay = getPosterTitleOverlayData(currentHero);
              const heroTitle = getCleanShortTitle(currentHero);
              return (
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 z-10 space-y-2 pointer-events-none">
                  <div className="flex items-center gap-2 type-xs font-semibold text-zinc-200 flex-wrap">
                    <span className="px-2 py-0.5 rounded-[12px] bg-[#E5173F] text-white font-bold type-xs">
                      Featured
                    </span>
                    <span className="px-2 py-0.5 rounded-[12px] bg-black/65 border border-white/15 text-zinc-200 type-xs">
                      {currentHero.genre}
                    </span>
                    <span className="px-2 py-0.5 rounded-[12px] bg-black/65 border border-white/15 text-zinc-200 type-xs">
                      {heroOverlay.languageBadge}
                    </span>
                  </div>

                  <h2 className="font-brand-serif type-xl font-black text-white leading-tight drop-shadow line-clamp-2">
                    {heroTitle}
                  </h2>

                  <p className="type-sm text-zinc-300 line-clamp-2 max-w-lg drop-shadow">
                    {currentHero.tagline}
                  </p>

                  <div className="pt-2 flex items-center justify-between pointer-events-auto">
                    <button
                      type="button"
                      data-testid="hero-start-chat-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectWithCardOrigin(currentHero, e);
                      }}
                      className="glow-crimson-btn px-6 py-3 rounded-[12px] text-white font-bold type-sm transition flex items-center gap-2 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{uiCopy.letUsStart}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {heroCharacters.map((_, i) => (
                        <span
                          key={i}
                          className={`h-1.5 rounded-[12px] transition-all duration-150 ${
                            i === heroIndex ? 'w-4 bg-[#E5173F]' : 'w-1.5 bg-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* 5. VERTICAL STACK OF KAVANA-STYLE HORIZONTAL STORY ROWS */}
      <div className="space-y-6 pt-1" data-testid="home-horizontal-sections">
        {homeSections.map((section, idx) => (
          <HorizontalStoryRowSection
            key={section.id}
            section={section}
            sectionIndex={idx}
            staggerEpoch={staggerEpoch}
            isRefreshing={isRefreshingRows}
            newStoryIds={newStoryIds}
            onSelectCharacter={handleSelectWithCardOrigin}
            onSeeAll={(sec) => setSeeAllSection(sec)}
          />
        ))}
      </div>
    </div>
  );
};
