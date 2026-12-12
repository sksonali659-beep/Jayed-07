import React, { useState, useRef } from 'react';
import { UserProfile, Character, Conversation, UserProgress } from '../types';
import { getStoredProgress, DAILY_STREAK_CONFIG, downloadUserDataJson } from '../storage';
import { sanitizeName, resizeAndRedrawImageOnCanvas } from '../utils/security';
import { BadgesModal } from './BadgesModal';
import { WalletHistoryModal } from './WalletHistoryModal';
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  User,
  MessageSquare,
  BookOpen,
  Award,
  Star,
  LifeBuoy,
  HelpCircle,
  FileText,
  Shield,
  Share2,
  SlidersHorizontal,
  LogOut,
  Receipt,
  FileCheck,
  X,
  Sparkles,
  Trash2,
  AlertTriangle,
  Globe2,
  Moon,
  Sun,
  Check,
  LogIn,
  Crown,
  Download,
} from 'lucide-react';
import {
  FirebaseUser,
  FirestoreUserRecord,
  RemoteAppConfig,
  DEFAULT_REMOTE_APP_CONFIG,
  PaymentRecord,
  isPremiumActive,
  formatDateTimeIST,
  getFriendlyFirebaseError,
  CANONICAL_UPI_SAFETY_TEXT,
  getUpiSafetyText,
} from '../firebase';
import { KahaniCoinIcon } from './DesignIcons';
import { SlidingSwitch } from './MicroInteractionWidgets';
import {
  setReducedMotionPreference,
  setVibrationPreference,
  triggerHaptic,
} from '../utils/microInteractions';
import { setSoundMuted } from '../soundEngine';
import { APP_VERSION_LABEL } from '../version';

interface ProfileViewProps {
  profile: UserProfile;
  totalChatsCount: number;
  customCharsCount: number;
  customCharacters?: Character[];
  conversations?: Record<string, Conversation>;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onOpenLanguagePicker?: () => void;
  onOpenAbout?: () => void;
  onOpenSettings?: () => void;
  onOpenFaq?: () => void;
  onOpenStudio?: () => void;
  onOpenCreate?: () => void;
  onOpenChats?: () => void;
  onOpenTerms?: () => void;
  onOpenPrivacy?: () => void;
  onClearAllChats?: () => void;
  onClearAllData?: () => void;
  onBack?: () => void;
  firebaseUser?: FirebaseUser | null;
  firestoreUser?: FirestoreUserRecord | null;
  remoteConfig?: RemoteAppConfig;
  payments?: PaymentRecord[];
  onSignInWithGoogle?: () => Promise<void>;
  onSignOut?: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  totalChatsCount,
  customCharsCount,
  conversations = {},
  onUpdateProfile,
  onOpenLanguagePicker,
  onOpenAbout,
  onOpenSettings,
  onOpenFaq,
  onOpenStudio,
  onOpenCreate,
  onOpenChats,
  onOpenTerms,
  onOpenPrivacy,
  onClearAllChats,
  onClearAllData,
  onBack,
  firebaseUser = null,
  firestoreUser = null,
  remoteConfig = DEFAULT_REMOTE_APP_CONFIG,
  payments = [],
  onSignInWithGoogle,
  onSignOut,
}) => {
  const [showWallet, setShowWallet] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [showMessageHistory, setShowMessageHistory] = useState(false);
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showPurchaseHistoryModal, setShowPurchaseHistoryModal] = useState(false);
  const [showRefundPolicyModal, setShowRefundPolicyModal] = useState(false);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Profile Details Edit Form State
  const [editName, setEditName] = useState(profile.name || '');
  const [editBirthday, setEditBirthday] = useState(profile.birthday || '');
  const [editAvatar, setEditAvatar] = useState(profile.avatar || '✨');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2400);
  };

  // Avatar file upload handler (accept only JPEG, PNG, or WebP, max 2 MB, resize to 512px and redraw on canvas)
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const safeDataUrl = await resizeAndRedrawImageOnCanvas(file);
      setEditAvatar(safeDataUrl);
      onUpdateProfile({ avatar: safeDataUrl });
      showToast('Profile photo updated!');
    } catch (err: any) {
      showToast(err?.message || 'Only JPEG, PNG or WebP images up to 2 MB are allowed.');
    } finally {
      e.target.value = '';
    }
  };

  // Save profile details
  const handleSaveProfileDetails = () => {
    onUpdateProfile({
      name: sanitizeName(editName) || 'Story Lover',
      birthday: editBirthday.trim(),
      avatar: editAvatar,
    });
    setShowProfileDetails(false);
    showToast('Save ho gaya!');
  };

  // Share App handler
  const handleShareApp = async () => {
    const shareData = {
      title: 'Kahani AI - Interactive Stories & Roles',
      text: 'Chalo kahaniyon aur doston ke saath mast adda jamate hain Kahani AI par. 100% Free!',
      url: window.location.origin,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled share
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.origin);
        showToast('Link copy ho gaya!');
      } catch {
        showToast('Link: ' + window.location.origin);
      }
    }
  };

  // Rate Us handler
  const handleRateUs = () => {
    setShowRateModal(true);
  };

  // Support handler
  const handleSupport = () => {
    setShowSupportModal(true);
  };

  const progress: UserProgress = getStoredProgress();

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#0B0B0B] text-white overflow-y-auto no-scrollbar pb-28 select-none screen-transition-enter">
      {/* Hidden File Input for Avatar Photo Upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAvatarFileChange}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />

      {/* 1. TOP BAR */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#0B0B0B]/95 backdrop-blur-md border-b border-white/10 pt-safe">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-[12px] bg-[#1F2126] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition active:scale-95 cursor-pointer shadow-sm"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="type-lg font-bold font-brand-serif text-white tracking-tight">
            Profile
          </h1>
        </div>
      </header>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-extrabold type-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="max-w-xl w-full mx-auto px-4 py-4 space-y-5">
        {/* 2. PROFILE CARD */}
        <div
          onClick={() => {
            setEditName(profile.name || '');
            setEditBirthday(profile.birthday || '');
            setEditAvatar(profile.avatar || '✨');
            setShowProfileDetails(true);
          }}
          className="p-4 rounded-[20px] kahani-card hover:border-white/15 flex items-center justify-between cursor-pointer transition active:scale-[0.99] group"
        >
          <div className="flex items-center gap-4 min-w-0">
            {/* Avatar with camera button */}
            <div className="relative flex-shrink-0">
              <div className="w-16 h-16 rounded-[20px] bg-[#1F2126] border border-white/15 overflow-hidden flex items-center justify-center shadow-lg group-hover:border-white/25 transition">
                {profile.avatar && profile.avatar.startsWith('data:') ? (
                  <img src={profile.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl">{profile.avatar || '✨'}</span>
                )}
              </div>

              {/* Small Camera Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-[12px] bg-[#E5173F] text-white flex items-center justify-center shadow-md hover:bg-[#c91235] transition active:scale-90 cursor-pointer"
                title="Change Photo"
                aria-label="Change Photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Profile Info */}
            <div className="min-w-0">
              <h2 className="font-bold type-lg text-white font-brand-serif truncate group-hover:text-amber-200 transition">
                {profile.name || 'Story Lover'}
              </h2>
              <p className="type-xs text-zinc-400 mt-0.5">
                Stories {customCharsCount} • Chats {totalChatsCount}
              </p>
            </div>
          </div>

          <div className="p-2 text-zinc-500 group-hover:text-white transition">
            <ChevronRight className="w-5 h-5" />
          </div>
        </div>

        {/* 2B. GOOGLE ACCOUNT & CLOUD SYNC CARD */}
        <div
          data-testid="profile-auth-status-card"
          className="p-4 rounded-[20px] kahani-card flex items-center justify-between gap-3"
        >
          {firebaseUser ? (
            <>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="type-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-[12px]">
                    Google Synced
                  </span>
                  {remoteConfig.subscriptionMode && isPremiumActive(firestoreUser?.premiumUntil) && (
                    <span className="type-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-[12px] flex items-center gap-1">
                      <Crown className="w-3 h-3" />
                      <span>Active until {formatDateTimeIST(firestoreUser?.premiumUntil)}</span>
                    </span>
                  )}
                </div>
                <div className="type-xs text-zinc-300 font-medium truncate mt-1">
                  {firebaseUser.email || firestoreUser?.email || profile.email}
                </div>
              </div>
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="type-xs font-bold text-amber-300">
                  Guest Account (Limited features)
                </div>
                <div className="type-xs text-zinc-400 mt-0.5">
                  Sign in with Google to back up your coins & streak in the cloud.
                </div>
              </div>
              {onSignInWithGoogle && (
                <button
                  type="button"
                  data-testid="profile-google-signin-btn"
                  disabled={isConnectingGoogle}
                  onClick={async () => {
                    setIsConnectingGoogle(true);
                    try {
                      await onSignInWithGoogle();
                      showToast('Signed in with Google!');
                    } catch (err) {
                      showToast(getFriendlyFirebaseError(err));
                    } finally {
                      setIsConnectingGoogle(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-[12px] bg-white hover:bg-zinc-100 text-zinc-900 font-bold type-xs flex items-center gap-1.5 shadow-sm transition active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5173F]" />
                  <span>{isConnectingGoogle ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* 3. TOTAL COINS BALANCE CARD */}
        <div
          onClick={() => setShowWallet(true)}
          className="relative overflow-hidden rounded-[20px] kahani-card border-amber-500/30 p-6 cursor-pointer hover:border-amber-400/50 transition active:scale-[0.99] group"
        >
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-500/15 blur-2xl pointer-events-none" />

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-[12px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shadow-inner">
                <KahaniCoinIcon className="w-8 h-8" />
              </div>

              <div>
                <span className="type-xs font-bold tracking-wider uppercase text-amber-300 block">
                  Total Coins Balance
                </span>
                <div className="type-xl font-extrabold text-amber-200 font-mono tracking-tight">
                  {profile.coins.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ChevronRight className="w-5 h-5 text-amber-400/70 group-hover:text-amber-300 transition" />
            </div>
          </div>
        </div>

        {/* 4. SETTINGS HEADING & LIST */}
        <div className="space-y-3">
          <h3 className="type-xs font-bold text-zinc-400 uppercase tracking-wider px-1">
            Settings
          </h3>

          {/* Aap kaun ho & Sab stories dikhao directly in Settings */}
          <div className="p-4 rounded-[20px] kahani-card space-y-3">
            <div className="space-y-1">
              <div className="type-sm font-bold text-white">Aap kaun ho</div>
              <p className="type-xs text-zinc-400 leading-snug">
                Isse sirf aapke liye sahi kahaniyaan dikhane ke liye use karte hain. Baad mein Settings mein badal sakte ho.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="profile-gender-male"
                onClick={() => {
                  onUpdateProfile({ gender: 'male' });
                  showToast('Saved: Ladka (For Him stories first)');
                }}
                className={`py-2 px-3 rounded-[12px] font-bold type-xs border transition cursor-pointer ${
                  profile.gender === 'male'
                    ? 'bg-[#E5173F] border-[#E5173F] glow-crimson-btn text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                Ladka
              </button>
              <button
                type="button"
                data-testid="profile-gender-female"
                onClick={() => {
                  onUpdateProfile({ gender: 'female' });
                  showToast('Saved: Ladki (For Her stories first)');
                }}
                className={`py-2 px-3 rounded-[12px] font-bold type-xs border transition cursor-pointer ${
                  profile.gender === 'female'
                    ? 'bg-[#E5173F] border-[#E5173F] glow-crimson-btn text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                Ladki
              </button>
            </div>

            <button
              type="button"
              data-testid="profile-gender-unspecified"
              onClick={() => {
                onUpdateProfile({ gender: 'unspecified' });
                showToast('Saved: Batana nahi chahta/chahti');
              }}
              className={`w-full py-1.5 px-3 rounded-[12px] font-semibold type-xs border transition cursor-pointer ${
                profile.gender === 'unspecified' || !profile.gender
                  ? 'bg-zinc-800 border-white/20 text-white'
                  : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Batana nahi chahta/chahti
            </button>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="type-sm font-semibold text-white">Sab stories dikhao</div>
                <div className="type-xs text-zinc-400">
                  Show all stories (For Him & For Her)
                </div>
              </div>
              <SlidingSwitch
                checked={Boolean(profile.showAllStories)}
                onChange={(next) => {
                  onUpdateProfile({ showAllStories: next });
                  showToast(next ? 'Sab stories dikhao: ON' : 'Sab stories dikhao: OFF');
                }}
                label="Sab stories dikhao"
                testId="profile-show-all-stories-switch"
              />
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="type-sm font-semibold text-white">Sound Effects</div>
                <div className="type-xs text-zinc-400">
                  Coins, celebration fanfare & wheel sounds
                </div>
              </div>
              <SlidingSwitch
                checked={profile.soundEnabled !== false}
                onChange={(next) => {
                  onUpdateProfile({ soundEnabled: next });
                  setSoundMuted(!next);
                  showToast(next ? 'Sound: ON' : 'Sound: OFF');
                }}
                label="Sound Effects"
                testId="profile-sound-switch"
              />
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="type-sm font-semibold text-white">Vibration on Press</div>
                <div className="type-xs text-zinc-400">
                  Short 10 ms haptic feedback on tap
                </div>
              </div>
              <SlidingSwitch
                checked={profile.vibrationEnabled !== false}
                onChange={(next) => {
                  setVibrationPreference(next);
                  onUpdateProfile({ vibrationEnabled: next });
                  if (next) triggerHaptic(10);
                  showToast(next ? 'Vibration: ON' : 'Vibration: OFF');
                }}
                label="Vibration on Press"
                testId="profile-vibration-switch"
              />
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="type-sm font-semibold text-white">Reduced Motion</div>
                <div className="type-xs text-zinc-400">
                  Turn animations into simple fades
                </div>
              </div>
              <SlidingSwitch
                checked={Boolean(profile.reducedMotion)}
                onChange={(next) => {
                  setReducedMotionPreference(next);
                  onUpdateProfile({ reducedMotion: next });
                  showToast(next ? 'Reduced Motion: ON' : 'Reduced Motion: OFF');
                }}
                label="Reduced Motion"
                testId="profile-reduced-motion-switch"
              />
            </div>
          </div>

          <div className="rounded-[20px] kahani-card divide-y divide-white/10 overflow-hidden">
            {/* 1. Profile Details */}
            <button
              onClick={() => {
                setEditName(profile.name || '');
                setEditBirthday(profile.birthday || '');
                setEditAvatar(profile.avatar || '✨');
                setShowProfileDetails(true);
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Profile Details</div>
                  <div className="type-xs text-zinc-400">Name, avatar, language, birthday</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 2. Message History */}
            <button
              onClick={() => {
                if (onOpenChats) {
                  onOpenChats();
                } else {
                  setShowMessageHistory(true);
                }
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Message History</div>
                  <div className="type-xs text-zinc-400">{totalChatsCount} Active conversations</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 3. My Stories (Studio creations) */}
            <button
              onClick={() => {
                if (onOpenStudio) {
                  onOpenStudio();
                } else if (onOpenCreate) {
                  onOpenCreate();
                }
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-[#E5173F]">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">My Stories</div>
                  <div className="type-xs text-zinc-400">{customCharsCount} Studio creations & characters</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 4. Badges and Levels */}
            <button
              onClick={() => setShowBadges(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-amber-400">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Badges and Levels</div>
                  <div className="type-xs text-zinc-400">
                    Level {progress.level || 1} • {progress.unlockedBadgeIds?.length || 0}/12 Badges
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 5. Rate us */}
            <button
              onClick={handleRateUs}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-[#E5173F]">
                  <Star className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Rate us</div>
                  <div className="type-xs text-zinc-400">Support our 100% free app</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 6. Support */}
            <button
              onClick={handleSupport}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <LifeBuoy className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Support</div>
                  <div className="type-xs text-zinc-400">Contact helpdesk & email support</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 7. FAQ */}
            <button
              onClick={() => {
                if (onOpenFaq) onOpenFaq();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">FAQ</div>
                  <div className="type-xs text-zinc-400">Frequently asked questions</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 8. Terms of Service */}
            <button
              onClick={() => {
                if (onOpenTerms) onOpenTerms();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Terms of Service</div>
                  <div className="type-xs text-zinc-400">App usage terms & safety</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 9. Privacy Policy */}
            <button
              onClick={() => {
                if (onOpenPrivacy) onOpenPrivacy();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Privacy Policy</div>
                  <div className="type-xs text-zinc-400">India DPDP Act 2023 & local data</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 10. Share App */}
            <button
              onClick={handleShareApp}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Share App</div>
                  <div className="type-xs text-zinc-400">Invite friends to Kahani AI</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 11. Account setting */}
            <button
              onClick={() => setShowAccountSettings(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">Account setting</div>
                  <div className="type-xs text-zinc-400">Language, theme, clear chats, delete data</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* CONDITIONAL: Purchase History & Refund Policy */}
            {remoteConfig.subscriptionMode && (
              <>
                <button
                  data-testid="profile-purchase-history-btn"
                  onClick={() => setShowPurchaseHistoryModal(true)}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="type-sm font-semibold text-white">My payments</div>
                      <div className="type-xs text-zinc-400">Your UPI payment submissions</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </button>

                <button
                  data-testid="profile-refund-policy-btn"
                  onClick={() => setShowRefundPolicyModal(true)}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                      <FileCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="type-sm font-semibold text-white">Refund Policy</div>
                      <div className="type-xs text-zinc-400">UPI verification & refund terms</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </button>
              </>
            )}

            {/* About row under Settings showing Version X.Y.Z (build N) */}
            <button
              type="button"
              data-testid="profile-settings-about-row"
              onClick={() => {
                if (onOpenAbout) onOpenAbout();
              }}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-800/40 transition active:bg-zinc-800/60 text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-zinc-800 flex items-center justify-center text-zinc-300">
                  <Sparkles className="w-4 h-4 text-[#E5173F]" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-white">About</div>
                  <div
                    data-testid="profile-about-version-label"
                    className="type-xs text-zinc-400 font-mono"
                  >
                    {APP_VERSION_LABEL}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>

            {/* 12. Log out */}
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#E5173F]/10 transition active:bg-[#E5173F]/20 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-[12px] bg-[#E5173F]/10 flex items-center justify-center text-[#E5173F] group-hover:bg-[#E5173F]/20 transition">
                  <LogOut className="w-4 h-4 text-[#E5173F]" />
                </div>
                <div>
                  <div className="type-sm font-semibold text-[#E5173F]">Log out</div>
                  <div className="type-xs text-zinc-400">Sign out or switch account</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#E5173F]/60" />
            </button>
          </div>
        </div>

        {/* 5. FOOTER */}
        <footer className="pt-6 pb-4 text-center type-xs text-zinc-500 space-y-1.5 border-t border-white/10 mt-6">
          <p className="text-zinc-400 font-medium">
            Made with love in West Bengal, India by Jayed
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap type-xs text-zinc-500">
            <span data-testid="profile-footer-version-label">{APP_VERSION_LABEL}</span>
            <span>•</span>
            <span className="font-mono">{profile.userId || 'KHN-7A89F2'}</span>
            <span>•</span>
            <span>{profile.email || 'Guest Account'}</span>
            <span>•</span>
            <span>Joined {profile.joinedDate || 'Nov 2026'}</span>
          </div>
          <p className="type-xs text-zinc-400 font-semibold pt-1">
            Developed by Jayed
          </p>
        </footer>
      </div>

      {/* MODAL 1: PROFILE DETAILS MODAL */}
      {showProfileDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowProfileDetails(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="type-lg font-bold text-white font-brand-serif">
              Profile Details
            </h3>

            {/* Avatar Row */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-[20px] bg-zinc-900 border border-white/15 flex items-center justify-center overflow-hidden">
                  {editAvatar.startsWith('data:') ? (
                    <img src={editAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl">{editAvatar}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 p-1 rounded-[12px] bg-[#E5173F] text-white"
                  title="Upload Photo"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>

              {/* Avatar Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {['✨', '👑', '🔥', '🌸', '☕', '🎭', '🚀', '🌟'].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEditAvatar(em)}
                    className={`w-8 h-8 rounded-[12px] border text-base flex items-center justify-center transition active:scale-90 ${
                      editAvatar === em ? 'border-[#E5173F] bg-[#E5173F]/20' : 'border-white/10 bg-zinc-900'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Name Input */}
            <div>
              <label className="type-xs font-semibold text-zinc-400 block mb-1">
                Your Name
              </label>
              <input
                type="text"
                maxLength={40}
                value={editName}
                onChange={(e) => setEditName(e.target.value.slice(0, 40))}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 bg-zinc-900 border border-white/10 rounded-[12px] text-white type-sm focus:outline-none focus:border-[#E5173F]"
              />
            </div>

            {/* Preferred Language */}
            <div>
              <label className="type-xs font-semibold text-zinc-400 block mb-1">
                Story & Chat Language
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowProfileDetails(false);
                  if (onOpenLanguagePicker) onOpenLanguagePicker();
                }}
                className="w-full px-4 py-2.5 bg-zinc-900 border border-white/10 rounded-[12px] text-white type-sm flex items-center justify-between hover:border-white/20 transition"
              >
                <span>{profile.preferredLanguage}</span>
                <span className="type-xs text-[#E5173F] font-bold">Change</span>
              </button>
            </div>

            {/* Birthday Optional */}
            <div>
              <label className="type-xs font-semibold text-zinc-400 block mb-1">
                Birthday (Optional)
              </label>
              <input
                type="date"
                value={editBirthday}
                onChange={(e) => setEditBirthday(e.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-900 border border-white/10 rounded-[12px] text-white type-sm focus:outline-none focus:border-[#E5173F]"
              />
              <span className="type-xs text-zinc-500 mt-1 block">
                Used to celebrate with your favorite characters!
              </span>
            </div>

            <button
              onClick={handleSaveProfileDetails}
              className="w-full py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-sm transition active:scale-95 cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: MESSAGE HISTORY MODAL */}
      {showMessageHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4 max-h-[85vh] flex flex-col">
            <button
              onClick={() => setShowMessageHistory(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="type-lg font-bold text-white font-brand-serif">
              Message History
            </h3>

            <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-1">
              {Object.keys(conversations).length === 0 ? (
                <div className="text-center py-8 text-zinc-500 type-xs">
                  No chat history yet. Start your first conversation on Home!
                </div>
              ) : (
                Object.values(conversations).map((conv) => (
                  <div
                    key={conv.characterId}
                    className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 flex items-center justify-between"
                  >
                    <div>
                      <div className="type-sm font-bold text-white">
                        Character ID: {conv.characterId}
                      </div>
                      <div className="type-xs text-zinc-400">
                        {conv.messages?.length || 0} messages • {conv.mode} mode
                      </div>
                    </div>
                    <span className="type-xs text-zinc-500 font-mono">
                      {new Date(conv.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>

            {onOpenChats && (
              <button
                onClick={() => {
                  setShowMessageHistory(false);
                  onOpenChats();
                }}
                className="w-full py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-sm transition active:scale-95"
              >
                Go to Chats Tab
              </button>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: ACCOUNT SETTING MODAL */}
      {showAccountSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowAccountSettings(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="type-lg font-bold text-white font-brand-serif">
              Account Setting
            </h3>

            <div className="space-y-3 pt-2">
              {/* Language */}
              <div className="flex items-center justify-between p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <div className="flex items-center gap-2.5">
                  <Globe2 className="w-4 h-4 text-zinc-400" />
                  <div>
                    <div className="type-sm font-semibold text-white">Language</div>
                    <div className="type-xs text-zinc-400">{profile.preferredLanguage}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowAccountSettings(false);
                    if (onOpenLanguagePicker) onOpenLanguagePicker();
                  }}
                  className="px-3 py-1 rounded-[12px] bg-zinc-800 type-xs font-semibold text-zinc-300 hover:text-white"
                >
                  Change
                </button>
              </div>

              {/* Theme */}
              <div className="flex items-center justify-between p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <div className="flex items-center gap-2.5">
                  {profile.theme === 'dark' ? (
                    <Moon className="w-4 h-4 text-zinc-300" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-400" />
                  )}
                  <div>
                    <div className="type-sm font-semibold text-white">Theme</div>
                    <div className="type-xs text-zinc-400">Currently {profile.theme}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const nextTheme = profile.theme === 'dark' ? 'light' : 'dark';
                    onUpdateProfile({ theme: nextTheme });
                  }}
                  className="px-3 py-1 rounded-[12px] bg-zinc-800 type-xs font-semibold text-zinc-300 hover:text-white"
                >
                  Switch to {profile.theme === 'dark' ? 'Light' : 'Dark'}
                </button>
              </div>

              {/* Clear chat history */}
              <div className="flex items-center justify-between p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <div>
                  <div className="type-sm font-semibold text-white">Clear Chat History</div>
                  <div className="type-xs text-zinc-400">Removes active chats from this device</div>
                </div>
                <button
                  onClick={() => {
                    if (onClearAllChats) {
                      onClearAllChats();
                      showToast('All chat history cleared!');
                    }
                  }}
                  className="px-3 py-1 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/30 text-[#E5173F] type-xs font-semibold hover:bg-[#E5173F]/20 cursor-pointer"
                >
                  Clear Chats
                </button>
              </div>

              {/* Download my data */}
              <div className="flex items-center justify-between p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                <div>
                  <div className="type-sm font-semibold text-white">Download my data</div>
                  <div className="type-xs text-zinc-400">JSON file of your record & saved chats</div>
                </div>
                <button
                  onClick={() => {
                    downloadUserDataJson(firestoreUser);
                    showToast('Data downloaded!');
                  }}
                  className="px-3 py-1 rounded-[12px] bg-teal-500/20 border border-teal-500/40 text-teal-300 type-xs font-semibold hover:bg-teal-500/30 cursor-pointer flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download my data</span>
                </button>
              </div>

              {/* Open Full AI Status & Advanced Settings */}
              {onOpenSettings && (
                <button
                  onClick={() => {
                    setShowAccountSettings(false);
                    onOpenSettings();
                  }}
                  className="w-full py-2.5 px-4 rounded-[12px] bg-zinc-900 hover:bg-zinc-800 border border-white/10 type-xs font-semibold text-zinc-200 flex items-center justify-between transition cursor-pointer"
                >
                  <span>AI Status & Advanced AI Settings</span>
                  <ChevronRight className="w-4 h-4 text-zinc-400" />
                </button>
              )}

              {/* Delete all my data */}
              <div className="p-4 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/30 space-y-2">
                <div className="flex items-center gap-2 text-[#E5173F]">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="type-xs font-bold uppercase tracking-wider">Danger Zone</span>
                </div>
                <p className="type-xs text-zinc-400 leading-relaxed">
                  Clears localStorage, IndexedDB, and deletes your own Firestore record.
                </p>
                <button
                  onClick={() => {
                    setShowAccountSettings(false);
                    setShowDeleteConfirm(true);
                  }}
                  className="w-full py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition active:scale-95"
                >
                  Delete all my data
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE ACCOUNT CONFIRMATION */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="max-w-md w-full kahani-card border-[#E5173F]/40 rounded-[20px] p-6 relative space-y-4">
            <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/20 border border-[#E5173F]/40 flex items-center justify-center text-[#E5173F] mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="type-lg font-bold text-white font-brand-serif">
                Delete Account & Erase All Data?
              </h3>
              <p className="type-xs text-zinc-300 leading-relaxed">
                WARNING: This action is permanent and cannot be undone. All your custom characters, story coins, streak records, drafts, and chats will be immediately erased.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => {
                  if (onClearAllData) {
                    onClearAllData();
                  }
                  setShowDeleteConfirm(false);
                }}
                className="flex-1 py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition active:scale-95"
              >
                Yes, Permanently Delete
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-5 py-3 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 type-xs font-semibold transition active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: LOGOUT CONFIRMATION */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4 text-center">
            <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/20 flex items-center justify-center text-[#E5173F] mx-auto">
              <LogOut className="w-6 h-6" />
            </div>

            <h3 className="type-lg font-bold text-white font-brand-serif">
              Log out of Kahani AI?
            </h3>
            <p className="type-xs text-zinc-400">
              Your profile and stories remain safely stored locally on your device.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={async () => {
                  setShowLogoutConfirm(false);
                  try {
                    if (onSignOut) {
                      await onSignOut();
                    }
                    showToast('You have logged out safely.');
                    if (onBack) onBack();
                  } catch (err) {
                    showToast(getFriendlyFirebaseError(err));
                  }
                }}
                className="flex-1 py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-xs transition active:scale-95"
              >
                Confirm Log Out
              </button>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="px-5 py-3 rounded-[12px] bg-zinc-800 text-zinc-300 type-xs font-semibold transition active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: SUPPORT MODAL */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowSupportModal(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-[#E5173F]/15 border border-[#E5173F]/30 flex items-center justify-center text-[#E5173F]">
                <LifeBuoy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="type-lg font-bold text-white font-brand-serif">
                  Support & Helpdesk
                </h3>
                <p className="type-xs text-zinc-400">We are here to assist you anytime</p>
              </div>
            </div>

            <div className="space-y-2.5 type-xs text-zinc-300 leading-relaxed bg-zinc-900 p-4 rounded-[12px] border border-white/10">
              <p>
                Have a question, feedback, or need help with custom characters? Contact our support desk directly:
              </p>
              <div className="p-2.5 rounded-[12px] bg-black/60 border border-white/10 text-amber-300 font-mono text-center font-bold">
                {(remoteConfig.supportLink || DAILY_STREAK_CONFIG.supportEmail).replace(/^mailto:/i, '')}
              </div>
            </div>

            <button
              onClick={() => {
                const link = remoteConfig.supportLink || `mailto:${DAILY_STREAK_CONFIG.supportEmail}`;
                window.location.href = link.startsWith('http') || link.startsWith('mailto:')
                  ? link
                  : `mailto:${link}?subject=Kahani%20AI%20Support`;
              }}
              className="w-full py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-xs transition active:scale-95"
            >
              Contact Support
            </button>
          </div>
        </div>
      )}

      {/* MODAL 6B: MY PAYMENTS MODAL */}
      {showPurchaseHistoryModal && remoteConfig.subscriptionMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowPurchaseHistoryModal(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="type-lg font-bold text-white font-brand-serif">My payments</h3>
              <p className="type-xs text-zinc-400 mt-1">
                We check every payment by hand. This usually takes up to one day.
              </p>
            </div>
            <div className="p-2.5 rounded-[12px] bg-amber-500/10 border border-amber-500/30 space-y-1">
              <p className="type-xs font-semibold text-amber-200 leading-relaxed">
                {CANONICAL_UPI_SAFETY_TEXT}
              </p>
              {getUpiSafetyText(profile?.preferredLanguage || firestoreUser?.language) !== CANONICAL_UPI_SAFETY_TEXT && (
                <p className="type-xs text-amber-300/90 leading-relaxed">
                  {getUpiSafetyText(profile?.preferredLanguage || firestoreUser?.language)}
                </p>
              )}
            </div>
            {payments.length === 0 ? (
              <p className="type-xs text-zinc-400 py-4 text-center">
                No payment records found for your account.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {payments.map((p) => {
                  const statusLabel =
                    p.status === 'approved'
                      ? 'Approved'
                      : p.status === 'rejected'
                      ? 'Rejected'
                      : 'Pending';
                  const rejectMessage = (p.rejectNote || p.rejectionReason || '').trim();
                  const displayPrice =
                    typeof p.amountInr === 'number' ? p.amountInr : p.amount ?? 0;

                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 space-y-1.5 type-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">
                            {p.planName} (₹{displayPrice})
                          </div>
                          <div className="type-xs font-mono text-zinc-400">
                            UTR: {p.utr}
                            {p.paymentCode ? ` • Note: ${p.paymentCode}` : ''}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-[12px] type-xs font-bold ${
                            p.status === 'approved'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : p.status === 'rejected'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      {p.status === 'pending' && (
                        <div className="type-xs text-zinc-400">
                          We check every payment by hand. This usually takes up to one day.
                        </div>
                      )}
                      {p.status === 'rejected' && rejectMessage && (
                        <div className="type-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-[8px] px-2.5 py-1.5">
                          Reject note: {rejectMessage}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 6C: REFUND POLICY MODAL */}
      {showRefundPolicyModal && remoteConfig.subscriptionMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4">
            <button
              onClick={() => setShowRefundPolicyModal(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="type-lg font-bold text-white font-brand-serif">Refund Policy</h3>
            <p className="type-xs text-zinc-300 leading-relaxed">
              UPI payments are verified using your 12-digit UTR number. If your plan is not activated within 24 hours or in case of an accidental duplicate payment, please contact support with your UTR for a prompt refund.
            </p>
          </div>
        </div>
      )}

      {/* MODAL 7: RATE US THANK YOU MODAL */}
      {showRateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="max-w-md w-full kahani-card rounded-[20px] p-6 relative space-y-4 text-center">
            <button
              onClick={() => setShowRateModal(false)}
              className="absolute top-4 right-4 p-2 rounded-[12px] bg-zinc-800 text-zinc-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="w-6 h-6 fill-amber-400" />
              ))}
            </div>
            <h3 className="type-lg font-bold text-white font-brand-serif">
              Thank You for Loving Kahani AI!
            </h3>
            <p className="type-xs text-zinc-300 leading-relaxed">
              Your encouragement means the world to our small creative team. Kahani AI is 100% free with zero paywalls, powered by community love!
            </p>

            <button
              onClick={() => setShowRateModal(false)}
              className="w-full py-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-xs transition active:scale-95"
            >
              Bas pyaar banaye rakho!
            </button>
          </div>
        </div>
      )}

      {/* Badges Modal */}
      <BadgesModal
        isOpen={showBadges}
        onClose={() => setShowBadges(false)}
        progress={progress}
        language={profile.preferredLanguage}
      />

      {/* Wallet History Modal */}
      <WalletHistoryModal
        isOpen={showWallet}
        onClose={() => setShowWallet(false)}
        coins={profile.coins}
      />
    </div>
  );
};
