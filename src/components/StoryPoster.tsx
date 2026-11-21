import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types';
import {
  getCachedPoster,
  requestPosterFromQueue,
  subscribeToPosterUpdates,
} from '../posterStorage';
import { getPosterTitleOverlayData } from '../utils/imagePromptBuilder';
import { getGenZStoryById } from '../data/genZStories';
import { MapPin, BookOpen } from 'lucide-react';
import { getCleanShortTitle } from './DesignIcons';
import { useRotatingLoadingLine } from '../utils/microcopy';
import { isSafeImageSource } from '../utils/security';

const checkedStaticPosters = new Map<string, string | null>();

async function probeStaticPosterJpg(storyId: string): Promise<string | null> {
  if (checkedStaticPosters.has(storyId)) {
    return checkedStaticPosters.get(storyId) || null;
  }
  const candidateUrl = `/posters/${storyId}.jpg`;
  try {
    const res = await fetch(candidateUrl, { method: 'HEAD' });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.startsWith('image/')) {
      checkedStaticPosters.set(storyId, candidateUrl);
      return candidateUrl;
    }
  } catch {
    // ignore
  }
  checkedStaticPosters.set(storyId, null);
  return null;
}

interface StoryPosterProps {
  character: Character;
  customApiKey?: string;
  className?: string;
  showTitleOverlay?: boolean;
  priority?: boolean;
  aspect?: 'square' | 'tall' | 'fill';
}

export const StoryPoster: React.FC<StoryPosterProps> = ({
  character,
  customApiKey,
  className = '',
  showTitleOverlay = true,
  priority = false,
  aspect,
}) => {
  const genZStory = getGenZStoryById(character.id);

  const getExistingPoster = (): string | null => {
    if (genZStory?.posterUrl && isSafeImageSource(genZStory.posterUrl)) {
      return genZStory.posterUrl;
    }
    if (
      character.avatarUrl &&
      isSafeImageSource(character.avatarUrl) &&
      (character.avatarUrl.startsWith('/posters/') || character.avatarUrl.startsWith('/assets/'))
    ) {
      return character.avatarUrl;
    }
    if (genZStory && checkedStaticPosters.get(character.id)) {
      return checkedStaticPosters.get(character.id) || null;
    }
    const cached = getCachedPoster(character.id);
    return cached && isSafeImageSource(cached) ? cached : null;
  };

  const [posterUrl, setPosterUrl] = useState<string | null>(() => getExistingPoster());
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'failed'>(() => {
    return getExistingPoster() ? 'success' : 'idle';
  });
  const [showRetryConfirm, setShowRetryConfirm] = useState(false);
  const loadingLine = useRotatingLoadingLine(character.language, status === 'loading' && !posterUrl);

  const containerRef = useRef<HTMLDivElement>(null);
  const isGeneratingRef = useRef<boolean>(false);

  useEffect(() => {
    const existing = getExistingPoster();
    if (existing) {
      setPosterUrl(existing);
      setStatus('success');
    } else {
      setPosterUrl(null);
      setStatus('idle');
      if (genZStory) {
        let active = true;
        probeStaticPosterJpg(character.id).then((foundUrl) => {
          if (active && foundUrl) {
            setPosterUrl(foundUrl);
            setStatus('success');
          }
        });
        return () => {
          active = false;
        };
      }
    }
    setShowRetryConfirm(false);
    isGeneratingRef.current = false;
  }, [character.id, character.avatarUrl, Boolean(genZStory), genZStory?.posterUrl]);

  useEffect(() => {
    if (genZStory) return;
    const unsub = subscribeToPosterUpdates((id, url, newStatus) => {
      if (id === '*' || id === '__ALL_CLEARED__') {
        const staticPoster =
          character.avatarUrl && character.avatarUrl.startsWith('/posters/')
            ? character.avatarUrl
            : null;
        setPosterUrl(staticPoster);
        setStatus(staticPoster ? 'success' : 'idle');
        isGeneratingRef.current = false;
        return;
      }
      if (id === character.id) {
        if (url) {
          setPosterUrl(url);
          setStatus('success');
          setShowRetryConfirm(false);
          isGeneratingRef.current = false;
        } else if (newStatus === 'failed') {
          setStatus('failed');
          isGeneratingRef.current = false;
        } else if (newStatus === 'loading') {
          setStatus('loading');
        }
      }
    });
    return unsub;
  }, [character.id, character.avatarUrl, Boolean(genZStory)]);

  const triggerMissingGeneration = async () => {
    if (genZStory || character.isGenZRomance) return;
    const existing = getExistingPoster();
    if (existing) {
      setPosterUrl(existing);
      setStatus('success');
      return;
    }
    if (isGeneratingRef.current) return;

    isGeneratingRef.current = true;
    setStatus('loading');
    setShowRetryConfirm(false);

    try {
      const savedUrl = await requestPosterFromQueue(character, customApiKey, false);
      if (savedUrl) {
        setPosterUrl(savedUrl);
        setStatus('success');
      } else {
        setStatus('failed');
      }
    } catch {
      setStatus('failed');
    } finally {
      isGeneratingRef.current = false;
    }
  };

  useEffect(() => {
    if (genZStory || character.isGenZRomance) return;
    if (posterUrl || status === 'loading' || status === 'failed') return;

    if (priority) {
      triggerMissingGeneration();
      return;
    }

    if (!containerRef.current || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !posterUrl && status === 'idle' && !isGeneratingRef.current) {
          triggerMissingGeneration();
          observer.disconnect();
        }
      },
      { rootMargin: '120px' }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [character.id, posterUrl, status, priority, Boolean(genZStory)]);

  const overlayData = getPosterTitleOverlayData(character);
  const shortTitle = getCleanShortTitle(character);

  const isFillingParent = aspect === 'fill' || className.includes('h-full');
  const boxAspectClass = isFillingParent
    ? 'rounded-[12px]'
    : aspect === 'tall'
      ? 'aspect-[3/4] rounded-[12px]'
      : genZStory || aspect === 'square'
        ? 'aspect-square rounded-[12px]'
        : 'aspect-[3/4] rounded-[12px]';

  // Code-drawn poster for Gen Z Romance stories (when no static poster image exists)
  if (genZStory && !posterUrl) {
    const { posterTheme, city } = genZStory;

    return (
      <div
        ref={containerRef}
        data-testid={`genz-poster-${genZStory.id}`}
        className={`relative w-full ${boxAspectClass} poster-frame overflow-hidden select-none group/poster bg-[#1F2126] ${className}`}
        style={{
          background: 'linear-gradient(155deg, #2D0C16 0%, #1F2126 55%, #0B0B0B 100%)',
        }}
      >
        {/* Subtle geometric line art */}
        <svg
          className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
          viewBox="0 0 200 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="165" cy="45" r="55" fill="#E5173F" fillOpacity="0.3" />
          <circle cx="30" cy="120" r="45" fill="#FFFFFF" fillOpacity="0.08" />
          {posterTheme.pattern === 'waves' && (
            <g stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" fill="none">
              <path d="M 0 95 Q 50 75 100 95 T 200 95" />
              <path d="M 0 120 Q 50 100 100 120 T 200 120" />
            </g>
          )}
          {posterTheme.pattern !== 'waves' && (
            <g stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1">
              <line x1="0" y1="65" x2="200" y2="65" />
              <line x1="0" y1="130" x2="200" y2="130" />
              <line x1="65" y1="0" x2="65" y2="260" />
              <line x1="135" y1="0" x2="135" y2="260" />
            </g>
          )}
        </svg>

        {/* Top Bar + Center Line Icon */}
        <div className="relative z-20 flex flex-col justify-between h-[52%] p-2">
          <div className="flex items-center justify-between gap-1">
            <span className="px-2 py-0.5 rounded-[12px] bg-black/70 border border-white/15 type-xs font-semibold text-white/90 shrink-0">
              Hinglish
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[12px] bg-black/70 border border-white/15 type-xs font-medium text-zinc-200 truncate max-w-[65%]">
              <MapPin className="w-3 h-3 text-[#E5173F] shrink-0" />
              <span className="truncate">{city}</span>
            </span>
          </div>

          {/* Center Line Icon */}
          <div className="flex items-center justify-center my-auto">
            <div className="w-10 h-10 rounded-[12px] bg-black/50 border border-white/15 flex items-center justify-center text-[#E5173F] shadow-md transition-transform duration-200 group-hover/poster:scale-105">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Bottom Dark Gradient for Title */}
        <div className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/95 via-black/75 to-transparent pointer-events-none" />

        {showTitleOverlay && (
          <div className="absolute bottom-0 left-0 right-0 p-3 z-20 flex flex-col justify-end pointer-events-none">
            <h3 className="font-brand-serif type-base font-bold text-white leading-snug drop-shadow line-clamp-2">
              {shortTitle}
            </h3>
            <div className="flex items-center gap-1 mt-1">
              <span className="px-1.5 py-0.5 rounded-[12px] bg-white/10 border border-white/10 type-xs text-zinc-200">
                Romance
              </span>
              <span className="px-1.5 py-0.5 rounded-[12px] bg-white/10 border border-white/10 type-xs text-zinc-300">
                Hinglish
              </span>
            </div>
          </div>
        )}

        {/* Thin inner border */}
        <div className="absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/15 pointer-events-none z-30" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid={genZStory ? `genz-poster-${genZStory.id}` : undefined}
      className={`relative w-full ${boxAspectClass} poster-frame overflow-hidden select-none group/poster ${className}`}
    >
      {/* 1. LOADED POSTER (Success) */}
      {status === 'success' && posterUrl ? (
        <div className="relative w-full h-full bg-[#0B0B0B] overflow-hidden">
          <img
            src={posterUrl}
            alt={`${shortTitle} Story Poster`}
            className={`w-full h-full object-cover ${
              genZStory?.posterUrl ? 'object-center' : 'object-[center_20%]'
            } transition-transform duration-200 group-hover/poster:scale-[1.03]`}
            loading="lazy"
            decoding="async"
          />

          {/* Subtle bottom gradient on every poster card + thin inner border */}
          <div
            className={`absolute inset-x-0 bottom-0 ${
              showTitleOverlay && !genZStory?.posterUrl ? 'h-[55%]' : 'h-[32%]'
            } bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none`}
          />

          {/* Code title overlay for AI-generated background posters (not pre-lettered Gen Z poster art) */}
          {showTitleOverlay && !genZStory?.posterUrl && (
            <>
              <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/65 to-transparent pointer-events-none" />

              <div className="absolute top-2 left-2 z-20 pointer-events-none">
                <span className="px-2 py-0.5 rounded-[12px] bg-black/70 border border-white/15 type-xs font-semibold text-white">
                  {overlayData.languageBadge}
                </span>
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-3 z-10 flex flex-col justify-end pointer-events-none">
                <h3 className="font-brand-serif type-base font-bold text-white leading-snug drop-shadow line-clamp-2">
                  {shortTitle}
                </h3>
                <div className="flex items-center gap-1 mt-1">
                  <span className="px-1.5 py-0.5 rounded-[12px] bg-white/10 border border-white/10 type-xs text-zinc-200">
                    {character.genre}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Thin inner border */}
          <div className="absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/15 pointer-events-none z-30" />
        </div>
      ) : null}

      {/* 2. LOADING STATE: Skeleton Shimmer Placeholder (No Spinners) */}
      {status === 'loading' && !posterUrl && (
        <div
          data-testid="poster-skeleton-shimmer"
          className="relative w-full h-full flex flex-col justify-between p-3 bg-[#1F2126] skeleton-shimmer overflow-hidden"
        >
          <div className="w-full flex justify-between items-center z-10">
            <span className="px-2 py-0.5 rounded-[12px] bg-white/[0.06] border border-white/10 type-xs font-semibold text-zinc-300">
              {overlayData.languageBadge}
            </span>
            <span className="w-10 h-3 rounded-[12px] bg-white/[0.08]" />
          </div>

          <div className="my-auto flex flex-col items-center gap-2 text-center z-10">
            <div className="w-12 h-12 rounded-[12px] bg-white/[0.06] border border-white/10 flex items-center justify-center text-lg shadow-sm">
              {character.avatarEmoji || '✨'}
            </div>
            <span className="type-xs text-zinc-300 font-medium px-2">
              {loadingLine}
            </span>
          </div>

          <div className="z-10 pt-2 border-t border-white/10 space-y-1.5">
            <div className="h-3 w-3/4 rounded-[12px] bg-white/[0.08]" />
            <h3 className="font-brand-serif type-base font-bold text-white/90 leading-snug line-clamp-1">
              {shortTitle}
            </h3>
          </div>
          <div className="absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/15 pointer-events-none z-30" />
        </div>
      )}

      {/* 3. FALLBACK / IDLE / FAILED STATE */}
      {(status === 'failed' || (status === 'idle' && !posterUrl)) && (
        <div
          className="relative w-full h-full bg-[#1F2126] flex flex-col justify-between p-3 text-left overflow-hidden"
          style={{
            background: 'radial-gradient(circle at 80% 20%, rgba(229, 23, 63, 0.22) 0%, #1F2126 55%, #0B0B0B 100%)',
          }}
        >
          <div className="flex items-center justify-between z-20">
            <span className="px-2 py-0.5 rounded-[12px] bg-black/65 border border-white/15 font-semibold text-white type-xs">
              {overlayData.languageBadge}
            </span>

            {status === 'failed' && !posterUrl && !showRetryConfirm && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRetryConfirm(true);
                }}
                className="type-xs text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer px-1 py-0.5"
              >
                Retry
              </button>
            )}
          </div>

          {/* Temporary placeholder for missing character image */}
          <div className="my-auto flex flex-col items-center justify-center py-2 z-10">
            <div className="w-12 h-12 rounded-[12px] bg-black/55 border border-white/15 flex items-center justify-center text-2xl shadow-lg">
              {character.avatarEmoji || '✨'}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-black/95 via-black/65 to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-1 pt-2">
            <h3 className="font-brand-serif type-base font-bold text-white leading-snug drop-shadow line-clamp-2">
              {shortTitle}
            </h3>
            <div className="flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded-[12px] bg-white/10 border border-white/10 type-xs text-zinc-300">
                {character.genre}
              </span>
            </div>
          </div>

          {showRetryConfirm && !posterUrl && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center space-y-3 animate-fadeIn"
            >
              <p className="type-sm font-bold text-white leading-snug">
                Generate this image now?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowRetryConfirm(false);
                    triggerMissingGeneration();
                  }}
                  className="px-3 py-1.5 rounded-[12px] bg-[#E5173F] hover:bg-[#c91235] text-white type-xs font-bold shadow cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowRetryConfirm(false);
                  }}
                  className="px-3 py-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 type-xs font-semibold cursor-pointer"
                >
                  No
                </button>
              </div>
            </div>
          )}

          <div className="absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/15 pointer-events-none z-30" />
        </div>
      )}
    </div>
  );
};
