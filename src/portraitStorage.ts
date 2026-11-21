// IndexedDB storage and image resizing/compression engine for Kahani AI portraits
import { toFriendlyUserError } from './utils/security';

const DB_NAME = 'kahani_portraits_db_v2';
const LEGACY_DB_NAME = 'kahani_portraits_db';
const DB_VERSION = 1;
const STORE_NAME = 'portraits';
const STATS_KEY = 'kahani_image_stats';

if (typeof window !== 'undefined' && window.indexedDB) {
  try {
    window.indexedDB.deleteDatabase(LEGACY_DB_NAME);
  } catch {}
}

export interface ImageStats {
  modelUsed: string;
  imageModelUsed?: string;
  lastError: string | null;
  lastErrorTime: string | null;
  requestsSentToday: number;
  repliesReceivedToday: number;
  errorsToday: number;
  generatedToday: number;
  failedToday: number;
  lastUpdatedDateIST: string;
  consecutiveFailures: number;
}

function getTodayIST(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatNowTimeIST(dateObj: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleTimeString();
  }
}

function notifyAIStatusUpdated(stats: ImageStats): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('kahani-ai-status-updated', { detail: stats }));
    } catch {}
  }
}

export function getImageStats(): ImageStats {
  const defaultStats: ImageStats = {
    modelUsed: 'gemini-3.8-flash',
    imageModelUsed: 'gemini-3.1-flash-lite-image',
    lastError: null,
    lastErrorTime: null,
    requestsSentToday: 0,
    repliesReceivedToday: 0,
    errorsToday: 0,
    generatedToday: 0,
    failedToday: 0,
    lastUpdatedDateIST: getTodayIST(),
    consecutiveFailures: 0,
  };

  if (typeof localStorage === 'undefined') return defaultStats;

  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaultStats;
    const parsed = JSON.parse(raw);
    const today = getTodayIST();
    if (parsed.lastUpdatedDateIST !== today) {
      return {
        ...defaultStats,
        modelUsed: parsed.modelUsed || defaultStats.modelUsed,
        imageModelUsed: parsed.imageModelUsed || defaultStats.imageModelUsed,
        lastError: parsed.lastError || null,
        lastErrorTime: parsed.lastErrorTime || null,
        consecutiveFailures: 0,
      };
    }
    return {
      ...defaultStats,
      ...parsed,
      requestsSentToday: Number(parsed.requestsSentToday) || 0,
      repliesReceivedToday: Number(parsed.repliesReceivedToday) || 0,
      errorsToday: Number(parsed.errorsToday) || 0,
    };
  } catch {
    return defaultStats;
  }
}

export function saveImageStats(stats: Partial<ImageStats>): ImageStats {
  const current = getImageStats();
  const updated: ImageStats = {
    ...current,
    ...stats,
    lastUpdatedDateIST: getTodayIST(),
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(updated));
    } catch {}
  }
  notifyAIStatusUpdated(updated);
  return updated;
}

export function recordAIRequestSent(modelName = 'gemini-3.8-flash'): ImageStats {
  const current = getImageStats();
  return saveImageStats({
    modelUsed: modelName || current.modelUsed || 'gemini-3.8-flash',
    requestsSentToday: (current.requestsSentToday || 0) + 1,
  });
}

export function recordAIReplyReceived(modelName = 'gemini-3.8-flash'): ImageStats {
  const current = getImageStats();
  return saveImageStats({
    modelUsed: modelName || current.modelUsed || 'gemini-3.8-flash',
    repliesReceivedToday: (current.repliesReceivedToday || 0) + 1,
    consecutiveFailures: 0,
  });
}

export function recordAIError(
  modelName: string,
  realErrorMessage: string,
  errorTimeStr?: string
): ImageStats {
  const current = getImageStats();
  const cleanRealError = toFriendlyUserError(realErrorMessage || 'Unknown AI error', 'Unknown AI error');
  return saveImageStats({
    modelUsed: modelName || current.modelUsed || 'gemini-3.8-flash',
    errorsToday: (current.errorsToday || 0) + 1,
    lastError: cleanRealError,
    lastErrorTime: errorTimeStr || formatNowTimeIST(),
    consecutiveFailures: (current.consecutiveFailures || 0) + 1,
  });
}

export function recordImageSuccess(modelName: string): void {
  const current = getImageStats();
  saveImageStats({
    imageModelUsed: modelName,
    generatedToday: current.generatedToday + 1,
    consecutiveFailures: 0,
  });
}

export function recordImageFailure(modelName: string, errorMessage: string): void {
  const current = getImageStats();
  const cleanRealError = toFriendlyUserError(errorMessage || 'Unknown image error', 'Unknown image error');
  saveImageStats({
    modelUsed: modelName || current.modelUsed,
    imageModelUsed: modelName,
    failedToday: current.failedToday + 1,
    errorsToday: (current.errorsToday || 0) + 1,
    lastError: cleanRealError,
    lastErrorTime: formatNowTimeIST(),
    consecutiveFailures: (current.consecutiveFailures || 0) + 1,
  });
}

export function resetConsecutiveFailures(): void {
  saveImageStats({ consecutiveFailures: 0 });
}

export function shortenErrorMessage(raw: string): string {
  if (!raw) return 'Unknown generation error';

  // Check for common quota / plan errors
  if (/cooldown active|1 image every 45s|402/i.test(raw)) {
    return 'Free cooldown active (1 image / 45s per IP). Please wait or retry.';
  }
  if (/limit:\s*0|requests per day limit exceeded on Free Tier/i.test(raw)) {
    return 'Free tier daily limit is 0 for image output. Add custom API key in Settings.';
  }
  if (/429|quota|RESOURCE_EXHAUSTED/i.test(raw)) {
    return 'Rate limit or quota exhausted. Please try again in a few moments.';
  }
  if (/503|overloaded/i.test(raw)) {
    return 'Gemini service is momentarily overloaded. Retrying later.';
  }
  if (/SAFETY|blocked/i.test(raw)) {
    return 'Generation paused by safety filter.';
  }
  if (/404|NOT_FOUND|model/i.test(raw)) {
    return 'Requested image model not found or unsupported.';
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(raw)) {
    return 'Invalid or insufficient API key permissions.';
  }

  // Shorten generic string to 90 chars max
  const clean = raw.replace(/[\r\n\t]+/g, ' ').trim();
  return clean.length > 90 ? clean.slice(0, 87) + '...' : clean;
}

// ---------------- IndexedDB Implementation ----------------

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB not supported'));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

/**
 * Resizes an image data URL to max 512x512 and compresses it as JPEG.
 */
export async function resizeAndCompressImage(dataUrl: string, maxDim: number = 512, quality: number = 0.82): Promise<string> {
  if (typeof window === 'undefined') return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      let { width, height } = img;
      if (width <= 0 || height <= 0) {
        return resolve(dataUrl);
      }

      // Compute scaled dimensions keeping aspect ratio
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);

      // Fill dark background for transparent PNG converted to JPEG
      ctx.fillStyle = '#12121E';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      try {
        const compressed = canvas.toDataURL('image/jpeg', quality);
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
 * Store portrait in IndexedDB after compressing
 */
export async function storePortraitInDB(characterId: string, rawDataUrl: string): Promise<string> {
  try {
    const compressed = await resizeAndCompressImage(rawDataUrl, 512, 0.82);
    const db = await getDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      const record = {
        id: characterId,
        dataUrl: compressed,
        timestamp: Date.now(),
        sizeBytes: compressed.length,
      };

      const putReq = store.put(record);
      putReq.onsuccess = () => resolve(compressed);
      putReq.onerror = () => reject(putReq.error);
    });
  } catch {
    return rawDataUrl;
  }
}

/**
 * Get portrait from IndexedDB
 */
export async function getPortraitFromDB(characterId: string): Promise<string | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(characterId);

      req.onsuccess = () => {
        if (req.result && req.result.dataUrl) {
          resolve(req.result.dataUrl);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Get all stored portraits for fast in-memory map
 */
export async function getAllPortraitsFromDB(): Promise<Record<string, string>> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const result: Record<string, string> = {};
        for (const item of req.result || []) {
          if (item.id && item.dataUrl) {
            result[item.id] = item.dataUrl;
          }
        }
        resolve(result);
      };
      req.onerror = () => resolve({});
    });
  } catch {
    return {};
  }
}

/**
 * Delete a single portrait from IndexedDB by character ID
 */
export async function deletePortraitFromDB(characterId: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(characterId);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // Ignore errors
  }
}

/**
 * Clear ALL app-generated portraits from IndexedDB.
 * Does NOT delete any static files in /portraits or /posters.
 */
export async function clearAllGeneratedPortraitsFromDB(): Promise<void> {
  try {
    const db = await getDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // Ignore clear error
  }
}

/**
 * Compute total storage used in IndexedDB + localStorage posters
 */
export async function getStorageUsage(): Promise<{ bytes: number; formatted: string; count: number }> {
  try {
    let posterBytes = 0;
    let posterCount = 0;
    if (typeof window !== 'undefined') {
      try {
        const rawPosters = localStorage.getItem('kahani_story_posters_v2');
        if (rawPosters) {
          posterBytes = rawPosters.length;
          const parsed = JSON.parse(rawPosters);
          posterCount = parsed && typeof parsed === 'object' ? Object.keys(parsed).length : 0;
        }
      } catch {}
    }

    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const items = req.result || [];
        let totalBytes = posterBytes;
        for (const it of items) {
          totalBytes += it.sizeBytes || (it.dataUrl ? it.dataUrl.length : 0);
        }

        let formatted = '0 KB';
        if (totalBytes > 1024 * 1024) {
          formatted = (totalBytes / (1024 * 1024)).toFixed(1) + ' MB';
        } else if (totalBytes > 0) {
          formatted = Math.max(1, Math.round(totalBytes / 1024)) + ' KB';
        }

        resolve({ bytes: totalBytes, formatted, count: items.length + posterCount });
      };
      req.onerror = () => resolve({ bytes: posterBytes, formatted: '0 KB', count: posterCount });
    });
  } catch {
    return { bytes: 0, formatted: '0 KB', count: 0 };
  }
}

/**
 * Clean up any legacy localStorage portrait keys
 */
export async function migrateLocalStorageToIndexedDB(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('kahani_character_portraits');
  } catch {}
}
