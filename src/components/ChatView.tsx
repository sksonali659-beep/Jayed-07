import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AppLanguage,
  ALL_STORY_LANGUAGES,
  Character,
  ChatMessage,
  Conversation,
  Scene,
  UserProfile,
  RelationshipMeter,
  getDefaultMetersAndGoal,
  StoryRoll,
  getStoryRoll,
  resolveCharacterDefaultLanguage,
  translateMeterName,
  translateMetersList,
  getLocalizedPlayGuideLabels,
  getLocalizedQuickReplies,
  getLocalizedStoryChoices,
  getLocalizedSceneHeading,
  GenZEndingType,
} from '../types';
import { sanitizeChatMessage } from '../utils/security';
import {
  ArrowLeft,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Phone,
  BookOpen,
  MessageSquare,
  Mic,
  MicOff,
  MoreVertical,
  Copy,
  RotateCcw,
  Trash2,
  Bookmark,
  Flag,
  Info,
  Check,
  CheckCheck,
  Lightbulb,
  ArrowDown,
  Trophy,
  Heart,
  LifeBuoy,
  RefreshCw,
  X,
  Play,
  Pause,
  Square,
  Compass,
  User,
  Users,
  Target,
  MapPin,
  ChevronDown,
  ChevronUp,
  FastForward,
} from 'lucide-react';
import {
  INITIAL_VISIBLE_MESSAGES,
  getChatDraft,
  saveChatDraft,
  clearChatDraft,
  getVisibleMessagesSlice,
  computeNextVisibleCount,
  computeTextareaHeight,
  shouldSubmitOnEnter,
} from '../utils/chatMobileUtils';
import { createUniqueChatRequestId } from '../utils/chatPayloadBuilder';
import {
  PRESET_SCENES,
  toggleFavoriteMessage,
  getFavoriteMessages,
  formatTime12Hour,
  updateMissionProgress,
  getDailyAiUsageCount,
  incrementDailyAiUsageCount,
} from '../storage';
import { CharacterProfileModal } from './CharacterProfileModal';
import { SceneSwitcherModal } from './SceneSwitcherModal';
import { VoiceCallModal } from './VoiceCallModal';
import { ReportModal } from './ReportModal';
import { CrisisHelpModal } from './CrisisHelpModal';
import { CharacterPortrait } from './CharacterPortrait';
import {
  fetchWithBackoff,
  streamChatReply,
  refreshStorySummaryInBackground,
} from '../aiClient';
import {
  MAX_INTER_BUBBLE_DELAY_MS,
  SERVER_WAKING_NOTICE_MS,
  STILL_THINKING_NOTICE_MS,
  buildCompactRollingSummary,
  extractDisplayDraftFromStreamText,
  shouldRefreshRollingSummary,
} from '../utils/chatSpeedUtils';
import {
  getGenZStoryById,
  resolveGenZVariant,
  resolveInitialPartnerPreference,
  getGenZInitialMeters,
  evaluateGenZStoryEnding,
  buildGenZStoryRoll,
  PartnerPreference,
} from '../data/genZStories';
import {
  resolveCharacterNames,
  parseMessageToCleanParts,
  stripBracketedRole,
  deriveDefaultDisplayName,
} from '../utils/characterNames';
import { RemoteAppConfig, DEFAULT_REMOTE_APP_CONFIG } from '../firebase';
import { getUiCopy } from '../utils/microcopy';
import { AnimatedMeterItem } from './MicroInteractionWidgets';
import { triggerConfetti } from '../utils/confetti';
import { playSuccessSound } from '../soundEngine';
import {
  formatCharacterTypingLabel,
  splitReplyIntoBubbles,
  consumeSharedPosterOrigin,
  isReducedMotionEnabled,
} from '../utils/microInteractions';

interface ChatMessageRowProps {
  msg: ChatMessage;
  isFavorited: boolean;
  isLatestMetered: boolean;
  isSpeakingThis: boolean;
  activeDisplayName: string;
  characterAvatarEmoji: string;
  characterAccentColor?: string;
  characterIsNatok: boolean;
  chatLanguage: AppLanguage;
  relationshipMeterLabel: string;
  userName: string;
  userRole: string;
  parseMessage: (m: ChatMessage) => ReturnType<typeof parseMessageToCleanParts>;
  onOpenProfile: () => void;
  onTouchStartMsg: (m: ChatMessage) => void;
  onTouchEndMsg: () => void;
  onSelectMessage: (m: ChatMessage) => void;
  onSpeakDialogue: (dialogue: string, id: string) => void;
}

const ChatMessageRow = React.memo<ChatMessageRowProps>(
  ({
    msg,
    isFavorited,
    isLatestMetered,
    isSpeakingThis,
    activeDisplayName,
    characterAvatarEmoji,
    characterAccentColor,
    characterIsNatok,
    chatLanguage,
    relationshipMeterLabel,
    userName,
    userRole,
    parseMessage,
    onOpenProfile,
    onTouchStartMsg,
    onTouchEndMsg,
    onSelectMessage,
    onSpeakDialogue,
  }) => {
    const isUser = msg.sender === 'user';
    const { narration, turns, primaryDialogue } = parseMessage(msg);

    return (
      <div
        className={`flex items-end gap-2 chat-bubble-enter ${isUser ? 'justify-end' : 'justify-start'}`}
      >
        {!isUser && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs flex-shrink-0 bg-[#1F2126] border border-zinc-700 cursor-pointer"
            aria-label={`View ${activeDisplayName} profile`}
          >
            {characterAvatarEmoji}
          </button>
        )}

        <div
          onTouchStart={() => onTouchStartMsg(msg)}
          onTouchEnd={onTouchEndMsg}
          onTouchMove={onTouchEndMsg}
          onTouchCancel={onTouchEndMsg}
          onContextMenu={(e) => {
            e.preventDefault();
            onSelectMessage(msg);
          }}
          className={`relative ${
            isUser
              ? 'max-w-[82%] sm:max-w-md rounded-2xl rounded-br-xs px-3.5 py-2.5 bg-[#E5173F] text-white'
              : 'w-[90%] sm:max-w-xl rounded-2xl rounded-bl-xs p-3 bg-[#1F2126] border border-zinc-800 text-zinc-100 space-y-2'
          }`}
        >
          {isFavorited && (
            <div className="absolute -top-2 right-2 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[9px] text-amber-300 font-bold flex items-center gap-0.5">
              <Bookmark className="w-2.5 h-2.5 fill-amber-300" />
              <span>Saved</span>
            </div>
          )}

          {!isUser ? (
            <div className="space-y-2">
              {msg.meters && msg.meters.length > 0 && (
                <div className="p-2 rounded-xl bg-black/40 border border-zinc-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 font-medium">
                    <span className="flex items-center gap-1 text-zinc-300">
                      <Heart className="w-3 h-3 text-[#E5173F]" />
                      <span>{relationshipMeterLabel}</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {msg.meters.map((meter) => (
                      <AnimatedMeterItem
                        key={meter.id || meter.name}
                        meterId={meter.id || meter.name}
                        localizedName={translateMeterName(meter.id || meter.name, chatLanguage)}
                        value={meter.value}
                        delta={meter.delta}
                        color={meter.color}
                        animateChange={isLatestMetered}
                      />
                    ))}
                  </div>
                </div>
              )}

              {narration && (
                <div className="message-text select-text text-zinc-400 italic text-xs sm:text-sm leading-relaxed border-l-2 border-zinc-700/60 pl-2.5 py-0.5">
                  {characterIsNatok && (
                    <span className="font-bold not-italic text-amber-300 mr-1.5">Sutradhar:</span>
                  )}
                  *{narration}*
                </div>
              )}

              <div className="pt-0.5 flex items-start justify-between gap-2">
                <div className="message-text select-text flex-1 text-white font-medium text-xs sm:text-sm leading-relaxed space-y-1">
                  {turns.map((turn, turnIdx) => {
                    const isPrimarySpeaker =
                      turn.speaker.toLowerCase() === activeDisplayName.toLowerCase();
                    const secondaryPalette = ['#38BDF8', '#A78BFA', '#34D399', '#F472B6', '#FB923C'];
                    const speakerColor = turn.isNarrator
                      ? '#FBBF24'
                      : isPrimarySpeaker
                        ? characterAccentColor || '#FDE68A'
                        : secondaryPalette[turnIdx % secondaryPalette.length];
                    return (
                      <div key={turnIdx}>
                        <span className="font-bold mr-1.5" style={{ color: speakerColor }}>
                          {turn.speaker}:
                        </span>
                        <span>{turn.isNarrator ? turn.dialogue : `"${turn.dialogue}"`}</span>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onSpeakDialogue(primaryDialogue, msg.id)}
                  className={`w-9 h-9 min-w-[36px] min-h-[36px] rounded-full border flex items-center justify-center transition active:scale-95 flex-shrink-0 cursor-pointer ${
                    isSpeakingThis
                      ? 'bg-[#E5173F]/20 border-[#E5173F] text-[#E5173F]'
                      : 'bg-zinc-800/80 border-zinc-700 text-zinc-300'
                  }`}
                  aria-label="Read dialogue aloud"
                >
                  {isSpeakingThis ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              {msg.teaser && (
                <div className="message-text select-text pt-1.5 mt-0.5 border-t border-zinc-800/60 flex items-center gap-1.5 text-xs text-amber-300/90 italic font-medium">
                  <Sparkles className="w-3 h-3 text-amber-400 flex-shrink-0 not-italic" />
                  <span>{msg.teaser}</span>
                </div>
              )}

              <div className="pt-1 flex items-center justify-between text-[10px] text-zinc-500 border-t border-zinc-800/50">
                <span>{formatTime12Hour(msg.timestamp)}</span>
                <button
                  type="button"
                  onClick={() => onSelectMessage(msg)}
                  className="p-1.5 rounded text-zinc-400 active:text-white transition"
                  aria-label="Message actions"
                >
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="text-[10px] font-bold text-amber-300 mb-1 flex items-center gap-1 border-b border-white/20 pb-0.5">
                <User className="w-2.5 h-2.5 text-amber-300" />
                <span>{userName || 'You'}</span>
                <span className="text-white/60">·</span>
                <span className="text-amber-100 font-medium">({userRole})</span>
              </div>
              <div className="message-text select-text whitespace-pre-wrap text-xs sm:text-sm leading-relaxed font-medium">
                {msg.text}
              </div>
              <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-white/80">
                <span>{formatTime12Hour(msg.timestamp)}</span>
                <CheckCheck className="w-3.5 h-3.5 text-white stroke-[2.5]" />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
ChatMessageRow.displayName = 'ChatMessageRow';

interface ChatViewProps {
  character: Character;
  profile: UserProfile;
  conversation?: Conversation;
  onSaveConversation: (conv: Conversation) => void;
  onBack: () => void;
  onOpenLanguagePicker: () => void;
  onOpenPlans?: () => void;
  remoteConfig?: RemoteAppConfig;
  isPremium?: boolean;
}

export const ChatView: React.FC<ChatViewProps> = ({
  character,
  profile,
  conversation,
  onSaveConversation,
  onBack,
  onOpenPlans,
  remoteConfig = DEFAULT_REMOTE_APP_CONFIG,
  isPremium = false,
}) => {
  const genZStory = getGenZStoryById(character.id);

  // Partner preference for Gen Z Romance stories:
  // - Stories tagged "male" (hm01-hm05) automatically use female love interest ('ladki')
  // - Stories tagged "female" (hr01-hr05) automatically use male love interest ('ladka')
  // - Stories tagged "both" (gz01-gz20) adapt automatically when user.gender is 'male' or 'female',
  //   and only ask "Ladka / Ladki / Koi bhi" when user.gender is 'unspecified' (or not set)
  const [partnerPreference, setPartnerPreference] = useState<PartnerPreference | null>(() => {
    if (!genZStory) return null;
    return resolveInitialPartnerPreference(genZStory, profile.gender, conversation?.partnerPreference);
  });
  const partnerPreferenceRef = useRef<PartnerPreference | null>(partnerPreference);
  partnerPreferenceRef.current = partnerPreference;

  const activeGenZVariant = genZStory
    ? resolveGenZVariant(genZStory, partnerPreference || undefined, profile.gender)
    : null;
  const resolvedNames = resolveCharacterNames(
    character,
    genZStory
      ? activeGenZVariant?.displayName || activeGenZVariant?.name || genZStory.ladka.displayName || genZStory.ladka.name
      : undefined
  );
  const activeDisplayName = resolvedNames.displayName;

  // Requirement 1: Every story and character has its own language. A chat uses that language by default,
  // or the user's per-chat override ("Story language") for this chat only. Never override with global Settings language.
  const [chatLanguage, setChatLanguage] = useState<AppLanguage>(() => {
    if (conversation?.storyLanguage) return conversation.storyLanguage;
    return resolveCharacterDefaultLanguage(character);
  });
  const chatLanguageRef = useRef<AppLanguage>(chatLanguage);

  // Shared poster card transition origin (expands from the tapped card when possible)
  const [sharedOriginStyle, setSharedOriginStyle] = useState<{
    transform: string;
    opacity: number;
    transition: string;
  } | null>(() => {
    if (typeof window === 'undefined' || isReducedMotionEnabled()) return null;
    const origin = consumeSharedPosterOrigin(character.id);
    if (!origin) return null;
    const oLeft = origin.rect?.left ?? origin.left ?? 0;
    const oTop = origin.rect?.top ?? origin.top ?? 0;
    const oWidth = origin.rect?.width ?? origin.width ?? 160;
    const oHeight = origin.rect?.height ?? origin.height ?? 200;
    const vw = window.innerWidth || 390;
    const vh = window.innerHeight || 800;
    const cardCenterX = oLeft + oWidth / 2;
    const cardCenterY = oTop + oHeight / 2;
    const dx = Math.round(cardCenterX - vw / 2);
    const dy = Math.round(cardCenterY - vh / 2);
    const scaleX = Math.max(0.75, Math.min(0.96, oWidth / vw));
    const scaleY = Math.max(0.75, Math.min(0.96, oHeight / vh));
    const scale = Number(((scaleX + scaleY) / 2).toFixed(3));
    return {
      transform: `translate3d(${dx}px, ${dy}px, 0) scale3d(${scale}, ${scale}, 1)`,
      opacity: 0.72,
      transition: 'none',
    };
  });

  useEffect(() => {
    if (!sharedOriginStyle) return;
    const raf = requestAnimationFrame(() => {
      setSharedOriginStyle({
        transform: 'translate3d(0, 0, 0) scale3d(1, 1, 1)',
        opacity: 1,
        transition:
          'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)',
      });
    });
    const timer = setTimeout(() => {
      setSharedOriginStyle(null);
    }, 240);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, []);
  chatLanguageRef.current = chatLanguage;

  // Story roll configuration localized in chatLanguage
  const [storyRoll, setStoryRoll] = useState<StoryRoll>(() => {
    const initialLang = conversation?.storyLanguage || resolveCharacterDefaultLanguage(character);
    if (genZStory) {
      const initialPref = resolveInitialPartnerPreference(
        genZStory,
        profile.gender,
        conversation?.partnerPreference
      );
      return buildGenZStoryRoll(
        genZStory,
        profile.name,
        initialPref || undefined,
        profile.gender
      );
    }
    return getStoryRoll(character, profile.name, initialLang);
  });
  const [isOverviewExpanded, setIsOverviewExpanded] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && (window.innerWidth < 640 || window.innerHeight < 760)) {
      return false;
    }
    return !(conversation && conversation.messages && conversation.messages.length > 2);
  });

  // Story goal & initial meters localized in chatLanguage
  const defaultStoryConfig = getDefaultMetersAndGoal(
    character.genre,
    activeDisplayName,
    chatLanguage,
    character.id,
    profile.gender
  );
  const [storyGoal, setStoryGoal] = useState<string>(
    () =>
      getDefaultMetersAndGoal(
        character.genre,
        activeDisplayName,
        chatLanguage,
        character.id,
        profile.gender
      ).goal
  );
  const [currentMeters, setCurrentMeters] = useState<RelationshipMeter[]>(() => {
    if (conversation?.currentMeters && conversation.currentMeters.length > 0) {
      return translateMetersList(conversation.currentMeters, chatLanguage);
    }
    if (genZStory) {
      return getGenZInitialMeters();
    }
    return defaultStoryConfig.meters;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initialLang = conversation?.storyLanguage || resolveCharacterDefaultLanguage(character);
    const initialPref = genZStory
      ? resolveInitialPartnerPreference(genZStory, profile.gender, conversation?.partnerPreference)
      : null;
    const initialRoll = genZStory
      ? buildGenZStoryRoll(genZStory, profile.name, initialPref || undefined, profile.gender)
      : getStoryRoll(character, profile.name, initialLang, undefined, profile.gender);
    const initialMeters = genZStory
      ? getGenZInitialMeters()
      : getDefaultMetersAndGoal(
          character.genre,
          activeDisplayName,
          initialLang,
          character.id,
          profile.gender
        ).meters;

    // If existing conversation has real user turns, keep history and translate meter labels
    if (
      conversation &&
      conversation.messages.length > 0 &&
      conversation.messages.some((m) => m.sender === 'user')
    ) {
      return conversation.messages.map((m) =>
        m.meters ? { ...m, meters: translateMetersList(m.meters, initialLang) } : m
      );
    }

    // Start with the Story Roll Starting Scene in the story's own language (Requirement 4)
    const initialNarration = initialRoll.startingScene.narration;
    const initialDialogue = initialRoll.startingScene.dialogue;
    const speakerName = initialRoll.startingScene.speaker;
    return [
      {
        id: `init-${Date.now()}`,
        sender: 'character',
        text: `*${initialNarration}* ${speakerName}: "${initialDialogue}"`,
        narration: initialNarration,
        dialogue: initialDialogue,
        characterName: speakerName,
        meters: initialMeters,
        timestamp: Date.now(),
        quickReplies: getLocalizedQuickReplies(initialLang, speakerName),
        choices: getLocalizedStoryChoices(initialLang),
      },
    ];
  });

  // Requirement 5: Keep a draft of unsent text for each chat in localStorage
  const [inputText, setInputText] = useState<string>(() => getChatDraft(character.id));
  const [textareaLayout, setTextareaLayout] = useState<{ heightPx: number; overflowY: 'hidden' | 'auto' }>({
    heightPx: 44,
    overflowY: 'hidden',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState<string>('');
  const [waitingStage, setWaitingStage] = useState<'typing' | 'waking' | 'thinking'>('typing');
  const uiCopy = getUiCopy(chatLanguage);
  const storySummaryRef = useRef<string>(conversation?.storySummary || '');
  const summaryMessageCountRef = useRef<number>(conversation?.summaryMessageCount || 0);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);
  const [replyFailedError, setReplyFailedError] = useState<string | null>(null);
  const [networkSaveNotice, setNetworkSaveNotice] = useState<string | null>(null);
  const [lastAttemptedText, setLastAttemptedText] = useState<string>('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  // Requirement 6: Render only the last 50 messages at first and load older ones when scrolling up
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_VISIBLE_MESSAGES);
  const [endingCard, setEndingCard] = useState<{
    type: 'success' | 'failure' | GenZEndingType;
    triggerMeter: string;
    value: number;
  } | null>(null);

  // Requirement 3: Dynamic viewport & visualViewport API state so input bar sits directly above keyboard
  const [visualViewportBox, setVisualViewportBox] = useState<{
    height: string;
    top: number;
    isKeyboardOpen: boolean;
  }>({
    height: '100dvh',
    top: 0,
    isKeyboardOpen: false,
  });

  // Auto Story Mode states
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [autoSpeed, setAutoSpeed] = useState<'slow' | 'normal' | 'fast'>(
    profile.autoStorySpeed || 'normal'
  );
  const [autoPartsCount, setAutoPartsCount] = useState(0);
  const [maxAutoParts] = useState(profile.autoStoryMaxParts || 10);
  const [steerDirection, setSteerDirection] = useState<string>('');
  const [showSteerModal, setShowSteerModal] = useState(false);
  const [customSteerInput, setCustomSteerInput] = useState('');
  const [showAutoLimitModal, setShowAutoLimitModal] = useState(false);
  const autoTimerRef = useRef<any>(null);
  const isAutoPlayingRef = useRef(false);
  isAutoPlayingRef.current = isAutoPlaying;
  const isAutoPausedRef = useRef(false);
  isAutoPausedRef.current = isAutoPaused;
  const autoPartsCountRef = useRef(0);
  autoPartsCountRef.current = autoPartsCount;
  const autoSpeedRef = useRef(autoSpeed);
  autoSpeedRef.current = autoSpeed;

  const [mode] = useState<'chat' | 'story'>(conversation?.mode || 'story');
  const [activeScene, setActiveScene] = useState<Scene>(() => {
    if (conversation?.sceneId) {
      return PRESET_SCENES.find((s) => s.id === conversation.sceneId) || PRESET_SCENES[0];
    }
    return PRESET_SCENES[0];
  });
  const [customSceneText, setCustomSceneText] = useState<string>(
    conversation?.customSceneText || ''
  );

  // Voice & Audio states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [speechRate] = useState<number>(profile.speechRate || 1.0);
  const [isRecording, setIsRecording] = useState(false);

  // Modals
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSceneModal, setShowSceneModal] = useState(false);
  const [showVoiceCall, setShowVoiceCall] = useState(false);
  const [showCrisisModal, setShowCrisisModal] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [reportingMessage, setReportingMessage] = useState<ChatMessage | null>(null);

  // Long-press Context Menu
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [favoriteMsgIds, setFavoriteMsgIds] = useState<string[]>(() => getFavoriteMessages());

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const touchTimerRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const isLoadingOlderRef = useRef(false);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2200);
  };

  // Sync draft to localStorage whenever inputText changes
  const updateInputAndDraft = useCallback(
    (nextText: string) => {
      setInputText(nextText);
      saveChatDraft(character.id, nextText);
    },
    [character.id]
  );

  // Auto-grow textarea up to 4 lines, then scroll inside
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    if (!inputText) {
      setTextareaLayout({ heightPx: 44, overflowY: 'hidden' });
      return;
    }
    el.style.height = 'auto';
    const nextLayout = computeTextareaHeight(el.scrollHeight, 22, 20, 4);
    setTextareaLayout(nextLayout);
  }, [inputText]);

  const scrollToBottom = useCallback((smooth = true) => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
    setShowScrollToBottom(false);
  }, []);

  // Requirement 3: Visual Viewport API listener so input bar sits right above keyboard & scrolls to last message
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    let prevKeyboardOpen = false;

    const handleViewportChange = () => {
      const layoutHeight = window.innerHeight || document.documentElement.clientHeight || vv.height;
      const keyboardDelta = layoutHeight - vv.height;
      const isKbOpen = keyboardDelta > 110;

      setVisualViewportBox({
        height: `${Math.round(vv.height)}px`,
        top: Math.max(0, Math.round(vv.offsetTop)),
        isKeyboardOpen: isKbOpen,
      });

      if (isKbOpen && !prevKeyboardOpen) {
        requestAnimationFrame(() => {
          scrollToBottom(true);
        });
      }
      prevKeyboardOpen = isKbOpen;
    };

    handleViewportChange();
    vv.addEventListener('resize', handleViewportChange);
    vv.addEventListener('scroll', handleViewportChange);
    return () => {
      vv.removeEventListener('resize', handleViewportChange);
      vv.removeEventListener('scroll', handleViewportChange);
    };
  }, [scrollToBottom]);

  // Load older messages when scrolling up (Requirement 6)
  const loadOlderMessages = useCallback(() => {
    const container = messagesContainerRef.current;
    const prevScrollHeight = container?.scrollHeight || 0;
    const prevScrollTop = container?.scrollTop || 0;
    isLoadingOlderRef.current = true;

    setVisibleCount((prev) => computeNextVisibleCount(messages.length, prev));

    requestAnimationFrame(() => {
      if (container) {
        const newScrollHeight = container.scrollHeight;
        container.scrollTop = prevScrollTop + (newScrollHeight - prevScrollHeight);
      }
      isLoadingOlderRef.current = false;
    });
  }, [messages.length]);

  const handleScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 110;
    setShowScrollToBottom(isUp);

    if (scrollTop < 48 && messages.length > visibleCount && !isLoadingOlderRef.current) {
      loadOlderMessages();
    }
  };

  useEffect(() => {
    if (!isLoadingOlderRef.current) {
      if (messages.length > 1 || isLoading) {
        scrollToBottom(true);
      } else if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = 0;
      }
    }
  }, [messages.length, isLoading, scrollToBottom]);

  const saveRef = useRef(onSaveConversation);
  saveRef.current = onSaveConversation;

  const persistMessages = useCallback(
    (
      msgs: ChatMessage[],
      updatedMeters: RelationshipMeter[] = currentMeters,
      currentMode: 'chat' | 'story' = mode,
      scene: Scene = activeScene,
      customText: string = customSceneText,
      langOverride: AppLanguage = chatLanguageRef.current,
      rollOverride: StoryRoll = storyRoll,
      goalOverride: string = storyGoal,
      partnerPrefOverride: PartnerPreference | undefined = partnerPreferenceRef.current || undefined
    ) => {
      saveRef.current({
        characterId: character.id,
        messages: msgs,
        updatedAt: Date.now(),
        mode: currentMode,
        storyLanguage: langOverride,
        partnerPreference: partnerPrefOverride,
        sceneId: scene.id,
        customSceneText: customText,
        storyGoal: goalOverride,
        storySummary: storySummaryRef.current || undefined,
        summaryMessageCount: summaryMessageCountRef.current || undefined,
        currentMeters: updatedMeters,
        isEnded: !!endingCard,
        endingType: endingCard?.type,
        storyRoll: rollOverride,
      });
    },
    [character.id, mode, activeScene, customSceneText, storyGoal, currentMeters, endingCard, storyRoll]
  );

  // Trigger a non-blocking rolling summary refresh every 10 messages (never while user waits)
  const maybeRefreshSummaryInBackground = useCallback(
    (msgs: ChatMessage[], lang: AppLanguage) => {
      if (!shouldRefreshRollingSummary(msgs.length, summaryMessageCountRef.current)) return;
      const targetCount = msgs.length;
      const localFallback = buildCompactRollingSummary(
        msgs,
        storySummaryRef.current,
        profile.name || 'Friend',
        activeDisplayName
      );
      if (localFallback) {
        storySummaryRef.current = localFallback;
      }
      summaryMessageCountRef.current = targetCount;

      setTimeout(() => {
        refreshStorySummaryInBackground({
          messages: msgs.slice(-12).map((m) => ({ sender: m.sender, text: m.text })),
          previousSummary: storySummaryRef.current,
          userName: profile.name || 'Friend',
          characterName: activeDisplayName,
          language: lang,
          customApiKey: profile.customApiKey,
        }).then((nextSummary) => {
          if (nextSummary) {
            storySummaryRef.current = nextSummary;
            summaryMessageCountRef.current = targetCount;
            persistMessages(msgs, currentMetersRef.current);
          }
        });
      }, 0);
    },
    [activeDisplayName, profile.name, profile.customApiKey, persistMessages]
  );

  // Select partner preference ("Aap kiske saath ye kahani chahte ho?" -> Ladka / Ladki / Koi bhi)
  const handleSelectPartnerPreference = (pref: PartnerPreference) => {
    if (!genZStory) return;
    setPartnerPreference(pref);
    partnerPreferenceRef.current = pref;

    const activeLang = chatLanguageRef.current;
    const adaptedRoll = buildGenZStoryRoll(genZStory, profile.name, pref, profile.gender);
    const initialMeters = getGenZInitialMeters();
    const initialNarration = adaptedRoll.startingScene.narration;
    const initialDialogue = adaptedRoll.startingScene.dialogue;
    const speakerName = adaptedRoll.startingScene.speaker;

    const openingMsgs: ChatMessage[] = [
      {
        id: `init-${Date.now()}`,
        sender: 'character',
        text: `*${initialNarration}* ${speakerName}: "${initialDialogue}"`,
        narration: initialNarration,
        dialogue: initialDialogue,
        characterName: speakerName,
        meters: initialMeters,
        timestamp: Date.now(),
        quickReplies: getLocalizedQuickReplies(activeLang, speakerName),
        choices: getLocalizedStoryChoices(activeLang),
      },
    ];

    setStoryRoll(adaptedRoll);
    setStoryGoal(adaptedRoll.goal);
    setCurrentMeters(initialMeters);
    setMessages(openingMsgs);
    setEndingCard(null);
    persistMessages(
      openingMsgs,
      initialMeters,
      mode,
      activeScene,
      customSceneText,
      activeLang,
      adaptedRoll,
      adaptedRoll.goal,
      pref
    );
  };

  // Requirement 6: Change Story language for THIS chat only
  const handleSelectStoryLanguage = (newLang: AppLanguage) => {
    setChatLanguage(newLang);
    chatLanguageRef.current = newLang;

    const newRoll = genZStory
      ? buildGenZStoryRoll(
          genZStory,
          profile.name,
          partnerPreferenceRef.current || undefined,
          profile.gender
        )
      : getStoryRoll(character, profile.name, newLang, undefined, profile.gender);
    const newConfig = getDefaultMetersAndGoal(
      character.genre,
      activeDisplayName,
      newLang,
      character.id,
      profile.gender
    );
    const translatedMeters = translateMetersList(currentMeters, newLang);

    setStoryRoll(newRoll);
    setStoryGoal(newConfig.goal);
    setCurrentMeters(translatedMeters);

    // If only the opening scene message exists (no user messages sent yet), update the opening scene in-place too
    let updatedMsgs = messages.map((m) =>
      m.meters ? { ...m, meters: translateMetersList(m.meters, newLang) } : m
    );

    const hasUserTurns = messages.some((m) => m.sender === 'user');
    if (!hasUserTurns && messages.length === 1) {
      const initNarration = newRoll.startingScene.narration;
      const initDialogue = newRoll.startingScene.dialogue;
      const speakerName = newRoll.startingScene.speaker;
      updatedMsgs = [
        {
          ...messages[0],
          text: `*${initNarration}* ${speakerName}: "${initDialogue}"`,
          narration: initNarration,
          dialogue: initDialogue,
          characterName: speakerName,
          meters: translatedMeters,
          quickReplies: getLocalizedQuickReplies(newLang, speakerName),
          choices: getLocalizedStoryChoices(newLang),
        },
      ];
    } else if (updatedMsgs.length > 0) {
      // Localize quick replies and choices on the latest character message so suggestions match the new chat language immediately
      const lastCharIdx = [...updatedMsgs].reverse().findIndex((m) => m.sender === 'character');
      if (lastCharIdx >= 0) {
        const realIdx = updatedMsgs.length - 1 - lastCharIdx;
        updatedMsgs[realIdx] = {
          ...updatedMsgs[realIdx],
          quickReplies: getLocalizedQuickReplies(newLang, activeDisplayName),
          choices: getLocalizedStoryChoices(newLang),
        };
      }
    }

    setMessages(updatedMsgs);
    persistMessages(
      updatedMsgs,
      translatedMeters,
      mode,
      activeScene,
      customSceneText,
      newLang,
      newRoll,
      newConfig.goal
    );
    showToast(`Story language: ${newLang}`);
  };

  const knownSpeakers = React.useMemo(() => {
    const list: Array<{ displayName: string; fullName?: string; name?: string }> = [
      {
        displayName: activeDisplayName,
        fullName: resolvedNames.fullName,
        name: character.name,
      },
    ];
    if (Array.isArray(storyRoll?.otherCharacters)) {
      for (const entry of storyRoll.otherCharacters) {
        const clean = stripBracketedRole(String(entry || '')).cleanName;
        if (clean) {
          list.push({
            displayName: deriveDefaultDisplayName(clean),
            fullName: clean,
            name: clean,
          });
        }
      }
    }
    return list;
  }, [activeDisplayName, resolvedNames.fullName, character.name, storyRoll?.otherCharacters]);

  // Memoized parser callback so settled ChatMessageRow instances do not re-render during streaming
  const parseMessageParts = useCallback(
    (msg: ChatMessage) =>
      parseMessageToCleanParts(msg, {
        displayName: activeDisplayName,
        fullName: resolvedNames.fullName,
        characterName: character.name,
        storyTitle: genZStory?.title || character.storyTitle || resolvedNames.storyTitle,
        storyRollTitle: storyRoll?.title,
        isNatok: Boolean(character.isNatok),
        knownSpeakers,
      }),
    [
      activeDisplayName,
      resolvedNames.fullName,
      resolvedNames.storyTitle,
      character.name,
      character.storyTitle,
      character.isNatok,
      genZStory?.title,
      storyRoll?.title,
      knownSpeakers,
    ]
  );

  const handleOpenProfileCb = useCallback(() => setShowProfileModal(true), []);
  const handleSelectMessageCb = useCallback((m: ChatMessage) => setSelectedMessage(m), []);

  // Check meters for story ending condition (Happy / Sad "Just Friends" / Surprise for Gen Z stories, or 100 / 0 for classic stories)
  const checkMetersForEnding = (meters: RelationshipMeter[], explicitEnding?: GenZEndingType | null) => {
    if (genZStory) {
      const gzEnding = evaluateGenZStoryEnding(meters, explicitEnding || undefined);
      if (gzEnding.isEnded && gzEnding.endingKind) {
        setEndingCard({
          type: gzEnding.endingKind,
          triggerMeter: gzEnding.triggerMeter || 'Spark',
          value: gzEnding.value,
        });
        playSuccessSound();
        try {
          triggerConfetti();
        } catch {}
      }
      return;
    }
    for (const meter of meters) {
      if (meter.value >= 100) {
        setEndingCard({
          type: 'success',
          triggerMeter: meter.name,
          value: meter.value,
        });
        playSuccessSound();
        try {
          triggerConfetti();
        } catch {}
        return;
      }
      if (meter.value <= 0) {
        setEndingCard({
          type: 'failure',
          triggerMeter: meter.name,
          value: meter.value,
        });
        try {
          triggerConfetti();
        } catch {}
        return;
      }
    }
  };

  // Send message to Gemini server (Requirement 1, 2, 3, 5, 7: fresh reply, send exact message + last 8, no fake replies, retry bar under input)
  const handleSendMessage = async (
    textToSend?: string,
    keepKeyboardOpen = false,
    isRetryAttempt = false
  ) => {
    const isUsingInputBox = textToSend === undefined;
    const text = sanitizeChatMessage(textToSend !== undefined ? textToSend : inputText);
    if (!text || isLoading) return;

    // Manual takeover: typing/sending automatically stops Auto mode
    if (isAutoPlayingRef.current) {
      stopAutoStory();
    }

    // If offline before sending, do NOT clear the text box; save draft and show notice + retry option
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      saveChatDraft(character.id, text);
      if (!isUsingInputBox) {
        setInputText(text);
      }
      setLastAttemptedText(text);
      setNetworkSaveNotice('No internet. Your message is saved. Tap send to try again.');
      setReplyFailedError('Could not get a reply. Tap to retry.');
      if (keepKeyboardOpen) {
        inputRef.current?.focus();
      }
      return;
    }

    // Enforce remote config daily AI limit when Subscription mode is ON (unless user has active premium plan)
    // When Subscription mode is OFF, the whole app is free and unlimited!
    if (remoteConfig.subscriptionMode && !isPremium) {
      const maxDailyLimit = profile.isGuest
        ? remoteConfig.guestDailyAiLimit
        : remoteConfig.dailyAiLimit;
      if (maxDailyLimit > 0 && getDailyAiUsageCount() >= maxDailyLimit) {
        setRateLimitError(
          profile.isGuest
            ? `Guest daily AI limit (${maxDailyLimit} messages) reached. Sign in with Google or view Kahani Plus Plans!`
            : `Free daily limit (${maxDailyLimit} messages) reached. Upgrade to Kahani Plus for unlimited messages!`
        );
        if (onOpenPlans) {
          onOpenPlans();
        }
        return;
      }
    }

    setLastAttemptedText(text);
    setRateLimitError(null);
    setReplyFailedError(null);
    setNetworkSaveNotice(null);

    // Keep the user's message in the chat; if retrying the exact same pending last user message, do not duplicate the bubble
    const lastExistingMsg = messages[messages.length - 1];
    const shouldReusePendingUserTurn =
      isRetryAttempt &&
      lastExistingMsg &&
      lastExistingMsg.sender === 'user' &&
      lastExistingMsg.text === text;

    let newMessages: ChatMessage[];
    if (shouldReusePendingUserTurn) {
      newMessages = [...messages];
    } else {
      const userMessageId = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const userMessage: ChatMessage = {
        id: userMessageId,
        sender: 'user',
        text,
        timestamp: Date.now(),
      };
      newMessages = [...messages, userMessage];
      setMessages(newMessages);
    }

    setInputText('');
    clearChatDraft(character.id);
    setShowSuggestions(false);
    setStreamingText('');
    setWaitingStage('typing');
    setIsLoading(true);

    if (keepKeyboardOpen) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }

    let gotFirstByte = false;
    const wakingTimer = setTimeout(() => {
      if (!gotFirstByte) {
        setWaitingStage('waking');
      }
    }, SERVER_WAKING_NOTICE_MS);
    const thinkingTimer = setTimeout(() => {
      setWaitingStage((prev) => (prev === 'waking' ? 'waking' : 'thinking'));
    }, STILL_THINKING_NOTICE_MS);

    try {
      const activeLang = chatLanguageRef.current;
      const localizedSceneObj = getLocalizedSceneHeading(
        character,
        activeScene.name,
        activeScene.id === 'custom' ? customSceneText : activeScene.description,
        activeLang
      );

      const requestId = createUniqueChatRequestId(text, newMessages.length);
      const characterForRequest: Character = genZStory
        ? {
            ...character,
            name: resolvedNames.fullName,
            displayName: activeDisplayName,
            fullName: resolvedNames.fullName,
            roleLabel: activeGenZVariant?.roleLabel || resolvedNames.roleLabel,
            storyTitle: genZStory.title,
            partnerPreference: partnerPreferenceRef.current || 'koi_bhi',
            personality: `${genZStory.personality} (${activeGenZVariant?.pronounSubject || ''}, ${genZStory.ageRange}).`,
          }
        : {
            ...character,
            displayName: activeDisplayName,
            fullName: resolvedNames.fullName,
            roleLabel: resolvedNames.roleLabel,
            storyTitle: character.storyTitle || storyRoll?.title,
          };

      const streamResult = await streamChatReply({
        payload: {
          requestId,
          messageCount: newMessages.length,
          latestUserMessage: text,
          character: characterForRequest,
          messages: newMessages,
          userName: profile.name || 'Hero',
          userRole: storyRoll.userRole,
          storyRoll,
          storySummary: storySummaryRef.current,
          userMood: profile.currentMood || 'Happy',
          scene: {
            name: localizedSceneObj.name,
            description: localizedSceneObj.description,
          },
          language: activeLang,
          mode,
          currentMeters,
          storyGoal: storyRoll.goal || storyGoal,
          customApiKey: profile.customApiKey,
          requestedModel: remoteConfig.geminiModel,
        },
        onFirstByte: () => {
          gotFirstByte = true;
          clearTimeout(wakingTimer);
        },
        onDelta: (chunk) => {
          gotFirstByte = true;
          clearTimeout(wakingTimer);
          setStreamingText((prev) => prev + chunk);
        },
        onRetryWait: (waitSecs) => {
          showToast(`The story is pausing for a moment. Retrying in ${waitSecs}s...`);
        },
      });

      clearTimeout(wakingTimer);
      clearTimeout(thinkingTimer);

      const data = streamResult.data || {};

      if (streamResult.status === 429 || streamResult.isRateLimit || data.isRateLimit) {
        setRateLimitError('The story is taking a short break. Try again in a minute.');
        setReplyFailedError('Could not get a reply. Tap to retry.');
        setStreamingText('');
        setIsLoading(false);
        return;
      }

      if (!streamResult.ok) {
        throw new Error(data.error || `HTTP ${streamResult.status}`);
      }

      const narration = (data.narration || '').trim();
      const dialogue = (data.dialogue || data.reply || '').trim();
      if (!dialogue && !narration) {
        throw new Error('Empty reply from AI');
      }

      const replyLang: AppLanguage =
        data.languageUsed && ALL_STORY_LANGUAGES.includes(data.languageUsed)
          ? data.languageUsed
          : activeLang;

      const rawUpdatedMeters =
        Array.isArray(data.meters) && data.meters.length > 0
          ? data.meters
          : currentMeters.map((m) => ({
              ...m,
              value: Math.min(100, Math.max(0, m.value + 2)),
              delta: 2,
            }));
      const updatedMeters = translateMetersList(rawUpdatedMeters, activeLang);

      const bubbleChunks = splitReplyIntoBubbles({
        narration,
        dialogue,
        characterName: activeDisplayName,
        maxBubbles: 3,
      });

      const resolvedQuickReplies =
        Array.isArray(data.quickReplies) && data.quickReplies.length > 0
          ? data.quickReplies
          : getLocalizedQuickReplies(replyLang, activeDisplayName);
      const resolvedChoices =
        Array.isArray(data.choices) && data.choices.length > 0
          ? data.choices
          : getLocalizedStoryChoices(replyLang);

      // Clear live streaming draft and show the FIRST bubble immediately (0ms delay)
      setStreamingText('');
      setCurrentMeters(updatedMeters);
      checkMetersForEnding(updatedMeters, data.endingType);

      let runningMessages = [...newMessages];
      let firstBotMsgId = '';

      for (let i = 0; i < bubbleChunks.length; i++) {
        const chunk = bubbleChunks[i];
        const isFirstChunk = i === 0;
        const isLastChunk = i === bubbleChunks.length - 1;

        if (!isFirstChunk) {
          // Follow-up bubbles appear with at most 300ms spacing (120ms for reduced motion)
          const interBubbleDelay = isReducedMotionEnabled() ? 120 : Math.min(MAX_INTER_BUBBLE_DELAY_MS, 240);
          await new Promise((resolve) => setTimeout(resolve, interBubbleDelay));
        }

        const bubbleMsg: ChatMessage = {
          id: `bot-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          sender: 'character',
          text: chunk.text,
          narration: chunk.narration,
          dialogue: chunk.dialogue,
          characterName: activeDisplayName,
          meters: isFirstChunk ? updatedMeters : undefined,
          timestamp: Date.now(),
          quickReplies: isLastChunk ? resolvedQuickReplies : undefined,
          choices: isLastChunk ? resolvedChoices : undefined,
          teaser: isLastChunk ? data.teaser : undefined,
          isSafetyAlert: isFirstChunk ? !!data.isSafetyAlert : false,
        };

        if (isFirstChunk) {
          firstBotMsgId = bubbleMsg.id;
        }

        runningMessages = [...runningMessages, bubbleMsg];
        setMessages(runningMessages);
      }

      // Persist chat history, counters, and optional background summary AFTER reply is shown
      setTimeout(() => {
        persistMessages(runningMessages, updatedMeters);
        incrementDailyAiUsageCount();
        maybeRefreshSummaryInBackground(runningMessages, activeLang);
      }, 0);

      if (data.isSafetyAlert) {
        setShowCrisisModal(true);
      }

      if (profile.ttsVoiceEnabled && 'speechSynthesis' in window && !data.isRateLimit && firstBotMsgId) {
        speakDialogue(dialogue, firstBotMsgId);
      }
    } catch (err: any) {
      clearTimeout(wakingTimer);
      clearTimeout(thinkingTimer);
      setStreamingText('');
      const isTimeout = err?.name === 'AbortError';
      setReplyFailedError(isTimeout ? uiCopy.timeoutRetryLine : uiCopy.chatErrorLine);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setNetworkSaveNotice(uiCopy.networkErrorLine);
      }
    } finally {
      clearTimeout(wakingTimer);
      clearTimeout(thinkingTimer);
      setIsLoading(false);
    }
  };

  // Text to Speech for Dialogue
  const speakDialogue = (dialogueText: string, msgId: string, onEndCallback?: () => void) => {
    if (!('speechSynthesis' in window)) {
      showToast('Speech synthesis not supported on this phone');
      if (onEndCallback) onEndCallback();
      return;
    }

    if (isSpeaking && activeSpeechId === msgId) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setActiveSpeechId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const clean = dialogueText.replace(/[*_#"]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = speechRate;

    const voices = window.speechSynthesis.getVoices();
    let selectedVoice: SpeechSynthesisVoice | null = null;
    const activeLang = chatLanguageRef.current;

    if (activeLang === 'Bengali' || activeLang === 'Banglish') {
      selectedVoice =
        voices.find((v) => v.lang.toLowerCase() === 'bn-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('bn')) ||
        null;
      utterance.lang = 'bn-IN';
    } else if (activeLang === 'Hindi' || activeLang === 'Hinglish') {
      selectedVoice =
        voices.find((v) => v.lang.toLowerCase() === 'hi-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        null;
      utterance.lang = 'hi-IN';
    } else {
      selectedVoice =
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        null;
      utterance.lang = 'en-IN';
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    // Adapt voice pitch to the love interest's resolved gender (female vs male)
    if (activeGenZVariant?.genderLabel === 'Girl (Ladki)') {
      utterance.pitch = 1.1;
    } else if (activeGenZVariant?.genderLabel === 'Boy (Ladka)') {
      utterance.pitch = 0.94;
    }

    utterance.onend = () => {
      setIsSpeaking(false);
      setActiveSpeechId(null);
      if (onEndCallback) onEndCallback();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setActiveSpeechId(null);
      if (onEndCallback) onEndCallback();
    };

    setIsSpeaking(true);
    setActiveSpeechId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  // Synchronized Auto Story Engine
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const currentMetersRef = useRef(currentMeters);
  currentMetersRef.current = currentMeters;

  const steerDirectionRef = useRef(steerDirection);
  steerDirectionRef.current = steerDirection;

  const scheduleNextAutoPart = useCallback((delayMs?: number) => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (!isAutoPlayingRef.current || isAutoPausedRef.current) return;
    const interval = delayMs !== undefined
      ? delayMs
      : autoSpeedRef.current === 'slow'
      ? 14000
      : autoSpeedRef.current === 'fast'
      ? 7000
      : 10000;
    autoTimerRef.current = setTimeout(() => {
      handleAutoStoryTurn();
    }, interval);
  }, []);

  const handleAutoStoryTurn = async (customSteer?: string) => {
    if (isLoading || isAutoPausedRef.current || !isAutoPlayingRef.current) return;

    if (autoPartsCountRef.current >= maxAutoParts) {
      setIsAutoPaused(true);
      setShowAutoLimitModal(true);
      return;
    }

    setIsLoading(true);
    setRateLimitError(null);

    const activeSteer = customSteer !== undefined ? customSteer : steerDirectionRef.current;
    const activeLang = chatLanguageRef.current;
    const localizedSceneObj = getLocalizedSceneHeading(
      character,
      activeScene.name,
      activeScene.id === 'custom' ? customSceneText : activeScene.description,
      activeLang
    );

    try {
      const requestId = createUniqueChatRequestId('auto_story', messagesRef.current.length);
      const characterForAutoRequest: Character = genZStory
        ? {
            ...character,
            name: resolvedNames.fullName,
            displayName: activeDisplayName,
            fullName: resolvedNames.fullName,
            roleLabel: activeGenZVariant?.roleLabel || resolvedNames.roleLabel,
            storyTitle: genZStory.title,
            partnerPreference: partnerPreferenceRef.current || 'koi_bhi',
            personality: `${genZStory.personality} (${activeGenZVariant?.pronounSubject || ''}, ${genZStory.ageRange}).`,
          }
        : {
            ...character,
            displayName: activeDisplayName,
            fullName: resolvedNames.fullName,
            roleLabel: resolvedNames.roleLabel,
            storyTitle: character.storyTitle || storyRoll?.title,
          };

      const response = await fetchWithBackoff(
        '/api/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId,
            messageCount: messagesRef.current.length,
            character: characterForAutoRequest,
            messages: messagesRef.current,
            userName: profile.name || 'Hero',
            userRole: storyRoll.userRole,
            storyRoll,
            userMood: profile.currentMood || 'Happy',
            scene: {
              name: localizedSceneObj.name,
              description: localizedSceneObj.description,
            },
            language: activeLang,
            mode: 'story',
            currentMeters: currentMetersRef.current,
            storyGoal: storyRoll.goal || storyGoal,
            storySummary: storySummaryRef.current,
            customApiKey: profile.customApiKey,
            isAutoStory: true,
            steerDirection: activeSteer,
          }),
        },
        (waitSecs) => {
          showToast(`The story is pausing for a moment. Retrying in ${waitSecs}s...`);
        },
        { isBackgroundAutoRequest: true }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 429 || data.isRateLimit) {
        setIsAutoPaused(true);
        setRateLimitError('The story is taking a short break. Try again in a minute.');
        setReplyFailedError('Could not get a reply. Tap to retry.');
        setIsLoading(false);
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const narration = (data.narration || '').trim();
      const dialogue = (data.dialogue || data.reply || '').trim();
      if (!dialogue && !narration) {
        throw new Error('Empty auto story reply');
      }
      const speakerForReply = data.characterName || activeDisplayName;
      const combinedText =
        data.reply ||
        (narration
          ? `*${narration}* ${speakerForReply}: "${dialogue}"`
          : `${speakerForReply}: "${dialogue}"`);

      // Update meters
      const rawUpdatedMeters =
        Array.isArray(data.meters) && data.meters.length > 0
          ? data.meters
          : currentMetersRef.current.map((m, i) => ({
              ...m,
              value: Math.min(100, Math.max(0, m.value + (i === 0 ? 1 : 0))),
              delta: i === 0 ? 1 : 0,
            }));
      const updatedMeters = translateMetersList(rawUpdatedMeters, activeLang);

      setCurrentMeters(updatedMeters);
      checkMetersForEnding(updatedMeters);

      const botMessage: ChatMessage = {
        id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: 'character',
        text: combinedText,
        narration,
        dialogue,
        characterName: speakerForReply,
        meters: updatedMeters,
        timestamp: Date.now(),
        quickReplies:
          Array.isArray(data.quickReplies) && data.quickReplies.length > 0
            ? data.quickReplies
            : getLocalizedQuickReplies(activeLang, activeDisplayName),
        choices:
          Array.isArray(data.choices) && data.choices.length > 0
            ? data.choices
            : getLocalizedStoryChoices(activeLang),
        teaser: data.teaser,
        isAutoStory: true,
        isSafetyAlert: !!data.isSafetyAlert,
      };

      const updated = [...messagesRef.current, botMessage];
      setMessages(updated);
      persistMessages(updated, updatedMeters);

      const nextCount = autoPartsCountRef.current + 1;
      setAutoPartsCount(nextCount);

      if (nextCount >= maxAutoParts) {
        setIsAutoPaused(true);
        setShowAutoLimitModal(true);
        return;
      }

      // Voice read-aloud or interval timer
      if (profile.ttsVoiceEnabled && 'speechSynthesis' in window) {
        speakDialogue(dialogue, botMessage.id, () => {
          if (isAutoPlayingRef.current && !isAutoPausedRef.current) {
            scheduleNextAutoPart(1500);
          }
        });
      } else {
        const delay = autoSpeedRef.current === 'slow' ? 14000 : autoSpeedRef.current === 'fast' ? 7000 : 10000;
        scheduleNextAutoPart(delay);
      }
    } catch {
      setIsAutoPaused(true);
      setReplyFailedError('Could not get a reply. Tap to retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const startAutoStory = () => {
    setIsAutoPlaying(true);
    setIsAutoPaused(false);
    setAutoPartsCount(0);
    showToast('Auto Story started!');
    setTimeout(() => {
      handleAutoStoryTurn();
    }, 500);
  };

  const stopAutoStory = () => {
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsAutoPlaying(false);
    setIsAutoPaused(false);
    showToast('You took over the story!');
  };

  const togglePauseAutoStory = () => {
    if (isAutoPaused) {
      setIsAutoPaused(false);
      showToast('Story resumed');
      scheduleNextAutoPart(800);
    } else {
      setIsAutoPaused(true);
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      showToast('Story paused');
    }
  };

  const cycleSpeed = () => {
    const next = autoSpeed === 'slow' ? 'normal' : autoSpeed === 'normal' ? 'fast' : 'slow';
    setAutoSpeed(next);
    showToast(`Speed: ${next === 'slow' ? 'Slow (14s)' : next === 'fast' ? 'Fast (7s)' : 'Normal (10s)'}`);
  };

  const applySteer = (direction: string) => {
    setSteerDirection(direction);
    steerDirectionRef.current = direction;
    setShowSteerModal(false);
    showToast(`Narrative steered: ${direction}`);
    if (isAutoPlayingRef.current && !isLoading && !isAutoPausedRef.current) {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      handleAutoStoryTurn(direction);
    }
  };

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  // Speech to Text (Mic button)
  const toggleRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Speech recognition not supported in this browser');
      return;
    }

    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = false;

      if (chatLanguage === 'Bengali' || chatLanguage === 'Banglish') {
        recognition.lang = 'bn-IN';
      } else if (chatLanguage === 'Hindi' || chatLanguage === 'Hinglish') {
        recognition.lang = 'hi-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => {
        setIsRecording(true);
        showToast('Listening... Speak now');
      };

      recognition.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        if (text) {
          setInputText(text);
          handleSendMessage(text);
        }
      };

      recognition.onerror = (e: any) => {
        setIsRecording(false);
        if (e.error !== 'no-speech') {
          showToast('Microphone notice. Please try again.');
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch (e) {
      setIsRecording(false);
      showToast('Microphone access needed');
    }
  };

  // Long-press Context menu (Requirement 4: Long-press on a message opens menu; cancel if scrolling)
  const handleTouchStart = (msg: ChatMessage) => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    touchTimerRef.current = setTimeout(() => {
      setSelectedMessage(msg);
    }, 450);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  const handleFastForwardStory = () => {
    if (isLoading) return;
    if (isAutoPlaying) {
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
      if (isAutoPaused) {
        setIsAutoPaused(false);
        isAutoPausedRef.current = false;
      }
      handleAutoStoryTurn();
    } else {
      // Trigger one immediate story continuation turn or cycle fast speed
      setIsAutoPlaying(true);
      isAutoPlayingRef.current = true;
      setIsAutoPaused(false);
      isAutoPausedRef.current = false;
      handleAutoStoryTurn();
    }
  };

  const handleRestartChat = () => {
    const activeLang = chatLanguageRef.current;
    if (genZStory) {
      // Reset to initial partner preference based on story audience & user gender
      // (shows choice card only when audience === 'both' and user.gender is 'unspecified')
      const nextPref = resolveInitialPartnerPreference(genZStory, profile.gender);
      setPartnerPreference(nextPref);
      partnerPreferenceRef.current = nextPref;
      const freshRoll = buildGenZStoryRoll(
        genZStory,
        profile.name,
        nextPref || undefined,
        profile.gender
      );
      const resetMeters = getGenZInitialMeters();
      const initialNarration = freshRoll.startingScene.narration;
      const initialDialogue = freshRoll.startingScene.dialogue;
      const speakerName = freshRoll.startingScene.speaker;
      const reset: ChatMessage[] = [
        {
          id: `init-${Date.now()}`,
          sender: 'character',
          text: `*${initialNarration}* ${speakerName}: "${initialDialogue}"`,
          narration: initialNarration,
          dialogue: initialDialogue,
          characterName: speakerName,
          meters: resetMeters,
          timestamp: Date.now(),
          quickReplies: getLocalizedQuickReplies(activeLang, speakerName),
          choices: getLocalizedStoryChoices(activeLang),
        },
      ];
      setStoryRoll(freshRoll);
      setStoryGoal(freshRoll.goal);
      setMessages(reset);
      setVisibleCount(INITIAL_VISIBLE_MESSAGES);
      setCurrentMeters(resetMeters);
      setEndingCard(null);
      setRateLimitError(null);
      setReplyFailedError(null);
      setNetworkSaveNotice(null);
      persistMessages(
        reset,
        resetMeters,
        mode,
        activeScene,
        customSceneText,
        activeLang,
        freshRoll,
        freshRoll.goal,
        nextPref || undefined
      );
      showToast('Story restarted!');
      return;
    }

    const freshRoll = getStoryRoll(character, profile.name, activeLang, undefined, profile.gender);
    const freshConfig = getDefaultMetersAndGoal(
      character.genre,
      activeDisplayName,
      activeLang,
      character.id,
      profile.gender
    );
    const resetMeters = freshConfig.meters;
    const initialNarration = freshRoll.startingScene.narration;
    const initialDialogue = freshRoll.startingScene.dialogue;
    const speakerName = freshRoll.startingScene.speaker;
    const reset: ChatMessage[] = [
      {
        id: `init-${Date.now()}`,
        sender: 'character',
        text: `*${initialNarration}* ${speakerName}: "${initialDialogue}"`,
        narration: initialNarration,
        dialogue: initialDialogue,
        characterName: speakerName,
        meters: resetMeters,
        timestamp: Date.now(),
        quickReplies: getLocalizedQuickReplies(activeLang, speakerName),
        choices: getLocalizedStoryChoices(activeLang),
      },
    ];
    setStoryRoll(freshRoll);
    setStoryGoal(freshConfig.goal);
    setMessages(reset);
    setVisibleCount(INITIAL_VISIBLE_MESSAGES);
    setCurrentMeters(resetMeters);
    setEndingCard(null);
    setRateLimitError(null);
    setReplyFailedError(null);
    setNetworkSaveNotice(null);
    persistMessages(reset, resetMeters, mode, activeScene, customSceneText, activeLang, freshRoll, freshConfig.goal);
    showToast('Story restarted!');
  };

  // Localized UI & Play Guide labels in chatLanguage (Requirement 4 & 5)
  const playGuideLabels = getLocalizedPlayGuideLabels(chatLanguage, profile.name, activeDisplayName);
  const localizedScene = getLocalizedSceneHeading(
    character,
    activeScene.name,
    activeScene.id === 'custom' ? customSceneText : activeScene.description,
    chatLanguage
  );

  // Last character message quick replies & What happens next choices
  const lastCharacterMessage = [...messages].reverse().find((m) => m.sender === 'character');
  const activeQuickReplies =
    lastCharacterMessage?.quickReplies && lastCharacterMessage.quickReplies.length > 0
      ? lastCharacterMessage.quickReplies
      : getLocalizedQuickReplies(chatLanguage, activeDisplayName);
  const activeChoices =
    lastCharacterMessage?.choices && lastCharacterMessage.choices.length > 0
      ? lastCharacterMessage.choices
      : getLocalizedStoryChoices(chatLanguage);

  // Requirement 6: Render only the last 50 messages at first and load older ones when scrolling up
  const { visibleMessages, hiddenCount, hasOlderMessages } = getVisibleMessagesSlice(
    messages,
    visibleCount
  );

  return (
    <div
      style={{
        height: visualViewportBox.height,
        top: `${visualViewportBox.top}px`,
        ...(sharedOriginStyle || {}),
      }}
      data-testid="chat-screen-container"
      className={`fixed left-0 right-0 z-50 flex flex-col overflow-hidden bg-[#0B0B0B] text-white select-none ${
        sharedOriginStyle ? '' : 'screen-transition-enter'
      }`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#1F2126] border border-[#E5173F]/60 text-white text-xs font-semibold transition-opacity duration-150">
          {toastMessage}
        </div>
      )}

      {/* Pre-Story Partner Choice Card ("Aap kiske saath ye kahani chahte ho?" -> Ladka / Ladki / Koi bhi) */}
      {genZStory && partnerPreference === null && (
        <div
          data-testid="genz-partner-choice-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 animate-fadeIn"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#181920] border border-zinc-700 p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#E5173F]/20 border border-[#E5173F]/40 text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                Gen Z Romance · {genZStory.city}
              </span>
              <span className="text-2xl">{genZStory.posterTheme.iconEmoji}</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
                Aap kiske saath ye kahani chahte ho?
              </h2>
              <p className="text-xs text-zinc-300 font-medium">
                {genZStory.title} — "{genZStory.tagline}"
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                data-testid="partner-choice-ladka"
                onClick={() => handleSelectPartnerPreference('ladka')}
                className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-[#E5173F] transition active:scale-98 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="text-left min-w-0">
                  <div className="text-sm font-extrabold text-white">Ladka</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {genZStory.ladka.name} • {genZStory.ageRange.replace(' (Adult)', '')} • {genZStory.city}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E5173F]/20 text-rose-300 text-xs font-bold shrink-0 whitespace-nowrap">
                  Start →
                </span>
              </button>

              <button
                type="button"
                data-testid="partner-choice-ladki"
                onClick={() => handleSelectPartnerPreference('ladki')}
                className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-[#E5173F] transition active:scale-98 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="text-left min-w-0">
                  <div className="text-sm font-extrabold text-white">Ladki</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {genZStory.ladki.name} • {genZStory.ageRange.replace(' (Adult)', '')} • {genZStory.city}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#E5173F]/20 text-rose-300 text-xs font-bold shrink-0 whitespace-nowrap">
                  Start →
                </span>
              </button>

              <button
                type="button"
                data-testid="partner-choice-koi-bhi"
                onClick={() => handleSelectPartnerPreference('koi_bhi')}
                className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400 transition active:scale-98 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="text-left min-w-0">
                  <div className="text-sm font-extrabold text-amber-300">Koi bhi</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    Surprise me ({resolveGenZVariant(genZStory, 'koi_bhi').name})
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold shrink-0 whitespace-nowrap">
                  Start →
                </span>
              </button>
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px] text-zinc-400 border-t border-zinc-800">
              <span>AI story. Not real people.</span>
              <button
                type="button"
                onClick={onBack}
                className="text-zinc-300 hover:text-white underline cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Top Header: Back button (48x48), Center Character Pill, Menu button (48x48) */}
      <header className="flex-shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-[#0B0B0B] border-b border-[#1F2126] z-20 pt-safe">
        {/* Back Button (>= 48x48px) */}
        <button
          type="button"
          onClick={onBack}
          className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-[#1F2126] border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95 transition flex-shrink-0 cursor-pointer"
          aria-label="Back to chats"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Center Rounded Pill */}
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          className="flex-1 min-h-[48px] flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#1F2126] border border-zinc-800 active:border-zinc-600 transition cursor-pointer min-w-0 text-left"
          aria-label={`View profile for ${activeDisplayName}`}
        >
          <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-zinc-700">
            <CharacterPortrait
              character={character}
              size="sm"
              customApiKey={profile.customApiKey}
              showRetry={false}
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-[#1F2126]" />
          </div>

          <div className="min-w-0 flex-1 leading-tight text-left">
            <span className="font-bold text-xs sm:text-sm text-white truncate block">
              {genZStory ? genZStory.title : (character.storyTitle || storyRoll.title || resolvedNames.fullName)}
            </span>
            <span className="text-[10px] text-[#8E929B] truncate block">
              {genZStory
                ? `Gen Z Romance · ${genZStory.city} · ${chatLanguage}`
                : `Roleplay · ${character.genre} · ${chatLanguage}`}
            </span>
          </div>
        </button>

        {/* Three-dot menu button (>= 48x48px) */}
        <button
          type="button"
          onClick={() => setShowHeaderMenu(!showHeaderMenu)}
          className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-[#1F2126] border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95 transition flex-shrink-0 cursor-pointer"
          aria-label="More options"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Header Dropdown Menu Modal */}
      {showHeaderMenu && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16 bg-black/75 animate-in fade-in"
          onClick={() => setShowHeaderMenu(false)}
        >
          <div
            className="w-80 max-h-[85vh] overflow-y-auto no-scrollbar rounded-2xl bg-[#1F2126] border border-zinc-700 p-3 text-white space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Play Guide / Story Roll Overview in Menu */}
            <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-400">
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>{playGuideLabels.playGuideTitle}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 font-normal">
                  {character.genre}
                </span>
              </div>
              <h4 className="text-xs font-bold text-white">{storyRoll.title}</h4>
              <div className="text-[11px] text-zinc-300 space-y-1 pt-1 border-t border-zinc-800">
                <div className="flex items-start gap-1.5">
                  <User className="w-3 h-3 text-amber-300 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-200">{playGuideLabels.mainCharacterLabel}:</strong> {profile.name || 'You'} ({storyRoll.userRole})
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3 h-3 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-200">{playGuideLabels.settingLabel}:</strong> {storyRoll.setting}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <Users className="w-3 h-3 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-200">{playGuideLabels.otherCharactersLabel}:</strong> {storyRoll.otherCharacters.join(', ')}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <Target className="w-3 h-3 text-[#E5173F] flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-zinc-200">{playGuideLabels.storyGoalLabel}:</strong> {storyGoal}
                  </span>
                </div>
              </div>
            </div>

            {/* Current Relationship Meters Summary */}
            <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-1.5">
              <span className="text-[10px] text-zinc-400 font-medium block">{playGuideLabels.relationshipMeterLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                {currentMeters.map((meter) => (
                  <div key={meter.id} className="text-left">
                    <div className="text-[11px] font-semibold text-zinc-200 flex items-center justify-between">
                      <span>{translateMeterName(meter.id || meter.name, chatLanguage)}</span>
                      <span className="text-[#E5173F] font-mono">{meter.value}/100</span>
                    </div>
                    <div className="w-full h-1 bg-zinc-800 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, meter.value)}%`,
                          backgroundColor: meter.color || '#E5173F',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Requirement 6 & 8: "Language: {chatLanguage}" small line + "Story language" 5-language selector row */}
            <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <span>🌐</span>
                  <span>Story language</span>
                </span>
                <span className="text-[11px] text-amber-300 font-medium">
                  Language: {chatLanguage}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ALL_STORY_LANGUAGES.map((lang) => {
                  const isSelected = chatLanguage === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => handleSelectStoryLanguage(lang)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#E5173F] border-[#E5173F] text-white shadow-sm'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mandatory AI disclaimer in Menu */}
            <div className="px-2 py-1 text-center text-[11px] text-zinc-400 font-medium border-y border-zinc-800/80">
              AI story. Not real people. · Language: {chatLanguage}
            </div>

            {/* Menu Actions */}
            <div className="space-y-1">
              <button
                onClick={() => {
                  setShowHeaderMenu(false);
                  if (isAutoPlaying) {
                    stopAutoStory();
                  } else {
                    startAutoStory();
                  }
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
              >
                {isAutoPlaying ? (
                  <Pause className="w-4 h-4 text-amber-400" />
                ) : (
                  <Play className="w-4 h-4 fill-amber-400 text-amber-400" />
                )}
                <span>{isAutoPlaying ? 'Stop Auto Story' : 'Start Auto Story (Auto-play)'}</span>
              </button>

              <button
                onClick={() => {
                  setShowHeaderMenu(false);
                  setShowVoiceCall(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-[12px] type-xs text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#E5173F]" />
                <span>Start Voice Call</span>
              </button>

              <button
                onClick={() => {
                  setShowHeaderMenu(false);
                  setShowSceneModal(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
              >
                <span>{activeScene.emoji}</span>
                <span className="truncate">{playGuideLabels.sceneHeadingPrefix}: {localizedScene.name}</span>
              </button>

              <button
                onClick={() => {
                  setShowHeaderMenu(false);
                  setShowProfileModal(true);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
              >
                <Info className="w-4 h-4 text-zinc-400" />
                <span>Character Profile & Lore</span>
              </button>

              <button
                onClick={() => {
                  setShowHeaderMenu(false);
                  handleRestartChat();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-amber-300 hover:bg-zinc-800 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Story (Play Again)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Requirement 4: The message list is the ONLY scrolling area. Smooth scrolling & overscroll-behavior: contain */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth px-3 py-3 space-y-3 no-scrollbar relative"
      >
        {/* Play Guide / Story Roll Prologue Card at Top of Feed */}
        <div className="rounded-2xl bg-[#1F2126] border border-zinc-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setIsOverviewExpanded(!isOverviewExpanded)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 bg-zinc-900/90 cursor-pointer text-left"
            aria-expanded={isOverviewExpanded}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#E5173F] flex-shrink-0" />
              <span className="text-xs font-bold text-white truncate font-brand-serif">
                {storyRoll.title}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 font-medium flex-shrink-0">
                {playGuideLabels.playGuideTitle}
              </span>
            </div>
            <span className="text-zinc-400 p-1 flex-shrink-0">
              {isOverviewExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {isOverviewExpanded && (
            <div className="p-3.5 space-y-2.5 text-xs border-t border-zinc-800/80 bg-[#1F2126]/60">
              <div className="px-2.5 py-1.5 rounded-xl bg-zinc-900/80 border border-zinc-800/80 text-amber-200 font-semibold text-[11px]">
                {playGuideLabels.welcomeLine}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-start gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-300 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-zinc-400">{playGuideLabels.mainCharacterLabel}: </span>
                    <strong className="text-amber-200">{profile.name || 'Hero'}</strong>
                    <span className="text-zinc-300"> ({storyRoll.userRole})</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-zinc-400">{playGuideLabels.settingLabel}: </span>
                    <span className="text-zinc-200">{storyRoll.setting}</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <Users className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-zinc-400">{playGuideLabels.otherCharactersLabel}: </span>
                    <span className="text-zinc-200">{storyRoll.otherCharacters.join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#E5173F] flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="text-zinc-400">{playGuideLabels.storyGoalLabel}: </span>
                    <strong className="text-white">{storyGoal}</strong>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-800/50 flex items-center justify-between text-[10px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span>{activeScene.emoji}</span>
                  <span>
                    {playGuideLabels.sceneHeadingPrefix}:{' '}
                    <strong className="text-zinc-200">{localizedScene.name}</strong>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#E5173F]">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>{playGuideLabels.howToPlayLabel}</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Requirement 6: Load older messages button when more than 50 messages exist */}
        {hasOlderMessages && (
          <div className="flex justify-center py-1">
            <button
              type="button"
              onClick={loadOlderMessages}
              className="px-4 py-2 min-h-[40px] rounded-full bg-[#1F2126] border border-zinc-700 text-xs font-semibold text-zinc-200 active:scale-95 transition cursor-pointer"
            >
              Load older messages ({hiddenCount} earlier)
            </button>
          </div>
        )}

        {/* Message Items (last 50 messages initially, memoized so streaming never re-renders settled rows) */}
        {(() => {
          const latestMeteredMsgId =
            [...visibleMessages].reverse().find((m) => m.meters && m.meters.length > 0)?.id || '';
          return visibleMessages.map((msg) => (
            <ChatMessageRow
              key={msg.id}
              msg={msg}
              isFavorited={favoriteMsgIds.includes(msg.id)}
              isLatestMetered={msg.id === latestMeteredMsgId}
              isSpeakingThis={isSpeaking && activeSpeechId === msg.id}
              activeDisplayName={activeDisplayName}
              characterAvatarEmoji={character.avatarEmoji}
              characterAccentColor={character.accentColor}
              characterIsNatok={Boolean(character.isNatok)}
              chatLanguage={chatLanguage}
              relationshipMeterLabel={playGuideLabels.relationshipMeterLabel}
              userName={profile.name || 'You'}
              userRole={storyRoll.userRole}
              parseMessage={parseMessageParts}
              onOpenProfile={handleOpenProfileCb}
              onTouchStartMsg={handleTouchStart}
              onTouchEndMsg={handleTouchEnd}
              onSelectMessage={handleSelectMessageCb}
              onSpeakDialogue={speakDialogue}
            />
          ));
        })()}

        {/* Live streaming reply bubble (renders incoming text immediately without re-rendering settled messages) */}
        {isLoading && streamingText.trim().length > 0 && (() => {
          const draft = extractDisplayDraftFromStreamText(streamingText, activeDisplayName);
          return (
            <div className="flex items-end gap-2 justify-start will-change-transform" data-testid="chat-streaming-bubble">
              <div className="w-7 h-7 rounded-full bg-[#1F2126] border border-zinc-700 flex items-center justify-center text-xs flex-shrink-0">
                {character.avatarEmoji}
              </div>
              <div className="w-[90%] sm:max-w-xl rounded-2xl rounded-bl-xs p-3 bg-[#1F2126] border border-zinc-800 text-zinc-100 space-y-1.5">
                {draft.narration && (
                  <div className="text-zinc-400 italic text-xs sm:text-sm leading-relaxed border-l-2 border-zinc-700/60 pl-2.5 py-0.5">
                    *{draft.narration}*
                  </div>
                )}
                {draft.dialogue && (
                  <div className="text-white font-medium text-xs sm:text-sm leading-relaxed">
                    <span className="font-bold mr-1.5" style={{ color: character.accentColor || '#FDE68A' }}>
                      {activeDisplayName}:
                    </span>
                    <span>{draft.dialogue}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* AI Typing Indicator showing character's own name immediately + 5s server waking / 6s still thinking */}
        {isLoading && !streamingText.trim() && (
          <div className="flex items-end gap-2 justify-start chat-bubble-enter will-change-transform" data-testid="chat-typing-indicator">
            <div className="w-7 h-7 rounded-full bg-[#1F2126] border border-zinc-700 flex items-center justify-center text-xs flex-shrink-0">
              {character.avatarEmoji}
            </div>
            <div className="rounded-2xl rounded-bl-xs bg-[#1F2126] border border-zinc-800 px-4 py-2.5 flex items-center gap-2 text-xs text-zinc-300">
              <div className="flex items-center gap-1 mr-1">
                <span
                  className="w-2 h-2 rounded-full bg-[#E5173F] typing-dot-bounce"
                  style={{ animationDelay: '0ms' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-amber-400 typing-dot-bounce"
                  style={{ animationDelay: '150ms' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-zinc-400 typing-dot-bounce"
                  style={{ animationDelay: '300ms' }}
                />
              </div>
              <span className="text-[11px] font-bold text-white" data-testid="chat-typing-name">
                {formatCharacterTypingLabel(activeDisplayName)}
              </span>
              {waitingStage === 'waking' && (
                <span className="text-[11px] text-amber-300" data-testid="chat-loading-line">
                  · {uiCopy.serverWakingLine}
                </span>
              )}
              {waitingStage === 'thinking' && (
                <span className="text-[11px] text-zinc-400" data-testid="chat-loading-line">
                  · {uiCopy.stillThinkingLine}
                </span>
              )}
            </div>
          </div>
        )}

        {/* "What happens next?" Story Mode Cards inside scrollable feed so the bottom input bar stays clean and fixed */}
        {mode === 'story' && activeChoices.length > 0 && !isLoading && (
          <div className="pt-1 pb-2 space-y-1.5">
            <div className="text-[11px] font-semibold text-amber-400 flex items-center gap-1 px-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{playGuideLabels.whatHappensNextTitle}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {activeChoices.map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(choice)}
                  className="w-full min-h-[44px] text-left px-3.5 py-2 rounded-xl text-xs font-medium bg-[#1F2126] border border-zinc-800 text-amber-200 active:scale-[0.99] transition flex items-center justify-between cursor-pointer"
                >
                  <span>{choice}</span>
                  <span className="text-xs text-amber-400 pl-2">→</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Requirement 4: Round "scroll to bottom" arrow appears when scrolled up and is hidden at the bottom */}
      {showScrollToBottom && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-32 right-4 z-30 w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-[#1F2126] border border-zinc-700 text-white flex items-center justify-center active:scale-95 transition will-change-transform cursor-pointer"
          aria-label="Scroll to bottom"
        >
          <ArrowDown className="w-5 h-5 text-[#E5173F]" />
        </button>
      )}

      {/* Fixed Bottom Controls & Input Area (never scrolls away) */}
      <div
        className="flex-shrink-0 bg-[#0B0B0B] border-t border-[#1F2126] z-30"
        style={{
          paddingBottom: visualViewportBox.isKeyboardOpen
            ? '6px'
            : 'max(env(safe-area-inset-bottom, 0px), 8px)',
        }}
      >
        {/* Requirement 5: Offline / Failed Send Message Banner */}
        {networkSaveNotice && (
          <div
            role="status"
            className="px-3.5 py-1.5 bg-amber-950/90 border-b border-amber-500/40 text-amber-200 text-xs font-medium flex items-center justify-between gap-2"
          >
            <span>{networkSaveNotice}</span>
            <button
              type="button"
              onClick={() => setNetworkSaveNotice(null)}
              className="p-1 text-amber-300"
              aria-label="Dismiss network notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Requirement 5: Free AI limit small line above input bar while keeping input bar visible */}
        {rateLimitError && (
          <div
            role="status"
            className="px-3.5 py-1.5 bg-zinc-900 border-b border-amber-500/30 flex items-center justify-between gap-2 text-xs text-amber-200"
          >
            <span>{uiCopy.rateLimitErrorLine}</span>
            {lastAttemptedText && (
              <button
                type="button"
                onClick={() => {
                  setRateLimitError(null);
                  handleSendMessage(lastAttemptedText);
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-black font-bold text-[11px] flex-shrink-0 cursor-pointer"
              >
                {uiCopy.tryAgain}
              </button>
            )}
          </div>
        )}

        {/* Lightbulb 3 Suggested Replies Drawer */}
        {showSuggestions && (
          <div className="px-3 py-2 bg-[#1F2126] border-b border-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-semibold text-amber-400 mb-1.5">
              <div className="flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Suggested Replies</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSuggestions(false)}
                className="p-1 text-zinc-400"
                aria-label="Close suggested replies"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {activeQuickReplies.slice(0, 3).map((reply, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSendMessage(reply)}
                  className="flex-shrink-0 min-h-[38px] text-xs px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-100 active:scale-95 transition cursor-pointer"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Requirement 2: Thin row above the input bar with the "Auto" button (play icon) and the fast-forward button */}
        <div className="px-3 py-1.5 bg-[#121317] border-b border-[#1F2126] flex items-center justify-between gap-2 max-w-2xl mx-auto">
          <div className="flex items-center gap-2">
            {/* "Auto" button with play/pause icon */}
            <button
              type="button"
              onClick={() => {
                if (isAutoPlaying) {
                  togglePauseAutoStory();
                } else {
                  startAutoStory();
                }
              }}
              className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${
                isAutoPlaying && !isAutoPaused
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#1F2126] border-zinc-700 text-zinc-200'
              }`}
              aria-label="Auto"
            >
              {isAutoPlaying && !isAutoPaused ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span>Auto</span>
            </button>

            {/* Fast-forward button */}
            <button
              type="button"
              onClick={handleFastForwardStory}
              disabled={isLoading}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[#1F2126] border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 disabled:opacity-40 active:scale-95 transition cursor-pointer"
              aria-label="Fast-forward story"
              title="Fast-forward next story beat"
            >
              <FastForward className="w-3.5 h-3.5 text-amber-400" />
              <span>Fast-forward</span>
            </button>
          </div>

          {/* Right side of thin row: active Auto Story controls or scene indicator */}
          {isAutoPlaying ? (
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] text-amber-300 font-mono">
                {autoPartsCount}/{maxAutoParts}
              </span>
              <button
                type="button"
                onClick={() => setShowSteerModal(true)}
                className="min-h-[30px] px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <Compass className="w-3 h-3 text-amber-400" />
                <span>Steer</span>
              </button>
              <button
                type="button"
                onClick={stopAutoStory}
                className="min-h-[30px] px-2.5 py-1 rounded-full bg-[#E5173F]/20 border border-[#E5173F]/50 text-[11px] font-semibold text-rose-300 cursor-pointer"
              >
                Stop
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={cycleSpeed}
              className="min-h-[30px] px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400 cursor-pointer"
              aria-label="Change auto story speed"
            >
              {autoSpeed === 'slow' ? 'Slow 14s' : autoSpeed === 'fast' ? 'Fast 7s' : 'Normal 10s'}
            </button>
          )}
        </div>

        {/* Requirement 2 & 5: Fixed Bottom Input Bar designed for one-hand thumb use */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(undefined, true);
          }}
          className="px-2.5 pt-2 pb-1 flex items-end gap-2 max-w-2xl mx-auto"
        >
          {/* Lightbulb Button (>= 48x48px, shows 3 suggested replies) */}
          <button
            type="button"
            onClick={() => setShowSuggestions(!showSuggestions)}
            className={`w-12 h-12 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center border transition active:scale-95 flex-shrink-0 cursor-pointer ${
              showSuggestions
                ? 'bg-amber-500 border-amber-400 text-black font-bold'
                : 'bg-[#1F2126] border-zinc-800 text-amber-400'
            }`}
            aria-label="Suggested replies"
            title="Show 3 suggested replies"
          >
            <Lightbulb className="w-5 h-5" />
          </button>

          {/* Rounded Multi-line Textarea (placeholder "Type your message", >= 16px text, grows up to 4 lines, never disabled during AI reply) */}
          <div className="flex-1 min-w-0 flex items-center">
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={1500}
              value={inputText}
              onChange={(e) => {
                if (isAutoPlaying) {
                  stopAutoStory();
                }
                if (networkSaveNotice) {
                  setNetworkSaveNotice(null);
                }
                updateInputAndDraft(e.target.value.slice(0, 1500));
              }}
              onKeyDown={(e) => {
                const isMobilePhone =
                  typeof window !== 'undefined' &&
                  (window.matchMedia?.('(pointer: coarse)').matches ||
                    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
                const shouldSend = shouldSubmitOnEnter({
                  key: e.key,
                  shiftKey: e.shiftKey,
                  isComposing: Boolean((e.nativeEvent as any)?.isComposing),
                  isMobilePhone,
                });
                if (shouldSend) {
                  e.preventDefault();
                  handleSendMessage(undefined, true);
                }
              }}
              placeholder={isRecording ? 'Listening...' : 'Type your message'}
              aria-label="Type your message"
              style={{
                fontSize: '16px',
                lineHeight: '22px',
                height: `${textareaLayout.heightPx}px`,
                maxHeight: '108px',
                overflowY: textareaLayout.overflowY,
                unicodeBidi: 'plaintext',
              }}
              className="w-full px-4 py-2.5 rounded-3xl bg-[#1F2126] border border-zinc-800 text-base text-white placeholder-zinc-400 focus:outline-none focus:border-[#E5173F] resize-none transition"
            />
          </div>

          {/* Round Mic Button (>= 48x48px, speech to text) */}
          <button
            type="button"
            onClick={toggleRecording}
            className={`w-12 h-12 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center border transition active:scale-95 flex-shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-[#E5173F]/30 border-[#E5173F] text-[#E5173F]'
                : 'bg-[#1F2126] border-zinc-800 text-zinc-300'
            }`}
            aria-label="Speech to text"
            title={isRecording ? 'Stop Recording' : 'Speech to text'}
          >
            {isRecording ? <MicOff className="w-5 h-5 text-[#E5173F]" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Round Send Button (>= 48x48px, active only when there is text and AI is not replying; keeps keyboard open) */}
          <button
            type="submit"
            onMouseDown={(e) => e.preventDefault()}
            disabled={!inputText.trim() || isLoading}
            className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center bg-[#E5173F] text-white disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition will-change-transform flex-shrink-0 cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>

        {/* Requirement 3: Small message under the input bar when AI call fails: friendly error + Retry button */}
        {replyFailedError && (
          <div
            role="alert"
            onClick={() => {
              if (!isLoading) {
                const retryText =
                  lastAttemptedText ||
                  [...messages].reverse().find((m) => m.sender === 'user')?.text ||
                  '';
                if (retryText) {
                  handleSendMessage(retryText, false, true);
                }
              }
            }}
            className="px-3.5 py-2 bg-rose-950/90 border-t border-rose-500/40 flex items-center justify-between gap-2 text-xs text-rose-200 max-w-2xl mx-auto cursor-pointer"
          >
            <span>{replyFailedError}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!isLoading) {
                  const retryText =
                    lastAttemptedText ||
                    [...messages].reverse().find((m) => m.sender === 'user')?.text ||
                    '';
                  if (retryText) {
                    handleSendMessage(retryText, false, true);
                  }
                }
              }}
              className="px-3 py-1 rounded-lg bg-[#E5173F] hover:bg-rose-600 text-white font-bold text-[11px] flex-shrink-0 cursor-pointer"
            >
              {uiCopy.tryAgain}
            </button>
          </div>
        )}
      </div>

      {/* Steer Story Direction Modal (Requirement 4) */}
      {showSteerModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/85 animate-in fade-in"
          onClick={() => setShowSteerModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#1F2126] border border-zinc-700 p-5 text-white space-y-4 animate-in slide-in-from-bottom-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm text-white">Steer Story Direction</h3>
              </div>
              <button
                onClick={() => setShowSteerModal(false)}
                className="p-1 rounded-full text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300">
              Choose a mood or twist for the upcoming parts of the story:
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'Romantic', label: '💖 Romantic', desc: 'Emotional intimacy & sparks' },
                { id: 'Dramatic', label: '🎭 Dramatic', desc: 'Tension, conflict & stakes' },
                { id: 'Mysterious', label: '🔍 Mysterious', desc: 'Clues, secrets & suspense' },
                { id: 'Funny', label: '😂 Funny', desc: 'Humor, banter & comedy' },
              ].map((mood) => (
                <button
                  key={mood.id}
                  onClick={() => applySteer(mood.id)}
                  className={`p-3 rounded-2xl border text-left transition active:scale-95 cursor-pointer ${
                    steerDirection === mood.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-200'
                  }`}
                >
                  <div className="text-xs font-bold">{mood.label}</div>
                  <div className="text-[10px] text-zinc-400 mt-0.5">{mood.desc}</div>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-1 border-t border-zinc-800">
              <span className="text-[11px] text-zinc-400 font-medium">Or custom steering cue:</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customSteerInput}
                  onChange={(e) => setCustomSteerInput(e.target.value)}
                  placeholder="e.g. It suddenly starts raining..."
                  className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  disabled={!customSteerInput.trim()}
                  onClick={() => {
                    applySteer(customSteerInput.trim());
                    setCustomSteerInput('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 disabled:opacity-40 text-black font-bold text-xs transition cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto Story Quota-Guard Limit Modal (Requirement 6) */}
      {showAutoLimitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#1F2126] border border-zinc-700 p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center bg-amber-500/10 border border-amber-500/30">
              <Play className="w-7 h-7 text-amber-400 fill-amber-400" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white font-brand-serif">
                {uiCopy.moveAhead}?
              </h3>
              <p className="text-xs text-zinc-300">
                Abhi tak <strong className="text-amber-300">{maxAutoParts} scenes</strong> poore ho gaye! Kahani aage badhayein?
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => {
                  setShowAutoLimitModal(false);
                  setAutoPartsCount(0);
                  setIsAutoPaused(false);
                  scheduleNextAutoPart(600);
                  showToast(`${uiCopy.moveAhead} (+${maxAutoParts})`);
                }}
                className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition active:scale-95 cursor-pointer"
              >
                {uiCopy.moveAhead} (+{maxAutoParts})
              </button>

              <button
                onClick={() => {
                  setShowAutoLimitModal(false);
                  stopAutoStory();
                }}
                className="flex-1 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs transition active:scale-95 cursor-pointer"
              >
                Take over (Manual)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Story Ending Card Modal (Happy / Sad "Just Friends" / Surprise / Classic) */}
      {endingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#1F2126] border border-zinc-700 p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center bg-zinc-900 border border-zinc-700">
              {endingCard.type === 'success' || endingCard.type === 'happy' ? (
                <Trophy className="w-8 h-8 text-amber-400" />
              ) : endingCard.type === 'surprise' ? (
                <Sparkles className="w-8 h-8 text-amber-400" />
              ) : (
                <Heart className="w-8 h-8 text-[#E5173F]" />
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-white font-brand-serif">
                {endingCard.type === 'happy'
                  ? 'Happy Ending! 💖'
                  : endingCard.type === 'sad_friends'
                    ? 'Just Friends Ending 🤝'
                    : endingCard.type === 'surprise'
                      ? 'Surprise Ending! ✨'
                      : endingCard.type === 'success'
                        ? 'Story Goal Achieved!'
                        : 'Story Climax Reached'}
              </h3>
              <p className="text-xs text-zinc-300">
                {endingCard.type === 'happy'
                  ? `Dono ke beech Spark aur Bharosa top par pahunch gaya! ${activeDisplayName} ne dil ki baat keh di.`
                  : endingCard.type === 'sad_friends'
                    ? `${activeDisplayName} ke saath ye kahani ek sweet "just friends" mod par ruk gayi.`
                    : endingCard.type === 'surprise'
                      ? `Kahani mein ek unexpected twist aaya jo ${activeDisplayName} aur aapko bilkul naye raste par le gaya!`
                      : `${endingCard.triggerMeter} reached ${endingCard.value}/100 with ${activeDisplayName}!`}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-left text-xs space-y-2">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                Story Goal Summary
              </span>
              <p className="text-zinc-200 leading-snug">{storyGoal}</p>
              <div className="pt-2 border-t border-zinc-800 flex justify-between text-[11px] text-zinc-400">
                <span>Final Meters:</span>
                <span className="text-white font-mono">
                  {currentMeters.map((m) => `${m.name}: ${m.value}`).join(' · ')}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {/* Play again Button */}
              <button
                onClick={handleRestartChat}
                className="w-full py-3 rounded-full bg-[#E5173F] hover:bg-[#c91235] text-white font-bold text-xs active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play again</span>
              </button>

              <button
                onClick={() => setEndingCard(null)}
                className="w-full py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs transition cursor-pointer"
              >
                {uiCopy.keepTalking}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Context Menu Modal */}
      {selectedMessage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-in fade-in"
          onClick={() => setSelectedMessage(null)}
        >
          <div
            className="w-64 rounded-2xl bg-[#1F2126] border border-zinc-700 p-2 text-white space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-2 border-b border-zinc-800 text-[11px] text-zinc-400 font-semibold truncate">
              {selectedMessage.dialogue || selectedMessage.text}
            </div>

            <button
              onClick={() => {
                navigator.clipboard.writeText(
                  selectedMessage.dialogue || selectedMessage.text
                );
                showToast('Copied to clipboard');
                setSelectedMessage(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#E5173F]" />
              <span>Copy Text</span>
            </button>

            <button
              onClick={() => {
                toggleFavoriteMessage(selectedMessage.id);
                setFavoriteMsgIds(getFavoriteMessages());
                showToast('Updated favorites');
                setSelectedMessage(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {favoriteMsgIds.includes(selectedMessage.id)
                  ? 'Remove Favorite'
                  : 'Save to Favorites'}
              </span>
            </button>

            <button
              onClick={() => {
                const updated = messages.filter((m) => m.id !== selectedMessage.id);
                setMessages(updated);
                persistMessages(updated);
                showToast('Message deleted');
                setSelectedMessage(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-950/40 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Delete Message</span>
            </button>

            <button
              onClick={() => {
                setReportingMessage(selectedMessage);
                setSelectedMessage(null);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-400 hover:bg-zinc-800 transition cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5 text-zinc-400" />
              <span>Report</span>
            </button>
          </div>
        </div>
      )}

      {/* Character Profile Modal */}
      {showProfileModal && (
        <CharacterProfileModal
          character={character}
          onClose={() => setShowProfileModal(false)}
          onStartChat={() => setShowProfileModal(false)}
        />
      )}

      {/* Scene Switcher Modal */}
      {showSceneModal && (
        <SceneSwitcherModal
          currentSceneId={activeScene.id}
          currentCustomText={customSceneText}
          onSelectScene={(scene, customText) => {
            setActiveScene(scene);
            if (customText !== undefined) setCustomSceneText(customText);
            persistMessages(messages, currentMeters, mode, scene, customText || '');
            updateMissionProgress('scene', 1);
            showToast(`Scene: ${scene.name}`);
          }}
          onClose={() => setShowSceneModal(false)}
        />
      )}

      {/* Voice Call Modal */}
      {showVoiceCall && (
        <VoiceCallModal
          character={character}
          profile={profile}
          sceneName={localizedScene.name}
          storyLanguage={chatLanguage}
          onHangUp={(callMessages) => {
            setShowVoiceCall(false);
            if (callMessages && callMessages.length > 0) {
              const merged = [...messages, ...callMessages.slice(1)];
              setMessages(merged);
              persistMessages(merged);
            }
          }}
          onOpenCrisisModal={() => setShowCrisisModal(true)}
        />
      )}

      {/* Crisis / Safety Helpline Modal */}
      {showCrisisModal && (
        <CrisisHelpModal onClose={() => setShowCrisisModal(false)} />
      )}

      {/* Report Modal */}
      {reportingMessage && (
        <ReportModal
          targetType="message"
          targetId={reportingMessage.id}
          targetName={`Message from ${activeDisplayName}`}
          onClose={() => setReportingMessage(null)}
        />
      )}
    </div>
  );
};
