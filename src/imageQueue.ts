// Sequential Image Generation Queue with Visibility Filtering & Circuit Breaker

import { Character } from './types';
import { isGenZStoryId } from './data/genZStories';
import { secureApiFetch } from './aiClient';
import {
  getPortraitFromDB,
  storePortraitInDB,
  deletePortraitFromDB,
  clearAllGeneratedPortraitsFromDB,
  recordImageSuccess,
  recordImageFailure,
  getImageStats,
  resetConsecutiveFailures,
} from './portraitStorage';

export type CharacterImageStatus = 'idle' | 'loading' | 'success' | 'failed' | 'paused';

interface QueueItem {
  character: Character;
  customApiKey?: string;
  isManualRetry?: boolean;
  regenSalt?: number;
  addedAt: number;
  resolve: (url: string | null) => void;
  reject: (err: any) => void;
}

type StatusListener = (status: CharacterImageStatus, url: string | null, message?: string) => void;

class ImageQueueManager {
  private queue: QueueItem[] = [];
  private activeItem: QueueItem | null = null;
  private visibleCharacterIds = new Set<string>();
  private statusListeners = new Map<string, Set<StatusListener>>();
  private inMemoryCache = new Map<string, string>();
  private failedCharacterIds = new Set<string>();
  private regenSalts = new Map<string, number>();
  private lastRequestTime = 0;
  private isProcessing = false;
  private readonly MIN_GAP_MS = 3000; // At least 3 seconds between requests
  private readonly MAX_SPINNER_MS = 38000; // Spinner must never run for more than 40s (cap at 38s)

  constructor() {
    getImageStats();
  }

  public subscribe(characterId: string, listener: StatusListener): () => void {
    if (!this.statusListeners.has(characterId)) {
      this.statusListeners.set(characterId, new Set());
    }
    this.statusListeners.get(characterId)!.add(listener);

    // Initial state check
    if (this.inMemoryCache.has(characterId)) {
      listener('success', this.inMemoryCache.get(characterId)!);
    } else if (this.activeItem?.character.id === characterId) {
      listener('loading', null);
    } else if (this.isCircuitBroken()) {
      listener('paused', null, 'Images will continue later');
    } else if (this.failedCharacterIds.has(characterId)) {
      listener('failed', null);
    }

    return () => {
      const set = this.statusListeners.get(characterId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) this.statusListeners.delete(characterId);
      }
    };
  }

  private notify(characterId: string, status: CharacterImageStatus, url: string | null, message?: string) {
    const listeners = this.statusListeners.get(characterId);
    if (listeners) {
      listeners.forEach((fn) => fn(status, url, message));
    }
  }

  public markVisible(characterId: string, isVisible: boolean) {
    if (isVisible) {
      this.visibleCharacterIds.add(characterId);
      this.processQueue();
    } else {
      this.visibleCharacterIds.delete(characterId);
    }
  }

  public isCircuitBroken(): boolean {
    const stats = getImageStats();
    return stats.consecutiveFailures >= 3;
  }

  public resetCircuitBreaker() {
    resetConsecutiveFailures();
    this.failedCharacterIds.clear();
    this.statusListeners.forEach((_, charId) => {
      if (!this.inMemoryCache.has(charId)) {
        this.notify(charId, 'idle', null);
      }
    });
    this.processQueue();
  }

  /**
   * Sets a user-uploaded custom photo for a character so it is immediately displayed and never overwritten.
   */
  public async setCustomPortrait(characterId: string, dataUrl: string): Promise<void> {
    const storedUrl = await storePortraitInDB(characterId, dataUrl);
    this.inMemoryCache.set(characterId, storedUrl);
    this.failedCharacterIds.delete(characterId);
    this.notify(characterId, 'success', storedUrl);
  }

  /**
   * Clears all app-generated portraits from memory and IndexedDB.
   * Does not delete any static files in /portraits or /posters.
   */
  public async clearAllGeneratedPortraits(): Promise<void> {
    this.inMemoryCache.clear();
    this.failedCharacterIds.clear();
    resetConsecutiveFailures();
    await clearAllGeneratedPortraitsFromDB();

    this.statusListeners.forEach((_, charId) => {
      this.notify(charId, 'idle', null);
    });
  }

  public async requestPortrait(
    character: Character,
    customApiKey?: string,
    isManualRetry = false,
    forceRegenerate = false
  ): Promise<string | null> {
    const id = character.id;

    // Gen Z Romance stories (gz01-gz20) must NEVER send image generation requests
    if (isGenZStoryId(id) || character.isGenZRomance) {
      return null;
    }

    if (forceRegenerate) {
      this.inMemoryCache.delete(id);
      await deletePortraitFromDB(id);
      const nextSalt = (this.regenSalts.get(id) || 0) + 1;
      this.regenSalts.set(id, nextSalt);
      this.failedCharacterIds.delete(id);
      resetConsecutiveFailures();
      this.notify(id, 'loading', null);
    } else {
      // 0. Check static / custom uploaded photo
      if (character.avatarUrl) {
        this.inMemoryCache.set(id, character.avatarUrl);
        this.notify(id, 'success', character.avatarUrl);
        return character.avatarUrl;
      }

      // 1. Check in-memory cache
      if (this.inMemoryCache.has(id)) {
        return this.inMemoryCache.get(id)!;
      }

      // 2. Check IndexedDB
      const fromDB = await getPortraitFromDB(id);
      if (fromDB) {
        this.inMemoryCache.set(id, fromDB);
        this.notify(id, 'success', fromDB);
        return fromDB;
      }
    }

    // If manual retry, reset failure state for this character
    if (isManualRetry) {
      this.failedCharacterIds.delete(id);
      if (this.isCircuitBroken()) {
        resetConsecutiveFailures();
      }
    }

    // If circuit breaker is tripped and not a manual retry, stop immediately
    if (this.isCircuitBroken() && !isManualRetry && !forceRegenerate) {
      this.notify(id, 'paused', null, 'Images will continue later');
      return null;
    }

    // If already in queue
    const existingIndex = this.queue.findIndex((q) => q.character.id === id);
    if (existingIndex !== -1) {
      const existing = this.queue[existingIndex];
      if (forceRegenerate) {
        existing.isManualRetry = true;
        existing.regenSalt = this.regenSalts.get(id) || 1;
        // Move to front of queue
        this.queue.splice(existingIndex, 1);
        this.queue.unshift(existing);
      }
      return new Promise((resolve) => {
        const origResolve = existing.resolve;
        existing.resolve = (val) => {
          origResolve(val);
          resolve(val);
        };
      });
    }

    // If currently active and not force regenerating
    if (this.activeItem?.character.id === id && !forceRegenerate) {
      return new Promise((resolve) => {
        const origResolve = this.activeItem!.resolve;
        this.activeItem!.resolve = (val) => {
          origResolve(val);
          resolve(val);
        };
      });
    }

    const currentSalt = this.regenSalts.get(id) || 0;

    return new Promise((resolve, reject) => {
      const queueItem: QueueItem = {
        character,
        customApiKey,
        isManualRetry: isManualRetry || forceRegenerate,
        regenSalt: currentSalt,
        addedAt: Date.now(),
        resolve,
        reject,
      };

      if (forceRegenerate || isManualRetry) {
        this.queue.unshift(queueItem);
      } else {
        this.queue.push(queueItem);
      }

      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isProcessing || this.activeItem) return;
    if (this.queue.length === 0) return;

    if (this.isCircuitBroken() && !this.queue[0]?.isManualRetry) {
      while (this.queue.length > 0) {
        const item = this.queue.shift()!;
        this.notify(item.character.id, 'paused', null, 'Images will continue later');
        item.resolve(null);
      }
      return;
    }

    // Prioritize manual retries or visible characters
    let index = this.queue.findIndex((item) => item.isManualRetry);
    if (index === -1) {
      index = this.queue.findIndex(
        (item) => this.visibleCharacterIds.has(item.character.id) || this.queue.length === 1
      );
    }

    if (index === -1) {
      return;
    }

    const item = this.queue.splice(index, 1)[0];
    this.activeItem = item;
    this.isProcessing = true;

    const charId = item.character.id;
    this.notify(charId, 'loading', null);

    try {
      const now = Date.now();
      const elapsed = now - this.lastRequestTime;
      if (elapsed < this.MIN_GAP_MS) {
        await new Promise((r) => setTimeout(r, this.MIN_GAP_MS - elapsed));
      }

      const url = await this.executePortraitGenerationWithTimeout(
        item.character,
        item.customApiKey,
        item.isManualRetry,
        item.regenSalt || 0
      );
      this.lastRequestTime = Date.now();

      if (url) {
        this.inMemoryCache.set(charId, url);
        this.notify(charId, 'success', url);
        item.resolve(url);
      } else {
        this.failedCharacterIds.add(charId);
        if (this.isCircuitBroken()) {
          this.notify(charId, 'paused', null, 'Images will continue later');
        } else {
          this.notify(charId, 'failed', null);
        }
        item.resolve(null);
      }
    } catch (err: any) {
      this.failedCharacterIds.add(charId);
      this.notify(charId, 'failed', null);
      item.resolve(null);
    } finally {
      this.activeItem = null;
      this.isProcessing = false;

      setTimeout(() => this.processQueue(), 50);
    }
  }

  private async executePortraitGenerationWithTimeout(
    character: Character,
    customApiKey?: string,
    isManualRetry?: boolean,
    regenSalt = 0
  ): Promise<string | null> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, this.MAX_SPINNER_MS);

    try {
      const res = await secureApiFetch('/api/character/generate-portrait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character,
          customApiKey,
          isManualRetry: Boolean(isManualRetry),
          regenSalt,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);

      if (res.ok && data?.imageUrl) {
        const storedUrl = await storePortraitInDB(character.id, data.imageUrl);
        recordImageSuccess(data.modelUsed || 'gemini-3.1-flash-lite-image');
        return storedUrl;
      }

      const errorMsg = data?.error || data?.rawDetails || `HTTP ${res.status}`;
      recordImageFailure(data?.modelUsed || 'gemini-3.1-flash-lite-image', errorMsg);
      return null;
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isTimeout = err?.name === 'AbortError';
      const msg = isTimeout ? 'Generation timed out after 38 seconds' : err?.message || 'Network error';
      recordImageFailure('gemini-3.1-flash-lite-image', msg);
      return null;
    }
  }
}

export const imageQueue = new ImageQueueManager();
