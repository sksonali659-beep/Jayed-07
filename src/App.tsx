/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Character, Conversation, UserProfile, AppLanguage, MoodType } from './types';
import { SEED_CHARACTERS } from './characters';
import {
  getStoredProfile,
  saveStoredProfile,
  getStoredConversations,
  saveStoredConversation,
  deleteStoredConversation,
  getCustomCharacters,
  saveCustomCharacter,
  deleteCustomCharacter,
  getFavorites,
  toggleFavorite,
  claimDailyReward,
  DEFAULT_PROFILE,
  applyRemoteStreakConfig,
  getBlockedCharacterIds,
  getCachedPortraits,
  purgeAllUserData,
  setCachedPortraitsCache,
} from './storage';
import { SplashView } from './components/SplashView';
import { OnboardingView } from './components/OnboardingView';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import { ProfileSetupView } from './components/ProfileSetupView';
import { BottomNavBar, TabType } from './components/BottomNavBar';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { StudioView } from './components/StudioView';
import { ChatsListView } from './components/ChatsListView';
import { ProfileView } from './components/ProfileView';
import { ChatView } from './components/ChatView';
import { AboutModal } from './components/AboutModal';
import { SettingsModal } from './components/SettingsModal';
import { CharacterProfileModal } from './components/CharacterProfileModal';
import { BengaliQuizModal } from './components/BengaliQuizModal';
import { TermsPrivacyModal } from './components/TermsPrivacyModal';
import { FaqModal } from './components/FaqModal';
import { StoreView } from './components/StoreView';
import { CreationWizardModal } from './components/CreationWizardModal';
import { DailyStreakView } from './components/DailyStreakView';
import { OfflineIndicator } from './OfflineIndicator';
import { migrateLocalStorageToIndexedDB, getAllPortraitsFromDB } from './portraitStorage';
import { imageQueue } from './imageQueue';
import { shouldShowBottomTabs } from './utils/chatMobileUtils';
import {
  auth,
  onAuthStateChanged,
  FirebaseUser,
  FirestoreUserRecord,
  FirestoreCharacterRecord,
  RemoteAppConfig,
  DEFAULT_REMOTE_APP_CONFIG,
  PaymentRecord,
  testFirestoreConnection,
  ensureUserRecordInFirestore,
  syncUserRecordToFirestore,
  subscribeToUserRecord,
  subscribeToRemoteAppConfig,
  subscribeToUserPayments,
  subscribeToApprovedCharacters,
  submitCharacterToFirestore,
  firestoreRecordToCharacter,
  signInWithGooglePopup,
  consumeGoogleRedirectResult,
  signOutFirebaseUser,
  isPremiumActive,
  deleteOwnUserRecordFromFirestore,
} from './firebase';
import './aiClient';
import { clearLocalSessionData } from './utils/security';
import { ShieldAlert, Wrench, Megaphone, X, LifeBuoy, LogOut, Compass, Home } from 'lucide-react';
import { CoinFlyOverlay } from './components/MicroInteractionWidgets';
import {
  setReducedMotionPreference,
  setVibrationPreference,
  triggerHaptic,
} from './utils/microInteractions';
import { setSoundMuted } from './soundEngine';
import { PublicLegalSupportPage } from './components/PublicLegalSupportPage';
import {
  resolvePublicPageFromPath,
  isKnownAppRoute,
  computeAndroidBackStep,
  PublicPageType,
} from './utils/twaSupport';
import {
  startServiceWorkerUpdateLoop,
  getUpdateToastCopy,
} from './utils/appUpdate';

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [profile, setProfile] = useState<UserProfile>(() => getStoredProfile());
  const [customChars, setCustomChars] = useState<Character[]>(() => getCustomCharacters());
  const [approvedCommunityChars, setApprovedCommunityChars] = useState<FirestoreCharacterRecord[]>([]);
  const [conversations, setConversations] = useState<Record<string, Conversation>>(() =>
    getStoredConversations()
  );
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());

  // Firebase Auth & Firestore state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firestoreUser, setFirestoreUser] = useState<FirestoreUserRecord | null>(null);
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig>(DEFAULT_REMOTE_APP_CONFIG);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);

  // Public pages (/privacy, /terms, /support) open without login
  const getCurrentPublicPage = (): PublicPageType | null => {
    if (typeof window === 'undefined') return null;
    return resolvePublicPageFromPath(window.location.pathname, window.location.hash);
  };

  // Unknown route check (any unknown non-root hash or path shows a friendly Page not found screen)
  const checkIsUnknownRoute = () => {
    if (typeof window === 'undefined') return false;
    return !isKnownAppRoute(window.location.pathname, window.location.hash);
  };

  const [publicPage, setPublicPage] = useState<PublicPageType | null>(() => getCurrentPublicPage());
  const [isUnknownRoute, setIsUnknownRoute] = useState<boolean>(() => checkIsUnknownRoute());

  const handleNavigatePublicPath = React.useCallback((path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', path);
      window.scrollTo(0, 0);
    }
    setPublicPage(resolvePublicPageFromPath(path, ''));
    setIsUnknownRoute(!isKnownAppRoute(path, ''));
  }, []);

  // Navigation states
  const [showSplash, setShowSplash] = useState(
    () => !isAutostart && !checkIsUnknownRoute() && getCurrentPublicPage() === null
  );
  const [onboardingStep, setOnboardingStep] = useState<'onboarding' | 'language' | 'profile' | 'done'>(() => {
    return profile.onboardingCompleted || isAutostart || checkIsUnknownRoute() ? 'done' : 'onboarding';
  });

  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [activeChatCharacter, setActiveChatCharacter] = useState<Character | null>(null);
  const previousTabsRef = React.useRef<TabType[]>([]);

  // Service worker update toast state (never reloads by itself while user is typing or reading a reply)
  const [swUpdateTrigger, setSwUpdateTrigger] = useState<(() => void) | null>(null);

  useEffect(() => {
    const stopUpdateLoop = startServiceWorkerUpdateLoop((triggerActivate) => {
      setSwUpdateTrigger(() => triggerActivate);
    });
    return () => {
      stopUpdateLoop();
    };
  }, []);

  // Handle Google signInWithRedirect result when the page loads + listen to Remote Config ("config/app")
  useEffect(() => {
    consumeGoogleRedirectResult().then(({ user }) => {
      if (user) {
        setFirebaseUser(user);
        const currentLocal = getStoredProfile();
        ensureUserRecordInFirestore(user, currentLocal).catch(() => null);
      }
    });

    testFirestoreConnection().catch(() => {});
    // Wake sleeping server in background while user chooses a story
    fetch('/api/health', { method: 'GET', cache: 'no-store' }).catch(() => {});
    const unsubConfig = subscribeToRemoteAppConfig((cfg) => {
      setRemoteConfig(cfg);
      applyRemoteStreakConfig(cfg.streakRewards, cfg.supportLink);
    });
    const unsubChars = subscribeToApprovedCharacters((records) => {
      setApprovedCommunityChars(records);
    });
    return () => {
      unsubConfig();
      unsubChars();
    };
  }, []);

  // Listen to Firebase Auth state & subscribe to "users/{uid}" and user's own "payments"
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;
    let unsubPayments: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }
      if (unsubPayments) {
        unsubPayments();
        unsubPayments = null;
      }

      setFirebaseUser(user);

      if (user) {
        const currentLocal = getStoredProfile();
        await ensureUserRecordInFirestore(user, currentLocal).catch(() => null);

        unsubUserDoc = subscribeToUserRecord(user.uid, (record) => {
          setFirestoreUser(record);
          if (record) {
            setProfile((prev) => {
              const merged: UserProfile = {
                ...prev,
                userId: user.uid,
                name: record.name || prev.name,
                email: record.email || user.email || prev.email,
                avatar: record.avatar || prev.avatar,
                coins: typeof record.coins === 'number' ? record.coins : prev.coins,
                streak: typeof record.streak === 'number' ? record.streak : prev.streak,
                preferredLanguage: record.language || prev.preferredLanguage,
                gender: record.gender || prev.gender,
                isGuest: false,
                subscriptionModeEnabled: Boolean(remoteConfig.subscriptionMode),
              };
              saveStoredProfile(merged);
              return merged;
            });
          }
        });

        unsubPayments = subscribeToUserPayments(user.uid, (list) => {
          setPayments(list);
        });
      } else {
        setFirestoreUser(null);
        setPayments([]);
      }
    });

    return () => {
      unsubAuth();
      if (unsubUserDoc) unsubUserDoc();
      if (unsubPayments) unsubPayments();
    };
  }, [remoteConfig.subscriptionMode]);

  // Modals
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [showCreationWizard, setShowCreationWizard] = useState(false);
  const [selectedProfileCharacter, setSelectedProfileCharacter] = useState<Character | null>(null);
  const [, setExploreFilterMood] = useState<MoodType | null>(null);
  const [isBatchGeneratingPortraits, setIsBatchGeneratingPortraits] = useState(false);
  const [blockedCharIds, setBlockedCharIds] = useState<string[]>(() => getBlockedCharacterIds());

  const hasOpenModal =
    showLanguagePicker ||
    showAboutModal ||
    showSettingsModal ||
    showTermsModal ||
    showPrivacyModal ||
    showQuizModal ||
    showFaqModal ||
    showCreationWizard ||
    Boolean(selectedProfileCharacter);

  const navStateRef = React.useRef({
    hasOpenModal,
    hasActiveChat: Boolean(activeChatCharacter),
    activeTab,
  });
  navStateRef.current = {
    hasOpenModal,
    hasActiveChat: Boolean(activeChatCharacter),
    activeTab,
  };

  // Push a browser history state when a global modal opens so the Android back button closes it first
  const prevHasOpenModalRef = React.useRef(false);
  useEffect(() => {
    if (hasOpenModal && !prevHasOpenModalRef.current && typeof window !== 'undefined') {
      if (!window.history.state?.kahaniModalOpen) {
        window.history.pushState({ kahaniNav: true, kahaniModalOpen: true }, '');
      }
    }
    prevHasOpenModalRef.current = hasOpenModal;
  }, [hasOpenModal]);

  // Navigate between tabs while recording history so Android back button goes to previous screen and only exits from Home
  const navigateToTab = React.useCallback((nextTab: TabType) => {
    setActiveTab((currentTab) => {
      if (currentTab === nextTab) return currentTab;
      if (nextTab === 'home') {
        previousTabsRef.current = [];
      } else {
        previousTabsRef.current = [...previousTabsRef.current, currentTab];
        if (typeof window !== 'undefined') {
          window.history.pushState({ kahaniNav: true, tab: nextTab }, '');
        }
      }
      return nextTab;
    });
  }, []);

  // Requirement 5 & 7: Android back button goes to the previous screen (modal -> chat -> previous tab -> Home) and only exits from Home
  const openChatWithHistory = React.useCallback((char: Character) => {
    setActiveChatCharacter(char);
    if (typeof window !== 'undefined') {
      if (!window.history.state?.kahaniChatOpen) {
        window.history.pushState({ kahaniNav: true, kahaniChatOpen: true, charId: char.id }, '');
      }
    }
  }, []);

  const closeChatFromUI = React.useCallback(() => {
    setActiveChatCharacter(null);
    if (typeof window !== 'undefined' && window.history.state?.kahaniChatOpen) {
      window.history.back();
    }
  }, []);

  useEffect(() => {
    const handleLocationOrBack = () => {
      const nextPublic = getCurrentPublicPage();
      setPublicPage(nextPublic);
      setIsUnknownRoute(checkIsUnknownRoute());
      if (nextPublic !== null) {
        return;
      }

      const step = computeAndroidBackStep({
        hasOpenModal: navStateRef.current.hasOpenModal,
        hasActiveChat: navStateRef.current.hasActiveChat,
        activeTab: navStateRef.current.activeTab,
        previousTabs: previousTabsRef.current,
      });

      if (step.action === 'close-modal') {
        setShowLanguagePicker(false);
        setShowAboutModal(false);
        setShowSettingsModal(false);
        setShowTermsModal(false);
        setShowPrivacyModal(false);
        setShowQuizModal(false);
        setShowFaqModal(false);
        setShowCreationWizard(false);
        setSelectedProfileCharacter(null);
        return;
      }

      if (step.action === 'close-chat') {
        setActiveChatCharacter(null);
        return;
      }

      if (step.action === 'navigate-tab') {
        previousTabsRef.current = step.remainingTabs;
        setActiveTab(step.targetTab);
      }
    };

    window.addEventListener('hashchange', handleLocationOrBack);
    window.addEventListener('popstate', handleLocationOrBack);
    return () => {
      window.removeEventListener('hashchange', handleLocationOrBack);
      window.removeEventListener('popstate', handleLocationOrBack);
    };
  }, []);

  // Merge seed characters, user's own custom characters, and approved community characters
  const allCharacters = useMemo(() => {
    const map = new Map<string, Character>();
    customChars.forEach((c) => map.set(c.id, c));
    approvedCommunityChars.forEach((rec) => {
      if (!map.has(rec.id)) {
        map.set(rec.id, firestoreRecordToCharacter(rec));
      }
    });
    SEED_CHARACTERS.forEach((sc) => {
      if (!map.has(sc.id)) {
        map.set(sc.id, sc);
      }
    });
    return Array.from(map.values()).filter((c) => {
      if (blockedCharIds.includes(c.id)) return false;
      if (remoteConfig.features.natok === false && c.isNatok) return false;
      return true;
    });
  }, [customChars, approvedCommunityChars, blockedCharIds, remoteConfig.features.natok]);

  // Startup IndexedDB migration and cache hydration (Keep images cached on the device as before)
  useEffect(() => {
    migrateLocalStorageToIndexedDB()
      .then(() => getAllPortraitsFromDB())
      .then((map) => {
        setCachedPortraitsCache(map);
      })
      .catch(() => {});
  }, []);

  // Batch generator for missing portraits in Settings (skips every image that already exists)
  const handleGenerateMissingPortraits = async () => {
    if (isBatchGeneratingPortraits || !remoteConfig.features.imageGeneration) return;
    setIsBatchGeneratingPortraits(true);
    imageQueue.resetCircuitBreaker();

    const dbMap = await getAllPortraitsFromDB().catch(() => ({} as Record<string, string>));
    const cached = { ...getCachedPortraits(), ...dbMap };
    const missing = allCharacters.filter((c) => !cached[c.id] && !c.avatarUrl && !c.isGenZRomance);

    for (const char of missing) {
      if (imageQueue.isCircuitBroken()) break;
      try {
        await imageQueue.requestPortrait(char, profile.customApiKey, true, false);
      } catch {
        // Silent batch skip
      }
    }

    setIsBatchGeneratingPortraits(false);
  };

  // Apply theme class to document body / root
  useEffect(() => {
    if (profile.theme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [profile.theme]);

  // Sync reduced motion, vibration, and sound switches + global 10ms haptic press feedback
  useEffect(() => {
    setReducedMotionPreference(Boolean(profile.reducedMotion));
    setVibrationPreference(profile.vibrationEnabled !== false);
    setSoundMuted(profile.soundEnabled === false);
  }, [profile.reducedMotion, profile.vibrationEnabled, profile.soundEnabled]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest(
        'button:not(:disabled), [role="button"], [role="switch"], [data-pressable="true"], .kahani-card.cursor-pointer'
      );
      if (interactive) {
        triggerHaptic(10);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  // Daily local notification ("Your friend is waiting")
  useEffect(() => {
    if (profile.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
      const lastNotif = localStorage.getItem('kahani_last_notif');
      const today = new Date().toDateString();
      if (lastNotif !== today) {
        setTimeout(() => {
          try {
            new Notification('Kahani AI', {
              body: 'Your friend is waiting! 💬 Return for your daily adda & spin rewards.',
              icon: '/favicon.ico',
            });
            localStorage.setItem('kahani_last_notif', today);
          } catch (e) {
            // Notification fallback
          }
        }, 3000);
      }
    }
  }, [profile.notificationsEnabled]);

  // Handler to update profile (and sync safe fields to Firestore users/{uid})
  const handleUpdateProfile = (updatedFields: Partial<UserProfile>) => {
    setProfile((prev) => {
      const updated = { ...prev, ...updatedFields };
      saveStoredProfile(updated);
      if (firebaseUser) {
        syncUserRecordToFirestore(firebaseUser.uid, {
          name: updated.name,
          avatar: updated.avatar,
          coins: updated.coins,
          streak: updated.streak,
          language: updated.preferredLanguage,
          gender: updated.gender,
        }).catch(() => {});
      }
      return updated;
    });
  };

  // Google Sign-In handler from Profile or Store
  const handleGoogleSignIn = async () => {
    const user = await signInWithGooglePopup();
    if (!user) {
      // Redirect sign-in was triggered; result will be handled on page load
      return;
    }
    setFirebaseUser(user);
    const current = getStoredProfile();
    await ensureUserRecordInFirestore(user, current).catch(() => null);
    handleUpdateProfile({
      userId: user.uid,
      email: user.email || current.email,
      name: current.name || user.displayName || 'Story Lover',
      isGuest: false,
    });
  };

  // Sign out handler (Requirement 8: Sign out clears local session data)
  const handleSignOut = async () => {
    clearLocalSessionData();
    try {
      await signOutFirebaseUser();
    } catch {
      // Ignore sign out error
    }
    setFirebaseUser(null);
    setFirestoreUser(null);
    setPayments([]);
    handleUpdateProfile({
      isGuest: true,
      email: 'Guest Account',
    });
  };

  // Handler to save conversation
  const handleSaveConversation = React.useCallback((conv: Conversation) => {
    setConversations((prev) => {
      const updated = { ...prev, [conv.characterId]: conv };
      saveStoredConversation(conv);
      return updated;
    });
  }, []);

  // Handler to delete conversation
  const handleDeleteConversation = (charId: string) => {
    setConversations((prev) => {
      const updated = { ...prev };
      delete updated[charId];
      deleteStoredConversation(charId);
      return updated;
    });
    if (activeChatCharacter?.id === charId) {
      setActiveChatCharacter(null);
    }
  };

  // Handler to clear all conversations
  const handleClearAllChats = () => {
    setConversations({});
    localStorage.removeItem('kahani_conversations');
    setActiveChatCharacter(null);
  };

  // Handler to clear all data and account (Requirement 6: clears localStorage, IndexedDB, and deletes user's own Firestore record)
  const handleClearAllData = async () => {
    if (firebaseUser) {
      await deleteOwnUserRecordFromFirestore(firebaseUser.uid).catch(() => {});
      await signOutFirebaseUser().catch(() => {});
    }
    purgeAllUserData();
    setFirebaseUser(null);
    setFirestoreUser(null);
    setPayments([]);
    setProfile(DEFAULT_PROFILE);
    setConversations({});
    setCustomChars([]);
    setFavorites([]);
    setBlockedCharIds([]);
    setActiveChatCharacter(null);
    setShowSettingsModal(false);
  };

  // Custom character handlers (user-created characters start as "pending" in Firestore)
  const handleSaveCustomCharacter = (char: Character) => {
    saveCustomCharacter(char);
    setCustomChars(getCustomCharacters());
    if (firebaseUser) {
      submitCharacterToFirestore(char, firebaseUser, profile.name || firebaseUser.displayName || 'Creator').catch(
        () => {}
      );
    }
    openChatWithHistory(char);
  };

  const handleDeleteCustomCharacter = (charId: string) => {
    deleteCustomCharacter(charId);
    setCustomChars(getCustomCharacters());
    handleDeleteConversation(charId);
  };

  // Toggle favorite
  const handleToggleFavorite = (charId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(charId);
    setFavorites(getFavorites());
  };

  // Claim daily reward
  const handleClaimDailyReward = () => {
    const { updatedProfile } = claimDailyReward(profile);
    setProfile(updatedProfile);
    if (firebaseUser) {
      syncUserRecordToFirestore(firebaseUser.uid, {
        coins: updatedProfile.coins,
        streak: updatedProfile.streak,
      }).catch(() => {});
    }
  };

  // Requirement 3: PUBLIC PAGES (/privacy, /terms, /support) open without login
  if (publicPage !== null) {
    return (
      <PublicLegalSupportPage
        page={publicPage}
        remoteConfig={remoteConfig}
        onNavigate={handleNavigatePublicPath}
      />
    );
  }

  // UNKNOWN ROUTE SCREEN: any unknown address shows a friendly "Page not found" screen with a button back to Home
  if (isUnknownRoute) {
    return (
      <div
        data-testid="page-not-found-screen"
        className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 bg-[#0B0B0B] text-white text-center select-none kahani-noise-surface"
      >
        <div className="max-w-sm w-full p-6 rounded-[20px] bg-[#1F2126] border border-white/10 shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-[12px] bg-[#E5173F]/15 border border-[#E5173F]/30 flex items-center justify-center text-[#E5173F] mx-auto">
            <Compass className="w-7 h-7" />
          </div>
          <h1 className="type-xl font-bold text-white font-brand-serif">
            Page not found
          </h1>
          <p className="type-sm text-zinc-400 leading-relaxed">
            Yeh rasta kahani se bahar nikal gaya. Chalo wapas Home chalte hain!
          </p>
          <div className="pt-2">
            <button
              type="button"
              data-testid="page-not-found-home-btn"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.hash = '';
                  if (window.location.pathname !== '/') {
                    window.history.replaceState(null, '', '/');
                  }
                }
                setIsUnknownRoute(false);
                setActiveTab('home');
              }}
              className="w-full py-3 px-4 rounded-[12px] bg-[#E5173F] hover:bg-[#c81235] text-white font-bold type-sm flex items-center justify-center gap-2 transition cursor-pointer kahani-crimson-glow"
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // BAN CHECK — If banned is true, show "Your account is paused. Contact support." and stop.
  if (firestoreUser?.banned === true) {
    const supportHref = remoteConfig.supportLink.startsWith('http') || remoteConfig.supportLink.startsWith('mailto:')
      ? remoteConfig.supportLink
      : `mailto:${remoteConfig.supportLink}`;

    return (
      <div
        data-testid="banned-account-screen"
        className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 bg-[#0B0B0B] text-white text-center select-none"
      >
        <div className="max-w-sm w-full p-6 rounded-3xl bg-[#18191E] border border-rose-500/40 shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-extrabold text-white font-brand-serif">
            Your account is paused. Contact support.
          </h1>
          <div className="pt-2 space-y-2.5">
            <a
              href={supportHref}
              className="w-full py-3 px-4 rounded-2xl bg-[#E5173F] hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
            >
              <LifeBuoy className="w-4 h-4" />
              <span>Contact Support</span>
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // REMOTE CONFIG Maintenance Mode check (shows "We will be back soon" to all visitors)
  if (remoteConfig.maintenanceMode) {
    const supportHref = remoteConfig.supportLink.startsWith('http') || remoteConfig.supportLink.startsWith('mailto:')
      ? remoteConfig.supportLink
      : `mailto:${remoteConfig.supportLink}`;

    return (
      <div
        data-testid="maintenance-mode-screen"
        className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 bg-[#0B0B0B] text-white text-center select-none"
      >
        <div className="max-w-sm w-full p-6 rounded-3xl bg-[#18191E] border border-amber-500/40 shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
            <Wrench className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-extrabold text-white font-brand-serif">
            {remoteConfig.maintenanceMessage || 'We will be back soon'}
          </h1>
          <a
            href={supportHref}
            className="w-full py-3 px-4 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold type-xs flex items-center justify-center gap-2 transition"
          >
            <LifeBuoy className="w-4 h-4 text-[#E5173F]" />
            <span>Contact Support</span>
          </a>
        </div>
      </div>
    );
  }

  // 1. Splash Screen
  if (showSplash) {
    return <SplashView onFinish={() => setShowSplash(false)} />;
  }

  // 2. Onboarding & First-time setup
  if (onboardingStep === 'onboarding') {
    return (
      <OnboardingView
        onComplete={() => setOnboardingStep('language')}
      />
    );
  }

  if (onboardingStep === 'language') {
    return (
      <LanguagePickerModal
        currentLanguage={profile.preferredLanguage}
        onSelect={(lang: AppLanguage) => {
          handleUpdateProfile({ preferredLanguage: lang });
          setOnboardingStep('profile');
        }}
        isInitialSetup
      />
    );
  }

  if (onboardingStep === 'profile') {
    return (
      <ProfileSetupView
        initialLanguage={profile.preferredLanguage}
        onSave={(data) => {
          handleUpdateProfile({
            ...data,
            onboardingCompleted: true,
          });
          setOnboardingStep('done');
        }}
      />
    );
  }

  const showBottomTabs = shouldShowBottomTabs({
    hasActiveChat: Boolean(activeChatCharacter),
    activeTab,
  });

  const userHasActivePremium = isPremiumActive(firestoreUser?.premiumUntil);

  return (
    <div
      className={`min-h-[100dvh] w-full flex flex-col font-sans transition-colors duration-200 bg-[#0B0B0B] text-white selection:bg-[#E5173F]/30 ${
        profile.theme === 'light' ? 'light-mode-forced' : ''
      }`}
    >
      <CoinFlyOverlay />
      {/* Remote Config Top Announcement Banner */}
      {remoteConfig.announcementBannerEnabled &&
        remoteConfig.announcementBanner &&
        !bannerDismissed &&
        !activeChatCharacter && (
          <div
            data-testid="remote-announcement-banner"
            className="bg-gradient-to-r from-[#E5173F] via-rose-600 to-amber-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between gap-3 z-40"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Megaphone className="w-4 h-4 shrink-0" />
              <span className="truncate">{remoteConfig.announcementBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-1 rounded-full hover:bg-black/20 transition cursor-pointer shrink-0"
              aria-label="Dismiss announcement"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      {/* Remote Config Popup Message Modal */}
      {remoteConfig.popupEnabled && remoteConfig.popupMessage && !popupDismissed && (
        <div
          data-testid="remote-announcement-popup"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#181920] border border-zinc-700 p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#E5173F] font-bold text-sm">
                <Megaphone className="w-4 h-4" />
                <span>{remoteConfig.popupTitle || 'Announcement'}</span>
              </div>
              <button
                onClick={() => setPopupDismissed(true)}
                className="p-1 rounded-full text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {remoteConfig.popupMessage}
            </p>
            <button
              type="button"
              onClick={() => setPopupDismissed(true)}
              className="w-full py-2.5 rounded-xl bg-[#E5173F] text-white font-bold text-xs cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* One-time "Aap kaun ho?" prompt for existing profiles that signed in before gender was added */}
      {!profile.gender && !isAutostart && (
        <div
          data-testid="signin-gender-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#181920] border border-zinc-700 p-6 shadow-2xl text-white space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-white">Aap kaun ho?</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Isse sirf aapke liye sahi kahaniyaan dikhane ke liye use karte hain. Baad mein Settings mein badal sakte ho.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="signin-gender-ladka"
                onClick={() => handleUpdateProfile({ gender: 'male' })}
                className="py-3 px-4 rounded-xl font-bold text-sm bg-zinc-900 hover:bg-[#E5173F] text-white border border-zinc-700 hover:border-[#E5173F] transition cursor-pointer"
              >
                Ladka
              </button>
              <button
                type="button"
                data-testid="signin-gender-ladki"
                onClick={() => handleUpdateProfile({ gender: 'female' })}
                className="py-3 px-4 rounded-xl font-bold text-sm bg-zinc-900 hover:bg-[#E5173F] text-white border border-zinc-700 hover:border-[#E5173F] transition cursor-pointer"
              >
                Ladki
              </button>
            </div>
            <button
              type="button"
              data-testid="signin-gender-unspecified"
              onClick={() => handleUpdateProfile({ gender: 'unspecified' })}
              className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-zinc-900/60 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
            >
              Batana nahi chahta/chahti
            </button>
          </div>
        </div>
      )}

      {/* Offline connectivity toast (hidden when in chat since chat has its own inline offline draft bar) */}
      {!activeChatCharacter && <OfflineIndicator />}

      {/* Main Tab Views */}
      <main className="flex-1 flex flex-col max-w-2xl w-full mx-auto relative overflow-hidden bg-[#0B0B0B]">
        {activeTab === 'home' && (
          <HomeView
            profile={profile}
            characters={allCharacters}
            favorites={favorites}
            conversations={conversations}
            updateNotice={remoteConfig.update}
            userId={firebaseUser?.uid || profile.userId || 'guest'}
            onSelectCharacter={(char) => openChatWithHistory(char)}
            onViewProfile={(char) => setSelectedProfileCharacter(char)}
            onToggleFavorite={handleToggleFavorite}
            onClaimDailyReward={handleClaimDailyReward}
            onOpenProfile={() => navigateToTab('profile')}
            onOpenExplore={() => navigateToTab('search')}
            onOpenQuiz={() => {
              if (remoteConfig.features.games) {
                setShowQuizModal(true);
              }
            }}
            onOpenStreak={() => navigateToTab('streak')}
          />
        )}

        {(activeTab === 'search' || (activeTab as string) === 'explore') && (
          <ExploreView
            characters={allCharacters}
            profile={profile}
            onSelectCharacter={(char) => openChatWithHistory(char)}
            onViewProfile={(char) => setSelectedProfileCharacter(char)}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onOpenCreate={() => {
              if (remoteConfig.features.studio && !profile.isGuest) {
                setShowCreationWizard(true);
              } else {
                navigateToTab('profile');
              }
            }}
          />
        )}

        {activeTab === 'chats' && (
          <ChatsListView
            conversations={conversations}
            allCharacters={allCharacters}
            onOpenChat={(char) => openChatWithHistory(char)}
            onDeleteChat={handleDeleteConversation}
            onExplore={() => navigateToTab('search')}
          />
        )}

        {(activeTab === 'store' || (activeTab as string) === 'rewards' || (activeTab as string) === 'games') && (
          <StoreView
            onRefreshProfile={() => {
              const latest = getStoredProfile();
              setProfile(latest);
              if (firebaseUser) {
                syncUserRecordToFirestore(firebaseUser.uid, {
                  coins: latest.coins,
                  streak: latest.streak,
                }).catch(() => {});
              }
            }}
            onOpenStreak={() => navigateToTab('streak')}
            remoteConfig={remoteConfig}
            firebaseUser={firebaseUser}
            firestoreUser={firestoreUser}
            userName={profile.name}
            payments={payments}
            onSignInWithGoogle={handleGoogleSignIn}
          />
        )}

        {activeTab === 'studio' && remoteConfig.features.studio && (
          <StudioView
            customCharacters={customChars}
            onSaveCharacter={handleSaveCustomCharacter}
            onDeleteCharacter={handleDeleteCustomCharacter}
            onChatWithCharacter={(char) => openChatWithHistory(char)}
            userLanguage={profile.preferredLanguage}
            onBack={() => navigateToTab('profile')}
          />
        )}

        {activeTab === 'streak' && (
          <DailyStreakView
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            onBack={() => navigateToTab('home')}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            profile={profile}
            totalChatsCount={Object.keys(conversations).length}
            customCharsCount={customChars.length}
            customCharacters={customChars}
            conversations={conversations}
            onUpdateProfile={handleUpdateProfile}
            onOpenLanguagePicker={() => setShowLanguagePicker(true)}
            onOpenAbout={() => setShowAboutModal(true)}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenFaq={() => setShowFaqModal(true)}
            onOpenStudio={() => {
              if (remoteConfig.features.studio) {
                navigateToTab('studio');
              }
            }}
            onOpenCreate={() => {
              if (remoteConfig.features.studio) {
                setShowCreationWizard(true);
              }
            }}
            onOpenChats={() => navigateToTab('chats')}
            onOpenTerms={() => setShowTermsModal(true)}
            onOpenPrivacy={() => setShowPrivacyModal(true)}
            onClearAllChats={handleClearAllChats}
            onClearAllData={handleClearAllData}
            onBack={() => navigateToTab('home')}
            firebaseUser={firebaseUser}
            firestoreUser={firestoreUser}
            remoteConfig={remoteConfig}
            payments={payments}
            onSignInWithGoogle={handleGoogleSignIn}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Active Conversation Chat View Modal / Overlay */}
      {activeChatCharacter && (
        <ChatView
          character={activeChatCharacter}
          profile={profile}
          conversation={conversations[activeChatCharacter.id]}
          onSaveConversation={handleSaveConversation}
          onBack={closeChatFromUI}
          onOpenLanguagePicker={() => setShowLanguagePicker(true)}
          onOpenPlans={() => {
            closeChatFromUI();
            navigateToTab('store');
          }}
          remoteConfig={remoteConfig}
          isPremium={userHasActivePremium}
        />
      )}

      {/* Requirement 1: Bottom Navigation shown ONLY on main screens, NEVER on chat screens */}
      {showBottomTabs && (
        <BottomNavBar
          activeTab={activeTab}
          onChangeTab={(tab) => {
            setExploreFilterMood(null);
            navigateToTab(tab);
          }}
          unreadChatsCount={Object.keys(conversations).length}
          features={remoteConfig.features}
        />
      )}

      {/* Global Modals */}
      {showLanguagePicker && (
        <LanguagePickerModal
          currentLanguage={profile.preferredLanguage}
          onSelect={(lang) => {
            handleUpdateProfile({ preferredLanguage: lang });
            setShowLanguagePicker(false);
          }}
          onClose={() => setShowLanguagePicker(false)}
        />
      )}

      {showAboutModal && (
        <AboutModal onClose={() => setShowAboutModal(false)} />
      )}

      {showSettingsModal && (
        <SettingsModal
          profile={profile}
          characters={allCharacters}
          firestoreUserRecord={firestoreUser}
          onUpdateProfile={handleUpdateProfile}
          onClearAllChats={handleClearAllChats}
          onClearAllData={handleClearAllData}
          onClose={() => setShowSettingsModal(false)}
          onOpenLanguagePicker={() => setShowLanguagePicker(true)}
          onOpenAbout={() => setShowAboutModal(true)}
          onOpenPrivacy={() => setShowPrivacyModal(true)}
          onOpenTerms={() => setShowTermsModal(true)}
          onOpenFaq={() => setShowFaqModal(true)}
          onGenerateMissingPortraits={handleGenerateMissingPortraits}
          isBatchGeneratingPortraits={isBatchGeneratingPortraits}
        />
      )}

      {showFaqModal && (
        <FaqModal onClose={() => setShowFaqModal(false)} />
      )}

      {showPrivacyModal && (
        <TermsPrivacyModal
          initialTab="privacy"
          supportLink={remoteConfig.supportLink}
          onClose={() => setShowPrivacyModal(false)}
          onDataPurged={() => {
            setProfile(getStoredProfile());
            setConversations({});
            setCustomChars([]);
          }}
        />
      )}

      {showTermsModal && (
        <TermsPrivacyModal
          initialTab="terms"
          supportLink={remoteConfig.supportLink}
          onClose={() => setShowTermsModal(false)}
          onDataPurged={() => {
            setProfile(getStoredProfile());
            setConversations({});
            setCustomChars([]);
          }}
        />
      )}

      {selectedProfileCharacter && (
        <CharacterProfileModal
          character={selectedProfileCharacter}
          onClose={() => setSelectedProfileCharacter(null)}
          onStartChat={(char) => {
            setSelectedProfileCharacter(null);
            openChatWithHistory(char);
          }}
          onCharacterBlocked={() => {
            setBlockedCharIds(getBlockedCharacterIds());
          }}
        />
      )}

      {showQuizModal && remoteConfig.features.games && (
        <BengaliQuizModal
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onClose={() => setShowQuizModal(false)}
        />
      )}

      {showCreationWizard && remoteConfig.features.studio && (
        <CreationWizardModal
          userLanguage={profile.preferredLanguage}
          onSave={(char) => {
            handleSaveCustomCharacter(char);
            setShowCreationWizard(false);
          }}
          onClose={() => setShowCreationWizard(false)}
        />
      )}

      {/* Requirement 2: Non-blocking bottom update toast in user's language (never auto-reloads) */}
      {swUpdateTrigger && (
        <div
          data-testid="sw-update-toast"
          style={{
            bottom: showBottomTabs
              ? 'calc(4.75rem + env(safe-area-inset-bottom, 0px))'
              : 'calc(4.25rem + env(safe-area-inset-bottom, 0px))',
          }}
          className="fixed left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md px-3.5 py-2.5 rounded-[14px] bg-[#1F2126]/95 backdrop-blur-md border border-[#E5173F]/50 shadow-2xl flex items-center justify-between gap-3 pointer-events-auto"
        >
          <span
            data-testid="sw-update-toast-message"
            className="text-xs font-medium text-zinc-100 leading-snug"
          >
            {getUpdateToastCopy(profile.preferredLanguage).message}
          </span>
          <button
            type="button"
            data-testid="sw-update-toast-btn"
            onClick={() => {
              swUpdateTrigger();
            }}
            className="px-3 py-1.5 rounded-[10px] bg-[#E5173F] hover:bg-[#c81235] text-white font-bold text-xs shrink-0 transition active:scale-95 cursor-pointer"
          >
            {getUpdateToastCopy(profile.preferredLanguage).buttonText}
          </button>
        </div>
      )}
    </div>
  );
}
