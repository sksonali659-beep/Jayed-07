import { AppLanguage, Character, Conversation, DailyMission, Scene, UserProfile, UserProgress, WalletTransaction } from './types';
import { ALL_BADGES } from './badges';
import { storePortraitInDB, getPortraitFromDB, clearAllGeneratedPortraitsFromDB } from './portraitStorage';
import { triggerConfetti } from './utils/confetti';
import { playSuccessSound } from './soundEngine';
import {
  sanitizeName,
  sanitizeTagline,
  sanitizeBio,
  sanitizeChatMessage,
  sanitizeReportReason,
  stripControlChars,
  isSafeImageSource,
  saveUserGeminiKey,
  removeUserGeminiKey,
  clearLocalSessionData,
} from './utils/security';

const PROFILE_KEY = 'kahani_user_profile';
const CONVERSATIONS_KEY = 'kahani_conversations';
const CUSTOM_CHARS_KEY = 'kahani_custom_characters';
const FAVORITES_KEY = 'kahani_favorites';
const FOLLOWS_KEY = 'kahani_follows';
const PINNED_CONVS_KEY = 'kahani_pinned_conversations';
const FAVORITE_MSGS_KEY = 'kahani_favorite_messages';
const REPORTS_KEY = 'kahani_reports';
const WALLET_TXS_KEY = 'kahani_wallet_txs';
const PROGRESS_KEY = 'kahani_user_progress';
const DAILY_MISSIONS_KEY = 'kahani_daily_missions';

export const PRESET_SCENES: Scene[] = [
  {
    id: 'cafe',
    name: 'College Street Cafe (Kolkata)',
    emoji: '☕',
    description: 'Adda over clay-cup bharer cha among vintage bookstalls and historic colleges in North Kolkata.',
  },
  {
    id: 'chai_tapri',
    name: 'Corner Chai Tapri & Campus',
    emoji: '🫖',
    description: 'Steaming cutting chai, bun maska, and lively conversation under the roadside banyan tree.',
  },
  {
    id: 'rainy_night',
    name: 'Rainy Victoria Memorial & Night',
    emoji: '🌧️',
    description: 'Cool monsoon drizzle across Victoria Memorial gardens with Howrah Bridge gleaming in the rain.',
  },
  {
    id: 'college',
    name: 'College Campus & Hostel Adda',
    emoji: '🎓',
    description: 'Lively campus stairs, canteen samosas and cha, debating exams, startup ideas, and cinema.',
  },
  {
    id: 'train_journey',
    name: 'Darjeeling Toy Train & Local Metro',
    emoji: '🚂',
    description: 'Steaming through misty tea gardens towards Kanchenjunga or rocking along a bustling city metro train.',
  },
  {
    id: 'tram',
    name: 'Heritage Kolkata Tram',
    emoji: '🚋',
    description: 'Swaying gently through vintage streets, ringing bells past shaded lanes of Shyambazar.',
  },
  {
    id: 'durga_pujo',
    name: 'Durga Pujo & Festival Pandal',
    emoji: '🪔',
    description: 'Vibrant dhunuchi naach, rhythmic dhaak beats, and radiant pandal lights in full celebration.',
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans River Cruise',
    emoji: '🌿',
    description: 'Cruising silent tidal waterways beneath dense mangrove canopies under a golden sunset.',
  },
  {
    id: 'custom',
    name: 'Custom Setting',
    emoji: '✍️',
    description: 'A special setting created by you in Bengal, Delhi, Mumbai, Bengaluru, or beyond.',
  },
];

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  avatar: '✨',
  isAdult: false,
  showAllStories: false,
  preferredLanguage: 'Bengali', // Default Bengali as required
  theme: 'dark',
  coins: 500, // Starts with 500 coins as required
  streak: 1,
  lastClaimDate: '',
  onboardingCompleted: false,
  ttsVoiceEnabled: false,
  speechRate: 1.0,
  currentMood: 'Happy',
  followedCharacterIds: [],
  pinnedConversationIds: [],
  favoriteMessageIds: [],
  soundEnabled: true,
  vibrationEnabled: true,
  reducedMotion: false,
  notificationsEnabled: true,
  fontSize: 'medium',
  autoStorySpeed: 'normal',
  autoStoryMaxParts: 10,
  userId: 'KHN-7A89F2',
  joinedDate: 'Nov 2026',
  subscriptionModeEnabled: false,
};

export const DEFAULT_PROGRESS: UserProgress = {
  coins: 500,
  xp: 0,
  level: 1,
  streakCount: 1,
  lastStreakClaimIST: '',
  streakRestoredCount: 0,
  lastSpinTimestamp: 0,
  unlockedBadgeIds: [],
  stats: {
    quizzesWon: 0,
    quizzesPlayed: 0,
    riddlesSolved: 0,
    wordChainBest: 0,
    twoTruthsWon: 0,
    chatsStarted: 0,
    messagesSent: 0,
    storiesPlayed: 0,
    spinsCompleted: 0,
    totalCoinsEarned: 500,
    maxStreak: 1,
  },
};

// Asia/Kolkata (IST) Date string YYYY-MM-DD
export function getKolkataDateString(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch (e) {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}

// 12-Hour format in Asia/Kolkata (IST)
export function formatTime12Hour(timestamp: number): string {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(timestamp));
  } catch (e) {
    return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  }
}

export function getStoredProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsedObj = JSON.parse(raw);
    // Migrate any legacy customApiKey out of profile localStorage into sessionStorage
    if (typeof parsedObj.customApiKey === 'string' && parsedObj.customApiKey.trim()) {
      saveUserGeminiKey(parsedObj.customApiKey.trim(), false);
      delete parsedObj.customApiKey;
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(parsedObj));
      } catch {}
    }
    const parsed: UserProfile = {
      ...DEFAULT_PROFILE,
      ...parsedObj,
      name: sanitizeName(parsedObj.name ?? DEFAULT_PROFILE.name),
    };
    delete (parsed as any).customApiKey;
    let needsSave = false;
    if (!parsed.userId) {
      parsed.userId = 'KHN-' + Math.random().toString(36).substring(2, 8).toUpperCase();
      needsSave = true;
    }
    if (!parsed.joinedDate) {
      parsed.joinedDate = 'Nov 2026';
      needsSave = true;
    }
    if (needsSave) {
      saveStoredProfile(parsed);
    }
    return parsed;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export const getProfile = getStoredProfile;

export function saveStoredProfile(profile: UserProfile): void {
  try {
    const safeCopy: Record<string, any> = {
      ...profile,
      name: sanitizeName(profile.name),
    };
    if (typeof safeCopy.customApiKey === 'string' && safeCopy.customApiKey.trim()) {
      saveUserGeminiKey(safeCopy.customApiKey.trim(), false);
    }
    delete safeCopy.customApiKey;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(safeCopy));
  } catch {
    // Ignore storage write error
  }
}

// ----------------------------------------------------
// WALLET & PROGRESS MANAGEMENT
// ----------------------------------------------------

export function getStoredWalletTxs(): WalletTransaction[] {
  try {
    const raw = localStorage.getItem(WALLET_TXS_KEY);
    if (!raw) {
      // Create initial starting balance record
      const initial: WalletTransaction[] = [
        {
          id: 'tx_init',
          amount: 500,
          type: 'store_free',
          description: 'Welcome Gift Balance',
          timestamp: Date.now(),
        },
      ];
      localStorage.setItem(WALLET_TXS_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

export function addWalletTx(amount: number, type: WalletTransaction['type'], description: string): void {
  try {
    const txs = getStoredWalletTxs();
    const newTx: WalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount,
      type,
      description,
      timestamp: Date.now(),
    };
    txs.unshift(newTx);
    localStorage.setItem(WALLET_TXS_KEY, JSON.stringify(txs.slice(0, 50))); // Keep last 50 transactions
  } catch {
    // Ignore storage write error
  }
}

export function getStoredProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const profile = getStoredProfile();
    if (!raw) {
      const p = { ...DEFAULT_PROGRESS, coins: profile.coins };
      saveStoredProgress(p);
      return p;
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      coins: profile.coins, // Keep synced with profile coins
      stats: { ...DEFAULT_PROGRESS.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveStoredProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    const profile = getStoredProfile();
    if (profile.coins !== progress.coins || profile.streak !== progress.streakCount) {
      saveStoredProfile({ ...profile, coins: progress.coins, streak: progress.streakCount });
    }
  } catch {
    // Ignore storage write error
  }
}

// XP to Level calculation (Level 1 to 50)
export function calculateLevel(xp: number): number {
  return Math.min(50, Math.floor(xp / 100) + 1);
}

export function addXPAndCoins(
  xpAdded: number,
  coinsAdded: number,
  txType: WalletTransaction['type'],
  description: string
): { updatedProgress: UserProgress; levelUp: boolean; newBadges: string[] } {
  const p = getStoredProgress();
  const oldLevel = p.level;

  const newCoins = p.coins + coinsAdded;
  const newXP = p.xp + xpAdded;
  const newLevel = calculateLevel(newXP);
  const levelUp = newLevel > oldLevel;

  if (coinsAdded > 0) {
    addWalletTx(coinsAdded, txType, description);
  }

  const newTotalEarned = p.stats.totalCoinsEarned + Math.max(0, coinsAdded);

  const updatedStats = {
    ...p.stats,
    totalCoinsEarned: newTotalEarned,
  };

  let updatedProgress: UserProgress = {
    ...p,
    coins: newCoins,
    xp: newXP,
    level: newLevel,
    stats: updatedStats,
  };

  // Check and unlock badges
  const newBadges = checkAndUnlockBadges(updatedProgress);
  if (newBadges.length > 0) {
    updatedProgress = getStoredProgress();
  } else {
    saveStoredProgress(updatedProgress);
  }

  if (levelUp) {
    try {
      playSuccessSound();
      triggerConfetti();
    } catch {
      // ignore in test env
    }
  }

  return { updatedProgress, levelUp, newBadges };
}

export function checkAndUnlockBadges(progress: UserProgress): string[] {
  const currentUnlocked = new Set(progress.unlockedBadgeIds || []);
  const newlyUnlocked: string[] = [];

  const { stats, streakCount, level, coins } = progress;

  const checkMap: Record<string, boolean> = {
    first_chat: stats.chatsStarted >= 1,
    streak_7: streakCount >= 7,
    story_creator: stats.storiesPlayed >= 3,
    night_owl: false, // Updated on night chat message
    quiz_master: stats.quizzesWon >= 5,
    riddle_solver: stats.riddlesSolved >= 5,
    word_smith: stats.wordChainBest >= 10,
    wheel_spinner: stats.spinsCompleted >= 5,
    high_roller: coins >= 1000 || stats.totalCoinsEarned >= 1000,
    social_butterfly: getFollowedCharacters().length >= 5,
    bengal_connoisseur: false, // Tracked separately
    level_10_hero: level >= 10,
  };

  ALL_BADGES.forEach((b) => {
    if (!currentUnlocked.has(b.id) && checkMap[b.id]) {
      currentUnlocked.add(b.id);
      newlyUnlocked.push(b.id);
    }
  });

  if (newlyUnlocked.length > 0) {
    const updated = {
      ...progress,
      unlockedBadgeIds: Array.from(currentUnlocked),
    };
    saveStoredProgress(updated);
  }

  return newlyUnlocked;
}

// Legacy daily reward compatibility wrapper
export function checkDailyRewardStatus(profile: UserProfile): {
  canClaim: boolean;
  isConsecutive: boolean;
  todayStr: string;
} {
  const todayStr = getKolkataDateString();
  const info = getDailyStreakInfo();
  const canClaim = info.canClaim && profile.lastClaimDate !== todayStr;
  return {
    canClaim,
    isConsecutive: !info.isBroken,
    todayStr: info.todayIST || todayStr,
  };
}

export function claimDailyReward(profile: UserProfile): { updatedProfile: UserProfile; coinsAdded: number } {
  const { updatedProgress, coinsEarned } = claimDailyStreak();
  const updatedProfile: UserProfile = {
    ...profile,
    coins: updatedProgress.coins,
    streak: updatedProgress.streakCount,
  };
  saveStoredProfile(updatedProfile);
  return { updatedProfile, coinsAdded: coinsEarned };
}

// Default Config Object for Streak Rewards & Cycle (easy to change in one place)
export interface DailyStreakConfig {
  cycleLength: number;
  rewards: number[];
  bonusDay: number;
  supportEmail: string;
  rateAppLink: string;
}

export const DAILY_STREAK_CONFIG: DailyStreakConfig = {
  cycleLength: 7,
  rewards: [20, 30, 40, 50, 60, 70, 100],
  bonusDay: 7,
  supportEmail: 'support@kahaniai.app',
  rateAppLink: 'https://kahaniai.app',
};

export const STREAK_REWARDS = DAILY_STREAK_CONFIG.rewards; // Day 1 to Day 7 rewards

export function applyRemoteStreakConfig(rewards?: number[], supportLink?: string): void {
  if (Array.isArray(rewards) && rewards.length === 7 && rewards.every((n) => typeof n === 'number' && n > 0)) {
    for (let i = 0; i < 7; i++) {
      DAILY_STREAK_CONFIG.rewards[i] = rewards[i];
    }
  }
  if (typeof supportLink === 'string' && supportLink.trim().length > 0) {
    const clean = supportLink.trim().replace(/^mailto:/i, '');
    DAILY_STREAK_CONFIG.supportEmail = clean;
  }
}

const DAILY_AI_USAGE_KEY = 'kahani_daily_ai_usage_v1';

export function getDailyAiUsageCount(): number {
  try {
    const raw = localStorage.getItem(DAILY_AI_USAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    const todayIST = getKolkataDateString();
    if (parsed.date !== todayIST) return 0;
    return typeof parsed.count === 'number' ? parsed.count : 0;
  } catch {
    return 0;
  }
}

export function incrementDailyAiUsageCount(): number {
  try {
    const todayIST = getKolkataDateString();
    const nextCount = getDailyAiUsageCount() + 1;
    localStorage.setItem(DAILY_AI_USAGE_KEY, JSON.stringify({ date: todayIST, count: nextCount }));
    return nextCount;
  } catch {
    return 1;
  }
}

// Live seconds until midnight in Asia/Kolkata (IST)
export function getSecondsUntilKolkataMidnight(): number {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const second = parseInt(parts.find((p) => p.type === 'second')?.value || '0', 10);

    const elapsedSeconds = hour * 3600 + minute * 60 + second;
    return Math.max(0, 86400 - elapsedSeconds);
  } catch (e) {
    return 3600;
  }
}

export function formatCountdownHMS(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${h}h : ${String(m).padStart(2, '0')}m`;
}

export function getDailyStreakInfo(): {
  canClaim: boolean;
  isBroken: boolean;
  streakCount: number;
  todayIST: string;
  nextRewardCoins: number;
  cycleDayNumber: number; // 1 to 7
} {
  const progress = getStoredProgress();
  const todayIST = getKolkataDateString();
  const lastClaim = progress.lastStreakClaimIST;
  const cycle = DAILY_STREAK_CONFIG.cycleLength;

  if (!lastClaim) {
    return {
      canClaim: true,
      isBroken: false,
      streakCount: progress.streakCount || 0,
      todayIST,
      nextRewardCoins: DAILY_STREAK_CONFIG.rewards[0],
      cycleDayNumber: 1,
    };
  }

  if (lastClaim === todayIST) {
    const claimedCycleDay = ((progress.streakCount - 1) % cycle) + 1;
    return {
      canClaim: false,
      isBroken: false,
      streakCount: progress.streakCount,
      todayIST,
      nextRewardCoins: DAILY_STREAK_CONFIG.rewards[progress.streakCount % cycle],
      cycleDayNumber: claimedCycleDay,
    };
  }

  const todayTime = new Date(`${todayIST}T00:00:00Z`).getTime();
  const lastTime = new Date(`${lastClaim}T00:00:00Z`).getTime();
  const diffDays = Math.round(Math.abs(todayTime - lastTime) / (1000 * 60 * 60 * 24));

  if (diffDays === 1) {
    const todayCycleDay = (progress.streakCount % cycle) + 1;
    return {
      canClaim: true,
      isBroken: false,
      streakCount: progress.streakCount,
      todayIST,
      nextRewardCoins: DAILY_STREAK_CONFIG.rewards[progress.streakCount % cycle],
      cycleDayNumber: todayCycleDay,
    };
  }

  // Missed more than 1 day => Streak Broken!
  return {
    canClaim: true,
    isBroken: true,
    streakCount: progress.streakCount,
    todayIST,
    nextRewardCoins: DAILY_STREAK_CONFIG.rewards[0],
    cycleDayNumber: 1,
  };
}

export function claimDailyStreak(): { updatedProgress: UserProgress; coinsEarned: number } {
  const info = getDailyStreakInfo();
  if (!info.canClaim) {
    return { updatedProgress: getStoredProgress(), coinsEarned: 0 };
  }

  const progress = getStoredProgress();
  const newStreakCount = info.isBroken ? 1 : progress.streakCount + 1;
  const cycleIndex = (newStreakCount - 1) % DAILY_STREAK_CONFIG.cycleLength;
  const rewardCoins = DAILY_STREAK_CONFIG.rewards[cycleIndex];

  const maxStreak = Math.max(progress.stats.maxStreak || 1, newStreakCount);

  const updatedProgress: UserProgress = {
    ...progress,
    streakCount: newStreakCount,
    lastStreakClaimIST: info.todayIST,
    stats: {
      ...progress.stats,
      maxStreak,
    },
  };

  saveStoredProgress(updatedProgress);
  addXPAndCoins(30, rewardCoins, 'streak', `Day ${newStreakCount} Daily Streak Reward`);

  return { updatedProgress: getStoredProgress(), coinsEarned: rewardCoins };
}

export function restoreBrokenStreak(): UserProgress {
  const progress = getStoredProgress();
  const todayIST = getKolkataDateString();

  const restored: UserProgress = {
    ...progress,
    lastStreakClaimIST: todayIST,
    streakRestoredCount: (progress.streakRestoredCount || 0) + 1,
  };

  saveStoredProgress(restored);
  addWalletTx(0, 'streak_restore', 'Free Streak Restoration Claimed');
  return restored;
}

// ----------------------------------------------------
// 4-HOUR SPIN WHEEL
// ----------------------------------------------------

export const SPIN_WHEEL_FOUR_HOURS = 4 * 60 * 60 * 1000; // 4 hours in ms

export function getSpinWheelStatus(): { canSpin: boolean; msRemaining: number } {
  const progress = getStoredProgress();
  const now = Date.now();
  const diff = now - (progress.lastSpinTimestamp || 0);

  if (diff >= SPIN_WHEEL_FOUR_HOURS) {
    return { canSpin: true, msRemaining: 0 };
  }
  return { canSpin: false, msRemaining: SPIN_WHEEL_FOUR_HOURS - diff };
}

export function recordSpinWheelResult(prizeCoins: number): UserProgress {
  const progress = getStoredProgress();
  const updated: UserProgress = {
    ...progress,
    lastSpinTimestamp: Date.now(),
    stats: {
      ...progress.stats,
      spinsCompleted: (progress.stats.spinsCompleted || 0) + 1,
    },
  };

  saveStoredProgress(updated);
  addXPAndCoins(20, prizeCoins, 'spin', `Spin Wheel Prize (+${prizeCoins} Coins)`);
  updateMissionProgress('spin', 1);

  return getStoredProgress();
}

// ----------------------------------------------------
// DAILY MISSIONS ENGINE (IST midnight reset)
// ----------------------------------------------------

export function generateDailyMissions(): DailyMission[] {
  const todayIST = getKolkataDateString();
  return [
    {
      id: `m1_${todayIST}`,
      title: 'Chat with 2 characters',
      description: 'Start or continue conversations with 2 characters today',
      rewardCoins: 30,
      rewardXP: 25,
      targetCount: 2,
      currentCount: 0,
      claimed: false,
      category: 'chat',
    },
    {
      id: `m2_${todayIST}`,
      title: 'Send 10 messages',
      description: 'Send 10 messages across any character conversations',
      rewardCoins: 50,
      rewardXP: 40,
      targetCount: 10,
      currentCount: 0,
      claimed: false,
      category: 'chat',
    },
    {
      id: `m3_${todayIST}`,
      title: 'Try a scene',
      description: 'Switch or select a setting scene (e.g. Cafe, Tram, Metro)',
      rewardCoins: 25,
      rewardXP: 20,
      targetCount: 1,
      currentCount: 0,
      claimed: false,
      category: 'scene',
    },
  ];
}

export function getDailyMissions(): DailyMission[] {
  try {
    const raw = localStorage.getItem(DAILY_MISSIONS_KEY);
    const todayIST = getKolkataDateString();

    if (!raw) {
      const missions = generateDailyMissions();
      localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify({ date: todayIST, missions }));
      return missions;
    }

    const parsed = JSON.parse(raw);
    if (parsed.date !== todayIST) {
      const missions = generateDailyMissions();
      localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify({ date: todayIST, missions }));
      return missions;
    }

    return parsed.missions || [];
  } catch (e) {
    return generateDailyMissions();
  }
}

export function updateMissionProgress(category: DailyMission['category'], amount = 1): void {
  try {
    const missions = getDailyMissions();
    let updated = false;

    missions.forEach((m) => {
      if (m.category === category && !m.claimed) {
        m.currentCount = Math.min(m.targetCount, m.currentCount + amount);
        updated = true;
      }
    });

    if (updated) {
      const todayIST = getKolkataDateString();
      localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify({ date: todayIST, missions }));
    }
  } catch {
    // Ignore storage write error
  }
}

export function claimDailyMission(missionId: string): { updatedMissions: DailyMission[]; coinsEarned: number } {
  const missions = getDailyMissions();
  const target = missions.find((m) => m.id === missionId);

  if (!target || target.claimed || target.currentCount < target.targetCount) {
    return { updatedMissions: missions, coinsEarned: 0 };
  }

  target.claimed = true;
  const todayIST = getKolkataDateString();
  localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify({ date: todayIST, missions }));

  addXPAndCoins(target.rewardXP, target.rewardCoins, 'mission', `Daily Mission: ${target.title}`);

  return { updatedMissions: missions, coinsEarned: target.rewardCoins };
}

// ----------------------------------------------------
// STANDARD CONVERSATION & CUSTOM CHAR STORAGE
// ----------------------------------------------------

function sanitizeStoredCharacter(char: Character): Character {
  const safeAvatarUrl = char.avatarUrl && isSafeImageSource(char.avatarUrl) ? char.avatarUrl : undefined;
  return {
    ...char,
    name: sanitizeName(char.name) || 'Character',
    displayName: char.displayName ? sanitizeName(char.displayName) : undefined,
    fullName: char.fullName ? sanitizeName(char.fullName) : undefined,
    roleLabel: char.roleLabel ? sanitizeName(char.roleLabel) : undefined,
    tagline: sanitizeTagline(char.tagline),
    personality: sanitizeBio(char.personality),
    backstory: sanitizeBio(char.backstory),
    secret: char.secret ? sanitizeBio(char.secret) : undefined,
    greeting: sanitizeBio(char.greeting),
    role: stripControlChars(char.role || '').slice(0, 60),
    speakingStyle: sanitizeTagline(char.speakingStyle),
    avatarUrl: safeAvatarUrl,
    scenes: Array.isArray(char.scenes)
      ? char.scenes.map((sc) => ({
          ...sc,
          name: stripControlChars(sc.name || '').slice(0, 60),
          description: sanitizeBio(sc.description || ''),
        }))
      : [],
  };
}

export function getStoredConversations(): Record<string, Conversation> {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveStoredConversation(conv: Conversation): void {
  try {
    const sanitizedMessages = (conv.messages || []).map((m) => ({
      ...m,
      text: sanitizeChatMessage(m.text),
      narration: m.narration ? sanitizeChatMessage(m.narration) : undefined,
      dialogue: m.dialogue ? sanitizeChatMessage(m.dialogue) : undefined,
    }));
    const safeConv: Conversation = {
      ...conv,
      messages: sanitizedMessages,
    };
    const all = getStoredConversations();
    all[safeConv.characterId] = safeConv;
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(all));

    // Update stats & mission
    const progress = getStoredProgress();
    const uniqueChats = Object.keys(all).length;
    saveStoredProgress({
      ...progress,
      stats: {
        ...progress.stats,
        chatsStarted: uniqueChats,
        messagesSent: (progress.stats.messagesSent || 0) + 1,
      },
    });

    updateMissionProgress('chat', 1);

    // Night owl badge check (past 10 PM IST)
    const hourIST = parseInt(
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(new Date()),
      10
    );
    if (hourIST >= 22 || hourIST < 4) {
      const p = getStoredProgress();
      if (!p.unlockedBadgeIds.includes('night_owl')) {
        p.unlockedBadgeIds.push('night_owl');
        saveStoredProgress(p);
      }
    }
  } catch {
    // Ignore storage write error
  }
}

export function deleteStoredConversation(characterId: string): void {
  try {
    const all = getStoredConversations();
    delete all[characterId];
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage write error
  }
}

export function getCustomCharacters(): Character[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CHARS_KEY);
    const parsed: Character[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(sanitizeStoredCharacter) : [];
  } catch {
    return [];
  }
}

export function saveCustomCharacter(char: Character): void {
  try {
    const safeChar = sanitizeStoredCharacter(char);
    const chars = getCustomCharacters();
    const existingIndex = chars.findIndex((c) => c.id === safeChar.id);
    if (existingIndex >= 0) {
      chars[existingIndex] = safeChar;
    } else {
      chars.unshift(safeChar);
    }
    localStorage.setItem(CUSTOM_CHARS_KEY, JSON.stringify(chars));
  } catch {
    // Ignore storage write error
  }
}

export function deleteCustomCharacter(charId: string): void {
  try {
    const chars = getCustomCharacters().filter((c) => c.id !== charId);
    localStorage.setItem(CUSTOM_CHARS_KEY, JSON.stringify(chars));
  } catch {
    // Ignore storage write error
  }
}

const DRAFTS_KEY = 'kahani_character_drafts';

export function getStoredDrafts(): Character[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    const parsed: Character[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(sanitizeStoredCharacter) : [];
  } catch {
    return [];
  }
}

export function saveStoredDraft(draft: Character): void {
  try {
    const safeDraft = sanitizeStoredCharacter(draft);
    const drafts = getStoredDrafts();
    const existingIndex = drafts.findIndex((d) => d.id === safeDraft.id);
    const updatedDraft = { ...safeDraft, isDraft: true, updatedAt: Date.now() };
    if (existingIndex >= 0) {
      drafts[existingIndex] = updatedDraft;
    } else {
      drafts.unshift(updatedDraft);
    }
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage write error
  }
}

export function deleteStoredDraft(draftId: string): void {
  try {
    const drafts = getStoredDrafts().filter((d) => d.id !== draftId);
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage write error
  }
}

export function duplicateCharacter(charId: string): Character | null {
  try {
    const custom = getCustomCharacters().find((c) => c.id === charId);
    const draft = getStoredDrafts().find((d) => d.id === charId);
    const source = custom || draft;
    if (!source) return null;

    const cleanSourceName = source.fullName || source.name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const copyFullName = sanitizeName(`Copy of ${cleanSourceName}`) || 'Copy';
    const newDraft: Character = {
      ...source,
      id: `char_copy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: copyFullName,
      fullName: copyFullName,
      displayName: sanitizeName(source.displayName || cleanSourceName.split(/\s+/)[0] || 'Friend') || 'Friend',
      roleLabel: sanitizeName(source.roleLabel || source.role),
      isDraft: true,
      updatedAt: Date.now(),
    };
    saveStoredDraft(newDraft);
    return newDraft;
  } catch {
    return null;
  }
}

export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function toggleFavorite(characterId: string): boolean {
  try {
    const favs = new Set(getFavorites());
    let isFav = false;
    if (favs.has(characterId)) {
      favs.delete(characterId);
      isFav = false;
    } else {
      favs.add(characterId);
      isFav = true;
    }
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(favs)));
    return isFav;
  } catch (e) {
    return false;
  }
}

export function getFollowedCharacters(): string[] {
  try {
    const raw = localStorage.getItem(FOLLOWS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function toggleFollowCharacter(characterId: string): boolean {
  try {
    const follows = new Set(getFollowedCharacters());
    let isFollowing = false;
    if (follows.has(characterId)) {
      follows.delete(characterId);
      isFollowing = false;
    } else {
      follows.add(characterId);
      isFollowing = true;
    }
    localStorage.setItem(FOLLOWS_KEY, JSON.stringify(Array.from(follows)));
    return isFollowing;
  } catch (e) {
    return false;
  }
}

export function getPinnedConversations(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_CONVS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function togglePinConversation(characterId: string): boolean {
  try {
    const pinned = new Set(getPinnedConversations());
    let isPinned = false;
    if (pinned.has(characterId)) {
      pinned.delete(characterId);
      isPinned = false;
    } else {
      pinned.add(characterId);
      isPinned = true;
    }
    localStorage.setItem(PINNED_CONVS_KEY, JSON.stringify(Array.from(pinned)));

    const convs = getStoredConversations();
    if (convs[characterId]) {
      convs[characterId].isPinned = isPinned;
      saveStoredConversation(convs[characterId]);
    }
    return isPinned;
  } catch (e) {
    return false;
  }
}

export function getFavoriteMessages(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_MSGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function toggleFavoriteMessage(messageId: string): boolean {
  try {
    const favMsgs = new Set(getFavoriteMessages());
    let isFav = false;
    if (favMsgs.has(messageId)) {
      favMsgs.delete(messageId);
      isFav = false;
    } else {
      favMsgs.add(messageId);
      isFav = true;
    }
    localStorage.setItem(FAVORITE_MSGS_KEY, JSON.stringify(Array.from(favMsgs)));
    return isFav;
  } catch (e) {
    return false;
  }
}

export function saveReport(report: {
  targetType: 'character' | 'message';
  targetId: string;
  targetName?: string;
  reason: string;
  details?: string;
  timestamp: number;
}): void {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    const reports = raw ? JSON.parse(raw) : [];
    reports.push({
      ...report,
      targetName: report.targetName ? sanitizeName(report.targetName) : undefined,
      reason: sanitizeReportReason(report.reason),
      details: report.details ? sanitizeReportReason(report.details) : undefined,
    });
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage write error
  }
}

// ----------------------------------------------------
// CHARACTER PORTRAIT CACHE (IndexedDB powered)
// ----------------------------------------------------
let inMemoryPortraitsCache: Record<string, string> = {};

export function getCachedPortraits(): Record<string, string> {
  return inMemoryPortraitsCache;
}

export function setCachedPortraitsCache(map: Record<string, string>): void {
  inMemoryPortraitsCache = { ...inMemoryPortraitsCache, ...map };
}

export function saveCachedPortrait(characterId: string, dataUrl: string): void {
  inMemoryPortraitsCache[characterId] = dataUrl;
  storePortraitInDB(characterId, dataUrl).catch(() => {
    // Silent fallback
  });
}

// ----------------------------------------------------
// BLOCKED CHARACTERS (Safety)
// ----------------------------------------------------
const BLOCKED_CHARS_KEY = 'kahani_blocked_characters';

export function getBlockedCharacterIds(): string[] {
  try {
    const raw = localStorage.getItem(BLOCKED_CHARS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function blockCharacter(characterId: string): void {
  try {
    const blocked = new Set(getBlockedCharacterIds());
    blocked.add(characterId);
    localStorage.setItem(BLOCKED_CHARS_KEY, JSON.stringify(Array.from(blocked)));
  } catch {
    // Ignore storage write error
  }
}

export function unblockCharacter(characterId: string): void {
  try {
    const blocked = new Set(getBlockedCharacterIds());
    blocked.delete(characterId);
    localStorage.setItem(BLOCKED_CHARS_KEY, JSON.stringify(Array.from(blocked)));
  } catch {
    // Ignore storage write error
  }
}

// ----------------------------------------------------
// AI REQUESTS COUNTER (Asia/Kolkata Midnight Reset)
// ----------------------------------------------------
export function getAiRequestsUsedToday(): number {
  try {
    const profile = getStoredProfile();
    const todayIST = getKolkataDateString();
    if (profile.lastAiRequestDateIST !== todayIST) {
      return 0;
    }
    return profile.aiRequestsUsedToday || 0;
  } catch {
    return 0;
  }
}

export function incrementAiRequestsUsed(): number {
  try {
    const profile = getStoredProfile();
    const todayIST = getKolkataDateString();
    let count = 1;
    if (profile.lastAiRequestDateIST === todayIST) {
      count = (profile.aiRequestsUsedToday || 0) + 1;
    }
    const updated = {
      ...profile,
      aiRequestsUsedToday: count,
      lastAiRequestDateIST: todayIST,
    };
    saveStoredProfile(updated);
    return count;
  } catch {
    return 1;
  }
}

/**
 * Builds a clean JSON string containing the user's own record, local profile, progress, custom characters, and saved chats.
 * Never exports API keys or auth tokens.
 */
export function exportUserDataAsJson(firestoreUserRecord?: Record<string, any> | null): string {
  const profile = { ...getStoredProfile() };
  delete (profile as any).customApiKey;

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    app: 'Kahani AI',
    userRecord: firestoreUserRecord || null,
    localProfile: profile,
    progress: getStoredProgress(),
    savedChats: getStoredConversations(),
    customCharacters: getCustomCharacters(),
    draftCharacters: getStoredDrafts(),
    favorites: getFavorites(),
    followedCharacters: getFollowedCharacters(),
  };

  return JSON.stringify(exportPayload, null, 2);
}

/**
 * Triggers a browser download of the user's own record and saved chats as a `.json` file.
 */
export function downloadUserDataJson(firestoreUserRecord?: Record<string, any> | null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const jsonString = exportUserDataAsJson(firestoreUserRecord);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kahani-ai-my-data-${getKolkataDateString()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Full Wipe for DPDP Act 2023 Compliance & "Delete all my data"
export function purgeAllUserData(): void {
  try {
    removeUserGeminiKey();
    clearLocalSessionData();
    const keysToRemove = [
      PROFILE_KEY,
      CONVERSATIONS_KEY,
      CUSTOM_CHARS_KEY,
      FAVORITES_KEY,
      FOLLOWS_KEY,
      PINNED_CONVS_KEY,
      FAVORITE_MSGS_KEY,
      REPORTS_KEY,
      WALLET_TXS_KEY,
      PROGRESS_KEY,
      DAILY_MISSIONS_KEY,
      'kahani_character_portraits',
      'kahani_story_posters_v2',
      'kahani_image_stats',
      'kahani_daily_ai_usage_v1',
      'kahani_last_payment_submit_ms',
      BLOCKED_CHARS_KEY,
      'kahani_character_drafts',
      'kahani_sound_muted',
      'kahani_last_notif',
      'kahani_quiz_cache',
      'kahani_riddle_cache',
    ];
    keysToRemove.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
    inMemoryPortraitsCache = {};
    clearAllGeneratedPortraitsFromDB().catch(() => {});
  } catch {
    // Ignore storage wipe error
  }
}

export function getTimeGreeting(): { greeting: string; icon: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(new Date());
    const hourPart = parts.find((p) => p.type === 'hour');
    const hour = hourPart ? parseInt(hourPart.value, 10) : new Date().getHours();

    if (hour >= 4 && hour < 12) {
      return { greeting: 'Shuprovat (Good morning)', icon: '🌅' };
    }
    if (hour >= 12 && hour < 16) {
      return { greeting: 'Shubho Dupur (Good afternoon)', icon: '☀️' };
    }
    if (hour >= 16 && hour < 20) {
      return { greeting: 'Shubho Sondhya (Good evening)', icon: '🌆' };
    }
    return { greeting: 'Shubho Raatri (Good night)', icon: '🌙' };
  } catch (e) {
    return { greeting: 'Good morning', icon: '🌅' };
  }
}

export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return '';
  const now = Date.now();
  const diffSec = Math.floor((now - timestamp) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d`;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp));
}
