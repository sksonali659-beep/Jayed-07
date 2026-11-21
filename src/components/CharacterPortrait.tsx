import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types';
import { imageQueue, CharacterImageStatus } from '../imageQueue';
import { getCachedPortraits } from '../storage';
import { isGenZStoryId } from '../data/genZStories';
import { useRotatingLoadingLine } from '../utils/microcopy';
import { isSafeImageSource } from '../utils/security';

interface CharacterPortraitProps {
  character: Character;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'cover';
  showRetry?: boolean;
  customApiKey?: string;
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  character,
  className = '',
  size = 'md',
  showRetry = true,
  customApiKey,
}) => {
  const getInitialExistingUrl = (): string | null => {
    if (character.avatarUrl && isSafeImageSource(character.avatarUrl)) return character.avatarUrl;
    const cached = getCachedPortraits();
    const cachedUrl = cached[character.id];
    return cachedUrl && isSafeImageSource(cachedUrl) ? cachedUrl : null;
  };

  const [imageUrl, setImageUrl] = useState<string | null>(() => getInitialExistingUrl());
  const [status, setStatus] = useState<CharacterImageStatus>(() =>
    getInitialExistingUrl() ? 'success' : 'idle'
  );
  const [pausedMessage, setPausedMessage] = useState<string | null>(null);
  const [showRetryConfirm, setShowRetryConfirm] = useState(false);
  const loadingLine = useRotatingLoadingLine(character.language, status === 'loading');

  const containerRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const initialUrl = getInitialExistingUrl();
    setImageUrl(initialUrl);
    if (initialUrl) {
      setStatus('success');
    }

    const unsubscribe = imageQueue.subscribe(character.id, (newStatus, url, msg) => {
      if (!isMountedRef.current) return;
      if (url && isSafeImageSource(url)) {
        setImageUrl(url);
        setStatus('success');
        setShowRetryConfirm(false);
      } else if (character.avatarUrl && isSafeImageSource(character.avatarUrl)) {
        setImageUrl(character.avatarUrl);
        setStatus('success');
      } else {
        setStatus(newStatus);
        if (newStatus === 'idle') {
          setImageUrl(null);
        }
      }
      if (msg) setPausedMessage(msg);
    });

    let observer: IntersectionObserver | null = null;
    const el = containerRef.current;

    if (!initialUrl && !isGenZStoryId(character.id) && !character.isGenZRomance) {
      if (el && typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            const isVisible = entry.isIntersecting;
            imageQueue.markVisible(character.id, isVisible);

            if (isVisible && !getInitialExistingUrl() && status === 'idle') {
              imageQueue.requestPortrait(character, customApiKey, false, false).catch(() => {});
            }
          },
          { rootMargin: '100px' }
        );
        observer.observe(el);
      } else {
        imageQueue.requestPortrait(character, customApiKey, false, false).catch(() => {});
      }
    }

    return () => {
      isMountedRef.current = false;
      unsubscribe();
      if (observer && el) {
        observer.unobserve(el);
        observer.disconnect();
      }
      imageQueue.markVisible(character.id, false);
    };
  }, [character.id, character.avatarUrl, customApiKey]);

  useEffect(() => {
    if (status !== 'loading') return;

    const timer = setTimeout(() => {
      if (isMountedRef.current && status === 'loading') {
        setStatus('failed');
      }
    }, 39000);

    return () => clearTimeout(timer);
  }, [status]);

  const handleConfirmRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowRetryConfirm(false);
    const existing = getInitialExistingUrl();
    if (existing) {
      setImageUrl(existing);
      setStatus('success');
      return;
    }
    setStatus('loading');
    setPausedMessage(null);
    imageQueue.requestPortrait(character, customApiKey, true, false).then((url) => {
      if (isMountedRef.current && url) {
        setImageUrl(url);
        setStatus('success');
      }
    });
  };

  // Dimensions aligned to 12px and 20px radii
  const sizeClasses = {
    sm: 'w-10 h-10 rounded-[12px] type-base',
    md: 'w-14 h-14 rounded-[12px] type-lg',
    lg: 'w-20 h-20 rounded-[20px] type-xl',
    xl: 'w-28 h-28 rounded-[20px] type-xl',
    cover: 'w-full h-full object-cover',
  };

  // 1. Success with Image
  if (imageUrl) {
    if (size === 'cover') {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-[#0B0B0B] ${className}`}
        >
          <img
            src={imageUrl}
            alt={character.name}
            className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
            loading="lazy"
          />
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className={`relative overflow-hidden shrink-0 border border-white/15 shadow-md bg-[#1F2126] ${sizeClasses[size]} ${className}`}
      >
        <img
          src={imageUrl}
          alt={character.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  // 2. Loading State: Skeleton Shimmer Placeholder (No Spinners)
  if (status === 'loading') {
    if (size === 'cover') {
      return (
        <div
          ref={containerRef}
          data-testid="portrait-skeleton-shimmer"
          className={`w-full h-full bg-[#1F2126] skeleton-shimmer flex flex-col items-center justify-center gap-2 ${className}`}
        >
          <div className="w-10 h-10 rounded-[12px] bg-white/[0.08]" />
          <span className="type-xs text-zinc-300 font-semibold text-center px-2 z-10">
            {loadingLine}
          </span>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        data-testid="portrait-skeleton-shimmer"
        className={`relative shrink-0 flex flex-col items-center justify-center border border-white/10 shadow-md bg-[#1F2126] skeleton-shimmer ${sizeClasses[size]} ${className}`}
      >
        <div className="w-1/2 h-1/2 rounded-[12px] bg-white/[0.08]" />
      </div>
    );
  }

  // 3. Fallback: temporary emoji placeholder for missing character image
  const isPaused = status === 'paused';
  const isFailed = status === 'failed';

  return (
    <>
      {size === 'cover' ? (
        <div
          ref={containerRef}
          className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-[#1F2126] ${className}`}
          style={{
            background: 'linear-gradient(135deg, rgba(229, 23, 63, 0.22), #1F2126)',
          }}
        >
          <div className="flex flex-col items-center gap-2 z-10">
            <span className="type-xl drop-shadow-md select-none">{character.avatarEmoji || '✨'}</span>

            {isPaused && (
              <span className="type-xs font-medium text-zinc-300 bg-black/60 px-2 py-0.5 rounded-[12px] border border-white/15">
                {pausedMessage || 'Images will continue later'}
              </span>
            )}

            {showRetry && (isFailed || isPaused) && !imageUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRetryConfirm(true);
                }}
                className="type-xs text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer transition"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className={`relative shrink-0 flex flex-col items-center justify-center font-bold text-white shadow-md border border-white/15 bg-[#1F2126] ${sizeClasses[size]} ${className}`}
          style={{
            background: 'linear-gradient(145deg, #2D0D16, #1F2126)',
          }}
        >
          <span className="select-none leading-none">
            {character.avatarType === 'initials'
              ? character.name.slice(0, 2).toUpperCase()
              : character.avatarEmoji || '✨'}
          </span>

          {showRetry && (isFailed || isPaused) && !imageUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowRetryConfirm(true);
              }}
              className="mt-0.5 type-xs font-semibold text-zinc-300 hover:text-white underline leading-none cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {showRetryConfirm && !imageUrl && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setShowRetryConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs kahani-card p-4 text-center space-y-3"
          >
            <p className="type-sm font-bold text-white">
              Abhi tasveer banayein?
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleConfirmRetry}
                className="px-4 py-1.5 rounded-[12px] glow-crimson-btn type-xs font-bold cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRetryConfirm(false);
                }}
                className="px-4 py-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 type-xs font-semibold cursor-pointer"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
