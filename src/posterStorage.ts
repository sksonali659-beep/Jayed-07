// LocalStorage caching & sequential generation queue for Kahani AI 3:4 cinematic story posters
// Strictly caches by unique story/character ID and never shares keys between items.

import { Character } from './types';
import { recordImageSuccess, recordImageFailure } from './portraitStorage';
import { isGenZStoryId } from './data/genZStories';
import { secureApiFetch } from './aiClient';

const STORAGE_KEY = 'kahani_story_posters_v2';
const LEGACY_STORAGE_KEY = 'kahani_story_posters';

// Clean up legacy tram-street cache on module load
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {}
}

type PosterListener = (storyId: string, url: string | null, status?: 'idle' | 'loading' | 'success' | 'failed') => void;
const listeners: Set<PosterListener> = new Set();
const inMemoryPosters: Record<string, string> = {};
const posterRegenSalts: Record<string, number> = {};

export function subscribeToPosterUpdates(listener: PosterListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(storyId: string, url: string | null, status?: 'idle' | 'loading' | 'success' | 'failed') {
  for (const listener of listeners) {
    try {
      listener(storyId, url, status);
    } catch {
      // Ignore listener error
    }
  }
}

/**
 * Get all cached story posters from localStorage
 */
export function getAllCachedPosters(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...inMemoryPosters };
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) {
      return { ...parsed, ...inMemoryPosters };
    }
    return { ...inMemoryPosters };
  } catch {
    return { ...inMemoryPosters };
  }
}

/**
 * Get a single cached poster by its unique story / character ID
 */
export function getCachedPoster(storyId: string): string | null {
  if (typeof window === 'undefined' || !storyId) return null;
  if (inMemoryPosters[storyId]) return inMemoryPosters[storyId];
  const all = getAllCachedPosters();
  if (all[storyId]) {
    inMemoryPosters[storyId] = all[storyId];
    return all[storyId];
  }
  return null;
}

/**
 * Delete a single generated poster from cache (used before regenerating)
 */
export function deleteCachedPoster(storyId: string): void {
  if (typeof window === 'undefined' || !storyId) return;
  delete inMemoryPosters[storyId];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        delete parsed[storyId];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
    }
  } catch {
    // Ignore storage error
  }
}

/**
 * Clear ALL app-generated posters from localStorage and memory.
 * Does NOT delete any static files in /posters or /portraits.
 */
export function clearAllGeneratedPosters(): void {
  if (typeof window === 'undefined') return;
  Object.keys(inMemoryPosters).forEach((k) => delete inMemoryPosters[k]);
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
  notifyListeners('*', null, 'idle');
}

/**
 * Compress an image data URL to 3:4 max dimensions (480x640) at 0.80 JPEG quality
 * to preserve localStorage quota and load instantaneously.
 */
export async function compressPosterImage(dataUrl: string): Promise<string> {
  if (typeof window === 'undefined') return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const targetWidth = 480;
      const targetHeight = 640;

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);

      ctx.fillStyle = '#0B0B0B';
      ctx.fillRect(0, 0, targetWidth, targetHeight);

      const imgRatio = img.width / img.height;
      const targetRatio = targetWidth / targetHeight;

      let renderWidth = targetWidth;
      let renderHeight = targetHeight;
      let offsetX = 0;
      let offsetY = 0;

      if (imgRatio > targetRatio) {
        renderWidth = targetHeight * imgRatio;
        offsetX = (targetWidth - renderWidth) / 2;
      } else {
        renderHeight = targetWidth / imgRatio;
        offsetY = (targetHeight - renderHeight) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, renderWidth, renderHeight);

      try {
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed);
      } catch {
        resolve(dataUrl);
      }
    };

    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Save a story poster in localStorage keyed strictly by its unique storyId
 */
export async function savePosterToLocalStorage(storyId: string, rawDataUrl: string): Promise<string> {
  if (typeof window === 'undefined' || !storyId) return rawDataUrl;

  try {
    const compressed = await compressPosterImage(rawDataUrl);
    inMemoryPosters[storyId] = compressed;

    const all = getAllCachedPosters();
    all[storyId] = compressed;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (quotaError) {
      const keys = Object.keys(all);
      if (keys.length > 8) {
        const trimmed: Record<string, string> = {};
        keys.slice(-8).forEach((k) => {
          trimmed[k] = all[k];
        });
        trimmed[storyId] = compressed;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        } catch {}
      }
    }

    notifyListeners(storyId, compressed, 'success');
    return compressed;
  } catch {
    return rawDataUrl;
  }
}

// ---------------------------------------------------------------------------
// Sequential Poster Queue with Cooldown
// ---------------------------------------------------------------------------

interface PosterQueueItem {
  character: Character;
  customApiKey?: string;
  forceRegenerate: boolean;
  regenSalt: number;
  resolve: (url: string | null) => void;
}

const posterQueue: PosterQueueItem[] = [];
let isProcessingPosterQueue = false;
let lastPosterCallTime = 0;
const POSTER_COOLDOWN_MS = 3200;

export function requestPosterFromQueue(
  character: Character,
  customApiKey?: string,
  forceRegenerate = false
): Promise<string | null> {
  const storyId = character.id;

  // Gen Z Romance stories (gz01-gz20) must NEVER send image generation requests
  if (isGenZStoryId(storyId) || character.isGenZRomance) {
    return Promise.resolve(null);
  }

  if (!forceRegenerate) {
    if (character.avatarUrl && character.avatarUrl.startsWith('/posters/')) {
      return Promise.resolve(character.avatarUrl);
    }
    const cached = getCachedPoster(storyId);
    if (cached) return Promise.resolve(cached);
  } else {
    deleteCachedPoster(storyId);
    posterRegenSalts[storyId] = (posterRegenSalts[storyId] || 0) + 1;
  }

  const regenSalt = posterRegenSalts[storyId] || 0;

  // Check if already queued
  const existingIdx = posterQueue.findIndex((q) => q.character.id === storyId);
  if (existingIdx !== -1 && !forceRegenerate) {
    return new Promise((resolve) => {
      const prevResolve = posterQueue[existingIdx].resolve;
      posterQueue[existingIdx].resolve = (url) => {
        prevResolve(url);
        resolve(url);
      };
    });
  }

  if (existingIdx !== -1 && forceRegenerate) {
    posterQueue.splice(existingIdx, 1);
  }

  return new Promise((resolve) => {
    const item: PosterQueueItem = {
      character,
      customApiKey,
      forceRegenerate,
      regenSalt,
      resolve,
    };

    if (forceRegenerate) {
      posterQueue.unshift(item); // Prioritize manual user regeneration
    } else {
      posterQueue.push(item);
    }

    notifyListeners(storyId, null, 'loading');
    processPosterQueue();
  });
}

async function processPosterQueue() {
  if (isProcessingPosterQueue || posterQueue.length === 0) return;
  isProcessingPosterQueue = true;

  const item = posterQueue.shift()!;
  const storyId = item.character.id;
  notifyListeners(storyId, null, 'loading');

  try {
    const now = Date.now();
    const elapsed = now - lastPosterCallTime;
    const minGap = item.forceRegenerate ? 1000 : POSTER_COOLDOWN_MS;
    if (elapsed < minGap) {
      await new Promise((r) => setTimeout(r, minGap - elapsed));
    }

    const response = await secureApiFetch('/api/story/generate-poster', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        character: item.character,
        customApiKey: item.customApiKey || '',
        regenSalt: item.regenSalt,
        isManualRetry: item.forceRegenerate,
      }),
    });

    lastPosterCallTime = Date.now();
    const data = await response.json().catch(() => null);

    if (response.ok && data?.imageUrl) {
      const savedUrl = await savePosterToLocalStorage(storyId, data.imageUrl);
      recordImageSuccess(data.modelUsed || 'pollinations-free (Flux/Sana)');
      item.resolve(savedUrl);
    } else {
      const errMsg = data?.error || `HTTP ${response.status}`;
      recordImageFailure(data?.modelUsed || 'pollinations-free (Flux/Sana)', errMsg);
      notifyListeners(storyId, null, 'failed');
      item.resolve(null);
    }
  } catch (err: any) {
    recordImageFailure('pollinations-free (Flux/Sana)', err?.message || 'Network error');
    notifyListeners(storyId, null, 'failed');
    item.resolve(null);
  } finally {
    isProcessingPosterQueue = false;
    if (posterQueue.length > 0) {
      setTimeout(() => processPosterQueue(), 100);
    }
  }
}
