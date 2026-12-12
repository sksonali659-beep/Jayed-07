import React, { useState, useEffect } from 'react';
import { UserProfile, Character } from '../types';
import {
  X,
  Trash2,
  Moon,
  Sun,
  Sparkles,
  AlertTriangle,
  HelpCircle,
  Image as ImageIcon,
  AlertCircle,
  CheckCircle2,
  Download,
  KeyRound,
} from 'lucide-react';
import {
  getImageStats,
  getStorageUsage,
  ImageStats,
  recordAIRequestSent,
  recordAIReplyReceived,
  recordAIError,
  saveImageStats,
} from '../portraitStorage';
import { downloadUserDataJson } from '../storage';
import { secureApiFetch } from '../aiClient';
import {
  getUserGeminiKey,
  saveUserGeminiKey,
  removeUserGeminiKey,
  isUserGeminiKeyRemembered,
  getMaskedUserGeminiKey,
  toFriendlyUserError,
} from '../utils/security';
import { SlidingSwitch } from './MicroInteractionWidgets';
import {
  setReducedMotionPreference,
  setVibrationPreference,
  triggerHaptic,
} from '../utils/microInteractions';
import { setSoundMuted } from '../soundEngine';
import { APP_VERSION_LABEL } from '../version';

interface SettingsModalProps {
  profile: UserProfile;
  characters?: Character[];
  firestoreUserRecord?: Record<string, any> | null;
  onUpdateProfile: (updated: Partial<UserProfile>) => void;
  onClearAllChats: () => void;
  onClearAllData?: () => void;
  onClose: () => void;
  onOpenLanguagePicker: () => void;
  onOpenAbout?: () => void;
  onOpenPrivacy?: () => void;
  onOpenTerms?: () => void;
  onOpenFaq?: () => void;
  onGenerateMissingPortraits?: () => void;
  isBatchGeneratingPortraits?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  firestoreUserRecord,
  onUpdateProfile,
  onClearAllChats,
  onClearAllData,
  onClose,
  onOpenLanguagePicker,
  onOpenAbout,
  onOpenPrivacy,
  onOpenTerms,
  onOpenFaq,
  onGenerateMissingPortraits,
  isBatchGeneratingPortraits = false,
}) => {
  const [imageStats, setImageStats] = useState<ImageStats>(getImageStats());
  const [storageUsage, setStorageUsage] = useState<string>('0 KB');
  const [aiTestResult, setAiTestResult] = useState<{
    loading: boolean;
    success?: boolean;
    reply?: string;
    error?: string;
    modelUsed?: string;
    timestamp?: string;
  } | null>(null);
  const [testResult, setTestResult] = useState<{
    loading: boolean;
    success?: boolean;
    imageUrl?: string;
    error?: string;
    modelUsed?: string;
  } | null>(null);

  // Confirmation states (in-app, no window.confirm)
  const [showGenerateMissingConfirm, setShowGenerateMissingConfirm] = useState(false);
  const [showClearChatsConfirm, setShowClearChatsConfirm] = useState(false);
  const [showDeleteAllDataConfirm, setShowDeleteAllDataConfirm] = useState(false);
  const [dataDownloadedMsg, setDataDownloadedMsg] = useState(false);

  // User Gemini Key state (sessionStorage by default, optional localStorage when "Remember on this device" is checked)
  const [keyInputDraft, setKeyInputDraft] = useState('');
  const [rememberKeyOnDevice, setRememberKeyOnDevice] = useState<boolean>(() =>
    isUserGeminiKeyRemembered()
  );
  const [maskedSavedKey, setMaskedSavedKey] = useState<string | null>(() =>
    getMaskedUserGeminiKey()
  );

  useEffect(() => {
    const refreshLocalStats = () => setImageStats(getImageStats());
    refreshLocalStats();
    getStorageUsage().then((res) => {
      setStorageUsage(res.formatted);
    });

    // Also sync server-side diagnostics if server recorded newer counts or errors
    secureApiFetch('/api/ai/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((serverDiag) => {
        if (!serverDiag) return;
        const local = getImageStats();
        const merged = saveImageStats({
          modelUsed: serverDiag.modelUsed || local.modelUsed || 'gemini-3.8-flash',
          requestsSentToday: Math.max(
            local.requestsSentToday || 0,
            Number(serverDiag.requestsSentToday) || 0
          ),
          repliesReceivedToday: Math.max(
            local.repliesReceivedToday || 0,
            Number(serverDiag.repliesReceivedToday) || 0
          ),
          errorsToday: Math.max(
            local.errorsToday || 0,
            Number(serverDiag.errorsToday) || 0
          ),
          lastError: serverDiag.lastError || local.lastError || null,
          lastErrorTime: serverDiag.lastErrorTime || local.lastErrorTime || null,
        });
        setImageStats(merged);
      })
      .catch(() => {});

    window.addEventListener('kahani-ai-status-updated', refreshLocalStats);
    return () => {
      window.removeEventListener('kahani-ai-status-updated', refreshLocalStats);
    };
  }, []);

  // Requirement 4: "Test AI" button that sends "Say a new random short sentence in Hinglish"
  // and shows the exact reply or the exact error.
  const handleTestAI = async () => {
    setAiTestResult({ loading: true });
    recordAIRequestSent('gemini-3.8-flash');
    setImageStats(getImageStats());

    try {
      const res = await secureApiFetch('/api/ai/test', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
        body: JSON.stringify({
          prompt: 'Say a new random short sentence in Hinglish',
        }),
      });

      const data = await res.json().catch(() => null);
      const modelUsed = data?.modelUsed || 'gemini-3.8-flash';

      if (res.ok && data?.success && data?.reply) {
        const updated = recordAIReplyReceived(modelUsed);
        setImageStats(updated);
        setAiTestResult({
          loading: false,
          success: true,
          reply: data.reply,
          modelUsed,
          timestamp: data.timestamp,
        });
      } else {
        const exactErr = toFriendlyUserError(
          data?.error || data?.message || `HTTP ${res.status}`,
          'Could not complete AI test right now.'
        );
        const updated = recordAIError(modelUsed, exactErr, data?.errorTime);
        setImageStats(updated);
        setAiTestResult({
          loading: false,
          success: false,
          error: exactErr,
          modelUsed,
          timestamp: data?.errorTime,
        });
      }
    } catch (err: any) {
      const exactErr = toFriendlyUserError(err, 'Network request failed');
      const updated = recordAIError('gemini-3.8-flash', exactErr);
      setImageStats(updated);
      setAiTestResult({
        loading: false,
        success: false,
        error: exactErr,
        modelUsed: 'gemini-3.8-flash',
      });
    }
  };

  const handleTestImageGeneration = async () => {
    setTestResult({ loading: true });
    try {
      const res = await secureApiFetch('/api/character/test-image-generation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.imageUrl) {
        setTestResult({
          loading: false,
          success: true,
          imageUrl: data.imageUrl,
          modelUsed: data.modelUsed || 'gemini-3.1-flash-lite-image',
        });
        setImageStats(getImageStats());
        getStorageUsage().then((u) => setStorageUsage(u.formatted));
      } else {
        const errText = toFriendlyUserError(
          data?.error || `Request failed with status ${res.status}`,
          'Could not generate test image right now.'
        );
        setTestResult({
          loading: false,
          success: false,
          error: errText,
          modelUsed: data?.modelUsed || 'gemini-3.1-flash-lite-image',
        });
        setImageStats(getImageStats());
      }
    } catch (e: any) {
      setTestResult({
        loading: false,
        success: false,
        error: toFriendlyUserError(e, 'Network request failed'),
        modelUsed: 'gemini-3.1-flash-lite-image',
      });
      setImageStats(getImageStats());
    }
  };

  const handleSaveCustomKey = () => {
    const clean = keyInputDraft.trim();
    if (!clean) return;
    saveUserGeminiKey(clean, rememberKeyOnDevice);
    setKeyInputDraft('');
    setMaskedSavedKey(getMaskedUserGeminiKey());
  };

  const handleToggleRememberKey = (checked: boolean) => {
    setRememberKeyOnDevice(checked);
    const currentKey = getUserGeminiKey();
    if (currentKey) {
      saveUserGeminiKey(currentKey, checked);
      setMaskedSavedKey(getMaskedUserGeminiKey());
    }
  };

  const handleRemoveCustomKey = () => {
    removeUserGeminiKey();
    setKeyInputDraft('');
    setRememberKeyOnDevice(false);
    setMaskedSavedKey(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto no-scrollbar rounded-3xl bg-[#161626] border border-zinc-800 p-6 shadow-2xl text-white space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Settings Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Kahani AI Logo"
              className="w-8 h-8 rounded-xl object-contain"
              title="Kahani AI"
            />
            <h3 className="text-base font-bold font-['Outfit'] text-white">App Settings</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options */}
        <div className="space-y-3 text-xs">
          {/* Requirement 1: Aap kaun ho (Gender choice in Settings) */}
          <div
            data-testid="settings-gender-card"
            className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2.5"
          >
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Aap kaun ho</div>
              <div className="text-zinc-400 mt-0.5 text-[11px]">
                Isse sirf aapke liye sahi kahaniyaan dikhane ke liye use karte hain. Baad mein Settings mein badal sakte ho.
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="settings-gender-male"
                onClick={() => onUpdateProfile({ gender: 'male' })}
                className={`py-2 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                  profile.gender === 'male'
                    ? 'bg-[#E5173F] border-[#E5173F] text-white shadow-sm'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white'
                }`}
              >
                Ladka
              </button>
              <button
                type="button"
                data-testid="settings-gender-female"
                onClick={() => onUpdateProfile({ gender: 'female' })}
                className={`py-2 px-3 rounded-xl font-bold text-xs border transition cursor-pointer ${
                  profile.gender === 'female'
                    ? 'bg-[#E5173F] border-[#E5173F] text-white shadow-sm'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white'
                }`}
              >
                Ladki
              </button>
            </div>
            <button
              type="button"
              data-testid="settings-gender-unspecified"
              onClick={() => onUpdateProfile({ gender: 'unspecified' })}
              className={`w-full py-1.5 px-3 rounded-xl font-semibold text-[11px] border transition cursor-pointer ${
                profile.gender === 'unspecified' || !profile.gender
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Batana nahi chahta/chahti
            </button>
          </div>

          {/* Requirement 1: Switch "Sab stories dikhao" (OFF by default) */}
          <div
            data-testid="settings-show-all-stories-card"
            className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Sab stories dikhao</div>
              <div className="text-zinc-400 mt-0.5 text-[11px]">
                Show all stories (For Him & For Her) without gender filter
              </div>
            </div>
            <SlidingSwitch
              checked={Boolean(profile.showAllStories)}
              onChange={(next) => onUpdateProfile({ showAllStories: next })}
              label="Sab stories dikhao"
              testId="settings-show-all-stories-switch"
            />
          </div>

          {/* Language */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Dialogue Language</div>
              <div className="text-zinc-400 mt-0.5">Controls AI replies</div>
            </div>
            <button
              onClick={() => {
                onClose();
                onOpenLanguagePicker();
              }}
              className="px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300 font-bold hover:bg-purple-600/40 transition"
            >
              {profile.preferredLanguage}
            </button>
          </div>

          {/* Theme */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Theme Mode</div>
              <div className="text-zinc-400 mt-0.5">Dark or light appearance</div>
            </div>
            <button
              onClick={() =>
                onUpdateProfile({ theme: profile.theme === 'dark' ? 'light' : 'dark' })
              }
              className="px-3 py-1.5 rounded-xl bg-zinc-800 border border-zinc-700 text-teal-300 font-medium hover:bg-zinc-750 transition flex items-center gap-1.5"
            >
              {profile.theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{profile.theme === 'dark' ? 'Dark' : 'Light'}</span>
            </button>
          </div>

          {/* Voice Narration */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Auto Voice Speech</div>
              <div className="text-zinc-400 mt-0.5">Web Speech synthesis narration</div>
            </div>
            <SlidingSwitch
              checked={Boolean(profile.ttsVoiceEnabled)}
              onChange={(next) => onUpdateProfile({ ttsVoiceEnabled: next })}
              label="Auto Voice Speech"
              testId="settings-tts-switch"
            />
          </div>

          {/* Sound Effects WebAudio */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Sound Effects (WebAudio)</div>
              <div className="text-zinc-400 mt-0.5">Coins, fanfare, and wheel ticks</div>
            </div>
            <SlidingSwitch
              checked={profile.soundEnabled !== false}
              onChange={(nextVal) => {
                onUpdateProfile({ soundEnabled: nextVal });
                setSoundMuted(!nextVal);
              }}
              label="Sound Effects"
              testId="settings-sound-switch"
            />
          </div>

          {/* Vibration (10ms Haptics) */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Vibration on Press</div>
              <div className="text-zinc-400 mt-0.5">Short 10 ms haptic feedback on tap</div>
            </div>
            <SlidingSwitch
              checked={profile.vibrationEnabled !== false}
              onChange={(nextVal) => {
                setVibrationPreference(nextVal);
                onUpdateProfile({ vibrationEnabled: nextVal });
                if (nextVal) triggerHaptic(10);
              }}
              label="Vibration on Press"
              testId="settings-vibration-switch"
            />
          </div>

          {/* Reduced Motion */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Reduced Motion</div>
              <div className="text-zinc-400 mt-0.5">Use simple fades instead of spring motion</div>
            </div>
            <SlidingSwitch
              checked={Boolean(profile.reducedMotion)}
              onChange={(nextVal) => {
                setReducedMotionPreference(nextVal);
                onUpdateProfile({ reducedMotion: nextVal });
              }}
              label="Reduced Motion"
              testId="settings-reduced-motion-switch"
            />
          </div>

          {/* Font Size Selector */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Dialogue Font Size</div>
              <div className="text-zinc-400 mt-0.5">Adjust text comfort for Bengali & Hindi</div>
            </div>
            <div className="flex items-center gap-1 bg-zinc-800 p-1 rounded-xl">
              {(['small', 'medium', 'large'] as const).map((fs) => (
                <button
                  key={fs}
                  onClick={() => onUpdateProfile({ fontSize: fs })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition ${
                    (profile.fontSize || 'medium') === fs
                      ? 'bg-teal-500 text-black shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {fs}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Story Default Speed */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Auto Story Speed</div>
              <div className="text-zinc-400 mt-0.5">Time between autonomous story parts</div>
            </div>
            <div className="flex items-center gap-1 bg-zinc-800 p-1 rounded-xl">
              {[
                { id: 'slow', label: 'Slow (14s)' },
                { id: 'normal', label: 'Normal (10s)' },
                { id: 'fast', label: 'Fast (7s)' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => onUpdateProfile({ autoStorySpeed: s.id as any })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    (profile.autoStorySpeed || 'normal') === s.id
                      ? 'bg-amber-400 text-black shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Story Batch Limit */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Auto Story Limit</div>
              <div className="text-zinc-400 mt-0.5">Auto-pause to preserve free AI quota</div>
            </div>
            <div className="flex items-center gap-1 bg-zinc-800 p-1 rounded-xl">
              {([5, 10, 20] as const).map((count) => (
                <button
                  key={count}
                  onClick={() => onUpdateProfile({ autoStoryMaxParts: count })}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    (profile.autoStoryMaxParts || 10) === count
                      ? 'bg-[#E5173F] text-white shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {count} parts
                </button>
              ))}
            </div>
          </div>

          {/* Daily Notifications */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">Daily Reminder</div>
              <div className="text-zinc-400 mt-0.5">"Your friend is waiting" notification</div>
            </div>
            <button
              onClick={() => {
                const nextVal = !profile.notificationsEnabled;
                onUpdateProfile({ notificationsEnabled: nextVal });

                if (nextVal && 'Notification' in window && Notification.permission !== 'granted') {
                  Notification.requestPermission().catch(() => {});
                }
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                profile.notificationsEnabled
                  ? 'bg-purple-500 text-white'
                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
              }`}
            >
              {profile.notificationsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* 18+ Age Confirmation Toggle */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">18+ Confirmation</div>
              <div className="text-zinc-400 mt-0.5">Confirm adult for mature character themes</div>
            </div>
            <button
              onClick={() => onUpdateProfile({ isAdult: !profile.isAdult })}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                profile.isAdult
                  ? 'bg-emerald-500 text-black'
                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
              }`}
            >
              {profile.isAdult ? '18+ YES' : 'NO'}
            </button>
          </div>

          {/* AI Usage Tracker Today (Asia/Kolkata) */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-semibold text-zinc-200 text-sm">AI Requests Used Today</div>
              <div className="text-zinc-400 mt-0.5">Resets midnight IST (Asia/Kolkata)</div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
              {profile.aiRequestsUsedToday || 0} reqs
            </span>
          </div>

          {/* Custom Gemini API Key Field (Requirement 5: sessionStorage by default, Remember on this device checkbox, masked last 4 chars, Remove my key button) */}
          <div
            className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2.5"
            data-testid="settings-gemini-key-card"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-zinc-200 text-sm flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-teal-400" />
                  <span>Custom Gemini API Key</span>
                </div>
                <div className="text-zinc-400 mt-0.5 text-[11px]">
                  Kept in sessionStorage by default. Never shown again after saving.
                </div>
              </div>
            </div>

            {maskedSavedKey ? (
              <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-teal-500/30 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-zinc-400">Saved key (last 4 characters):</div>
                  <div
                    className="font-mono text-xs text-teal-300 font-bold"
                    data-testid="masked-gemini-key"
                  >
                    {maskedSavedKey}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="remove-my-key-btn"
                  onClick={handleRemoveCustomKey}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 font-semibold text-[11px] transition cursor-pointer"
                >
                  Remove my key
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  data-testid="gemini-key-input"
                  value={keyInputDraft}
                  onChange={(e) => setKeyInputDraft(e.target.value)}
                  placeholder="Paste Gemini API key (optional)"
                  autoComplete="off"
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                />
                <button
                  type="button"
                  data-testid="save-gemini-key-btn"
                  onClick={handleSaveCustomKey}
                  disabled={!keyInputDraft.trim()}
                  className="px-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-black font-bold text-xs transition cursor-pointer"
                >
                  Save key
                </button>
              </div>
            )}

            <label className="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                data-testid="remember-key-checkbox"
                checked={rememberKeyOnDevice}
                onChange={(e) => handleToggleRememberKey(e.target.checked)}
                className="rounded border-zinc-600 bg-zinc-800 text-teal-500 focus:ring-0"
              />
              <span>Remember on this device</span>
            </label>
          </div>

          {/* AI Status Card (Requirement 3 & 4: Renamed from "Image Status" to "AI Status", showing real last error text, time, model name, daily counters, and "Test AI" button) */}
          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3" data-testid="ai-status-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E5173F]" />
                <div className="font-semibold text-zinc-100 text-sm">AI Status</div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-teal-300 border border-zinc-700/60">
                {imageStats.modelUsed}
              </span>
            </div>

            {/* Requirement 4: Small counter: requests sent today, replies received today, errors today */}
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Requests sent today</div>
                <div className="font-bold text-white mt-0.5 font-mono" data-testid="ai-requests-sent-today">
                  {imageStats.requestsSentToday ?? 0}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Replies received today</div>
                <div className="font-bold text-emerald-400 mt-0.5 font-mono" data-testid="ai-replies-received-today">
                  {imageStats.repliesReceivedToday ?? 0}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Errors today</div>
                <div className="font-bold text-rose-400 mt-0.5 font-mono" data-testid="ai-errors-today">
                  {imageStats.errorsToday ?? 0}
                </div>
              </div>
            </div>

            {/* Model Name & Image Storage Summary */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Model Name Used</div>
                <div className="font-semibold text-white truncate mt-0.5 font-mono" title={imageStats.modelUsed}>
                  {imageStats.modelUsed}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Image Cache ({imageStats.generatedToday} today)</div>
                <div className="font-semibold text-amber-400 mt-0.5">
                  {storageUsage}
                </div>
              </div>
            </div>

            {/* Requirement 3: Real Last Error Text, Time, and Model Name */}
            <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-zinc-400 font-semibold">Last Error Text</span>
                <span className="text-zinc-400 font-mono">
                  Time: {imageStats.lastErrorTime || '—'} · Model: {imageStats.modelUsed}
                </span>
              </div>
              <div
                className="text-zinc-300 font-mono text-[10.5px] leading-relaxed break-words select-text"
                data-testid="ai-last-error-text"
              >
                {imageStats.lastError || 'None — No errors recorded.'}
              </div>
            </div>

            {/* Requirement 4: "Test AI" button that sends "Say a new random short sentence in Hinglish" and shows exact reply or exact error */}
            <div className="pt-0.5 space-y-2">
              <button
                type="button"
                onClick={handleTestAI}
                disabled={aiTestResult?.loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#E5173F] hover:bg-rose-600 text-xs font-bold text-white transition flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {aiTestResult?.loading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Testing AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                    <span>Test AI</span>
                  </>
                )}
              </button>

              {aiTestResult && !aiTestResult.loading && (
                <div
                  data-testid="test-ai-result"
                  className={`p-3 rounded-xl border text-xs space-y-1.5 animate-in fade-in select-text ${
                    aiTestResult.success
                      ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/25 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {aiTestResult.success ? (
                    <>
                      <div className="font-bold text-emerald-300 flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Exact AI Reply:</span>
                        </span>
                        <span className="font-mono text-[10px] text-zinc-400">
                          {aiTestResult.modelUsed} {aiTestResult.timestamp ? `· ${aiTestResult.timestamp}` : ''}
                        </span>
                      </div>
                      <div className="font-medium text-white bg-black/50 p-2.5 rounded-lg border border-emerald-500/20 leading-relaxed">
                        {aiTestResult.reply}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold text-rose-300 flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          <span>Exact AI Error:</span>
                        </span>
                        <span className="font-mono text-[10px] text-zinc-400">
                          {aiTestResult.modelUsed} {aiTestResult.timestamp ? `· ${aiTestResult.timestamp}` : ''}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-zinc-200 bg-black/60 p-2.5 rounded-lg break-words leading-relaxed max-h-36 overflow-y-auto border border-rose-900/30">
                        {aiTestResult.error}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Secondary button: Test image generation */}
              <button
                type="button"
                onClick={handleTestImageGeneration}
                disabled={testResult?.loading}
                className="w-full py-2 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-750 border border-zinc-700 text-[11px] font-semibold text-zinc-200 transition flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-50"
              >
                {testResult?.loading ? (
                  <>
                    <div className="w-3 h-3 rounded-full border-2 border-[#E5173F] border-t-transparent animate-spin" />
                    <span>Chai ban rahi hai, test tasveer tayyar ho rahi hai...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Test image generation</span>
                  </>
                )}
              </button>

              {testResult && !testResult.loading && (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-2 animate-in fade-in ${
                    testResult.success
                      ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/25 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {testResult.success && testResult.imageUrl && (
                    <div className="flex items-center gap-3">
                      <img
                        src={testResult.imageUrl}
                        alt="Test Portrait Result"
                        className="w-14 h-14 rounded-xl object-cover border border-emerald-400/40 shadow-md shrink-0"
                      />
                      <div className="leading-snug">
                        <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Generated 1 test image successfully!</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          Model: {testResult.modelUsed}
                        </div>
                      </div>
                    </div>
                  )}

                  {!testResult.success && (
                    <div className="space-y-1.5">
                      <div className="font-bold text-rose-300 flex items-center gap-1.5 text-xs">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                        <span>Exact Failure Error:</span>
                      </div>
                      <div className="font-mono text-[10px] text-zinc-200 bg-black/60 p-2.5 rounded-lg break-words leading-relaxed max-h-36 overflow-y-auto border border-rose-900/30">
                        {testResult.error}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Requirement 5: Keep "Generate missing images" in Settings, but ask for confirmation first ("This will use free image limit. Continue?") */}
          {onGenerateMissingPortraits && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-950/40 to-teal-950/40 border border-purple-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-zinc-100 text-sm">Generate missing images</div>
                  <div className="text-zinc-400 mt-0.5">Skips every image that already exists</div>
                </div>
                {!showGenerateMissingConfirm && (
                  <button
                    onClick={() => setShowGenerateMissingConfirm(true)}
                    disabled={isBatchGeneratingPortraits}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 transition active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isBatchGeneratingPortraits ? 'Tasveer ban rahi hai...' : 'Chalo shuru karein'}</span>
                  </button>
                )}
              </div>

              {showGenerateMissingConfirm && (
                <div className="p-3 rounded-xl bg-black/60 border border-amber-500/40 space-y-2.5 animate-fadeIn">
                  <p className="text-xs font-bold text-amber-200">
                    Isse free image limit use hogi. Aage badhein?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowGenerateMissingConfirm(false);
                        onGenerateMissingPortraits();
                      }}
                      className="px-4 py-1.5 rounded-xl bg-[#E5173F] hover:bg-rose-700 text-white font-bold text-xs transition active:scale-95 cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGenerateMissingConfirm(false)}
                      className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs transition active:scale-95 cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Terms & Privacy Policies Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onClose();
                if (onOpenPrivacy) onOpenPrivacy();
              }}
              className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-left transition"
            >
              <div className="font-semibold text-teal-300 text-xs">Privacy & DPDP Act</div>
              <div className="text-[10px] text-zinc-400 mt-0.5">India DPDP 2023 compliance</div>
            </button>
            <button
              onClick={() => {
                onClose();
                if (onOpenTerms) onOpenTerms();
              }}
              className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-left transition"
            >
              <div className="font-semibold text-purple-300 text-xs">Terms & Safety</div>
              <div className="text-[10px] text-zinc-400 mt-0.5">Community rules & guidelines</div>
            </button>
          </div>

          {/* Download my data (Requirement 6: JSON file of the user's own record and saved chats) */}
          <div
            className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3"
            data-testid="settings-download-data-card"
          >
            <div>
              <div className="font-semibold text-teal-300 text-sm">Download my data</div>
              <div className="text-zinc-400 mt-0.5 text-[11px]">
                {dataDownloadedMsg
                  ? 'Your JSON data file has been downloaded.'
                  : 'Download a JSON file of your own record and saved chats'}
              </div>
            </div>
            <button
              type="button"
              data-testid="download-my-data-btn"
              onClick={() => {
                downloadUserDataJson(firestoreUserRecord);
                setDataDownloadedMsg(true);
                setTimeout(() => setDataDownloadedMsg(false), 4000);
              }}
              className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 font-semibold text-xs transition flex items-center gap-1.5 active:scale-95 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download my data</span>
            </button>
          </div>

          {/* Clear Chat History */}
          <div className="p-3.5 rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-rose-300 text-sm">Clear Chat History</div>
                <div className="text-zinc-400 mt-0.5">Delete all saved conversation logs</div>
              </div>
              {!showClearChatsConfirm && (
                <button
                  type="button"
                  onClick={() => setShowClearChatsConfirm(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600/30 text-rose-300 border border-rose-500/40 font-semibold hover:bg-rose-600/50 transition flex items-center gap-1 active:scale-95 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            {showClearChatsConfirm && (
              <div className="p-2.5 rounded-xl bg-black/60 border border-rose-500/40 space-y-2">
                <p className="text-[11px] text-rose-200 font-semibold">
                  Delete all saved conversations on this device?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowClearChatsConfirm(false);
                      onClearAllChats();
                      onClose();
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Yes, clear chats
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClearChatsConfirm(false)}
                    className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Delete all my data (Requirement 6: clears localStorage, IndexedDB, and deletes user's own Firestore record after confirmation) */}
          <div
            className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-800/60 space-y-2.5"
            data-testid="settings-delete-all-data-card"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-rose-200 text-sm flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Delete all my data</span>
                </div>
                <div className="text-rose-300/80 text-[11px] mt-0.5 leading-snug">
                  Clears localStorage, IndexedDB, and deletes your own Firestore record.
                </div>
              </div>
            </div>

            {!showDeleteAllDataConfirm ? (
              <button
                type="button"
                data-testid="delete-all-my-data-btn"
                onClick={() => setShowDeleteAllDataConfirm(true)}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
              >
                Delete all my data
              </button>
            ) : (
              <div
                className="p-3 rounded-xl bg-black/70 border border-rose-500/50 space-y-2.5"
                data-testid="delete-all-my-data-confirm"
              >
                <p className="text-xs font-bold text-rose-200 leading-snug">
                  Are you sure you want to permanently delete all your local chats, portraits, settings, and your Firestore account record? This cannot be undone.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="confirm-delete-all-my-data-btn"
                    onClick={() => {
                      setShowDeleteAllDataConfirm(false);
                      if (onClearAllData) onClearAllData();
                      onClose();
                    }}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Yes, delete all my data
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteAllDataConfirm(false)}
                    className="px-4 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* FAQ Modal Button */}
          {onOpenFaq && (
            <button
              onClick={() => {
                onClose();
                onOpenFaq();
              }}
              className="w-full py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-teal-500/50 text-teal-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <HelpCircle className="w-4 h-4 text-teal-400" />
              <span>Frequently Asked Questions (FAQ)</span>
            </button>
          )}
          {/* About Row showing Version X.Y.Z (build N) */}
          <div
            data-testid="settings-about-row"
            onClick={() => {
              if (onOpenAbout) {
                onClose();
                onOpenAbout();
              }
            }}
            className={`p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between ${
              onOpenAbout ? 'hover:border-zinc-700 cursor-pointer transition' : ''
            }`}
          >
            <div>
              <div className="font-semibold text-zinc-200 text-sm">About</div>
              <div
                data-testid="settings-about-version-label"
                className="text-zinc-400 mt-0.5 font-mono text-[11px]"
              >
                {APP_VERSION_LABEL}
              </div>
            </div>
            {onOpenAbout && (
              <span className="px-2.5 py-1 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-[11px]">
                View
              </span>
            )}
          </div>
        </div>

        {/* Settings Footer with Credit */}
        <div className="pt-3 border-t border-zinc-800/80 text-center space-y-1">
          <div className="flex justify-center mb-1">
            <img
              src="/logo.png"
              alt="Kahani AI"
              className="w-7 h-7 rounded-lg object-contain opacity-80"
            />
          </div>
          <p className="text-xs font-semibold text-teal-300">
            Made with love in West Bengal, India by Jayed
          </p>
          <p className="text-xs font-medium text-zinc-400">
            Developed by Jayed
          </p>
          <p className="text-[10px] text-zinc-500">
            Kahani AI • {APP_VERSION_LABEL} • Asia/Kolkata (IST)
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium text-xs transition"
        >
          Done
        </button>
      </div>
    </div>
  );
};
