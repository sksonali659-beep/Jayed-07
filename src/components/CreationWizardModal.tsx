import React, { useState } from 'react';
import { Character, GenreType, AppLanguage, CharacterScene } from '../types';
import {
  X,
  Sparkles,
  Wand2,
  Image as ImageIcon,
  Upload,
  Type,
  Plus,
  Trash2,
  RefreshCw,
  Eye,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Share2,
  Heart,
  MessageCircle,
  AlertCircle,
} from 'lucide-react';
import { TestChatPhoneModal } from './TestChatPhoneModal';
import { playCoinSound, playSuccessSound, playNotificationSound } from '../soundEngine';
import { getFirstWord, stripBracketedRole, resolveCharacterNames } from '../utils/characterNames';
import { secureApiFetch } from '../aiClient';
import {
  sanitizeName,
  sanitizeTagline,
  sanitizeBio,
  stripControlChars,
  validateStudioFields,
  resizeAndRedrawImageOnCanvas,
  isSafeImageSource,
} from '../utils/security';

interface CreationWizardModalProps {
  initialCharacter?: Character | null;
  userLanguage: AppLanguage;
  onSave: (character: Character, isPublish: boolean) => void;
  onClose: () => void;
}

const GENRES: GenreType[] = [
  'Friendship',
  'Comedy',
  'Mystery',
  'Motivation',
  'Mythology',
  'Study Buddy',
  'Adventure',
  'Sci-Fi',
  'Romance',
  'Wisdom',
];

const LANGUAGES: AppLanguage[] = ['Bengali', 'Banglish', 'Hinglish', 'Hindi', 'English'];
const PRESET_EMOJIS = ['🧙‍♂️', '🕵️‍♂️', '🥷', '🤖', '🦊', '🦁', '🦉', '👑', '🚀', '🎸', '☕', '🪔', '🎭', '📚', '🎨', '✨'];
const ACCENT_COLORS = ['#8B5CF6', '#06B6D4', '#EC4899', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#6366F1'];

export const CreationWizardModal: React.FC<CreationWizardModalProps> = ({
  initialCharacter,
  userLanguage,
  onSave,
  onClose,
}) => {
  // Wizard Step: 1 Basics, 2 Personality, 3 Look, 4 Scenes, 5 Visibility
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Magic Fill State
  const [magicPrompt, setMagicPrompt] = useState('');
  const [isMagicFilling, setIsMagicFilling] = useState(false);
  const [magicSuccessMsg, setMagicSuccessMsg] = useState('');

  const initialResolved = initialCharacter ? resolveCharacterNames(initialCharacter) : null;

  // Step 1 Basics
  const [name, setName] = useState(initialResolved?.fullName || '');
  const [displayName, setDisplayName] = useState(initialResolved?.displayName || '');
  const [hasEditedDisplayName, setHasEditedDisplayName] = useState(
    Boolean(initialCharacter?.displayName)
  );
  const [tagline, setTagline] = useState(initialCharacter?.tagline || '');
  const [language, setLanguage] = useState<AppLanguage>(initialCharacter?.language === 'Any' ? userLanguage : (initialCharacter?.language as AppLanguage) || userLanguage);
  const [genre, setGenre] = useState<GenreType>(initialCharacter?.genre || 'Friendship');
  const [tagsInput, setTagsInput] = useState(initialCharacter?.tags ? initialCharacter.tags.join(', ') : 'Bengal, Friend');

  // Step 2 Personality
  const [role, setRole] = useState(initialResolved?.roleLabel || initialCharacter?.role || 'Adda Companion & Loyal Friend');
  const [personality, setPersonality] = useState(initialCharacter?.personality || '');
  const [backstory, setBackstory] = useState(initialCharacter?.backstory || '');
  const [speakingStyle, setSpeakingStyle] = useState(initialCharacter?.speakingStyle || 'Colloquial and caring');
  const [greeting, setGreeting] = useState(initialCharacter?.greeting || '');

  // Step 3 Look
  const [avatarType, setAvatarType] = useState<'ai' | 'upload' | 'initials' | 'emoji'>(initialCharacter?.avatarType || 'ai');
  const [avatarEmoji, setAvatarEmoji] = useState(initialCharacter?.avatarEmoji || '✨');
  const [accentColor, setAccentColor] = useState(initialCharacter?.accentColor || '#8B5CF6');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(initialCharacter?.avatarUrl);
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  // Step 4 Scenes
  const [scenes, setScenes] = useState<CharacterScene[]>(() => {
    if (initialCharacter?.scenes && initialCharacter.scenes.length > 0) {
      return initialCharacter.scenes;
    }
    return [
      {
        id: `sc_${Date.now()}_1`,
        name: 'College Street Cafe',
        description: 'Warm clay-cup cha with aroma of old books and rain on the balcony.',
        emoji: '☕',
      },
    ];
  });

  // Step 5 Visibility & Rules
  const [visibility, setVisibility] = useState<'public' | 'private'>(initialCharacter?.visibility || 'public');
  const [rulesAccepted, setRulesAccepted] = useState(false);

  // Modals & Final Screens
  const [showTestChat, setShowTestChat] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [savedCharacter, setSavedCharacter] = useState<Character | null>(null);
  const [error, setError] = useState('');

  // ----------------------------------------------------
  // MAGIC FILL (One-line AI Prompt into full JSON)
  // ----------------------------------------------------
  const handleMagicFill = async () => {
    if (!magicPrompt.trim() || isMagicFilling) return;
    setIsMagicFilling(true);
    setError('');
    playNotificationSound();

    try {
      const res = await secureApiFetch('/api/studio/magic-fill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: magicPrompt.trim(),
          language: language || userLanguage,
        }),
      });

      const data = await res.json();
      if (data) {
        if (data.name) {
          const { cleanName, extractedRole } = stripBracketedRole(data.name);
          setName(cleanName);
          const nextShort =
            (data.displayName ? stripBracketedRole(data.displayName).cleanName : '') ||
            getFirstWord(cleanName);
          setDisplayName(nextShort);
          setHasEditedDisplayName(false);
          if (!data.role && !data.roleLabel && extractedRole) {
            setRole(extractedRole);
          }
        }
        if (data.tagline) setTagline(data.tagline);
        if (data.personality) setPersonality(data.personality);
        if (data.backstory) setBackstory(data.backstory);
        if (data.roleLabel || data.role) setRole(data.roleLabel || data.role);
        if (data.speakingStyle) setSpeakingStyle(data.speakingStyle);
        if (data.greeting) setGreeting(data.greeting);
        if (data.genre && GENRES.includes(data.genre)) setGenre(data.genre);
        if (Array.isArray(data.tags)) setTagsInput(data.tags.join(', '));
        if (data.accentColor) setAccentColor(data.accentColor);
        if (data.avatarEmoji) setAvatarEmoji(data.avatarEmoji);
        if (Array.isArray(data.scenes) && data.scenes.length > 0) {
          setScenes(data.scenes);
        }
        setMagicSuccessMsg('✨ Magic fill completed! Review details in each step.');
        playSuccessSound();
        setTimeout(() => setMagicSuccessMsg(''), 4000);
      }
    } catch {
      setError('Could not run Magic Fill. You can still fill fields manually.');
    } finally {
      setIsMagicFilling(false);
    }
  };

  // ----------------------------------------------------
  // AVATAR GENERATION & UPLOAD
  // ----------------------------------------------------
  const handleGenerateAvatar = async () => {
    setIsGeneratingAvatar(true);
    playNotificationSound();
    try {
      const res = await secureApiFetch('/api/studio/generate-avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: sanitizeName(name) || 'Character',
          genre,
          color: accentColor,
          emoji: avatarEmoji,
        }),
      });
      const data = await res.json();
      if (data.avatarUrl && isSafeImageSource(data.avatarUrl)) {
        setAvatarUrl(data.avatarUrl);
        setAvatarType('ai');
        playCoinSound();
      }
    } catch {
      // Silent fallback
    } finally {
      setIsGeneratingAvatar(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const safeDataUrl = await resizeAndRedrawImageOnCanvas(file);
      setAvatarUrl(safeDataUrl);
      setAvatarType('upload');
      playSuccessSound();
    } catch (err: any) {
      setError(err?.message || 'Only JPEG, PNG or WebP images up to 2 MB are allowed.');
    } finally {
      e.target.value = '';
    }
  };

  // ----------------------------------------------------
  // SCENE HELPERS
  // ----------------------------------------------------
  const handleAddScene = () => {
    if (scenes.length >= 5) return;
    const newScene: CharacterScene = {
      id: `scene_${Date.now()}`,
      name: `Scene ${scenes.length + 1}`,
      description: 'Describe the atmosphere, sounds, and setting here...',
      emoji: '📍',
    };
    setScenes([...scenes, newScene]);
  };

  const handleUpdateScene = (index: number, field: keyof CharacterScene, val: string) => {
    const updated = [...scenes];
    updated[index] = { ...updated[index], [field]: val };
    setScenes(updated);
  };

  const handleRemoveScene = (index: number) => {
    if (scenes.length <= 1) return;
    setScenes(scenes.filter((_, i) => i !== index));
  };

  // ----------------------------------------------------
  // VALIDATION & SUBMISSION
  // ----------------------------------------------------
  const validateStep = (step: number): boolean => {
    setError('');
    if (step === 1) {
      const cleanName = stripControlChars(name).trim();
      const cleanTagline = stripControlChars(tagline).trim();
      if (!cleanName) {
        setError('Please enter a character name');
        return false;
      }
      if (cleanName.length > 40) {
        setError('Character name must be 40 characters or less.');
        return false;
      }
      if (!cleanTagline) {
        setError('Please enter a catchy tagline');
        return false;
      }
      if (cleanTagline.length > 120) {
        setError('Tagline must be 120 characters or less.');
        return false;
      }
    } else if (step === 2) {
      const cleanPersonality = stripControlChars(personality).trim();
      const cleanGreeting = stripControlChars(greeting).trim();
      const cleanBackstory = stripControlChars(backstory).trim();
      if (!cleanPersonality) {
        setError('Please write personality traits');
        return false;
      }
      if (cleanPersonality.length > 600) {
        setError('Personality traits must be 600 characters or less.');
        return false;
      }
      if (cleanBackstory.length > 600) {
        setError('Backstory must be 600 characters or less.');
        return false;
      }
      if (!cleanGreeting) {
        setError('Please write an opening greeting message');
        return false;
      }
      if (cleanGreeting.length > 600) {
        setError('Greeting message must be 600 characters or less.');
        return false;
      }
    } else if (step === 4) {
      if (scenes.length === 0 || !scenes[0].name.trim()) {
        setError('Please provide at least 1 roleplay scene');
        return false;
      }
      const check = validateStudioFields({
        name: name || 'Character',
        displayName,
        tagline: tagline || 'Tagline',
        personality: personality || 'Personality',
        backstory,
        greeting: greeting || 'Hello',
        role,
        speakingStyle,
        scenes,
      });
      if (!check.valid && check.error) {
        setError(check.error);
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    playNotificationSound();
    setCurrentStep((prev) => Math.min(5, prev + 1));
  };

  const handlePrev = () => {
    setError('');
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const constructCharacterObject = (isPublish: boolean): Character => {
    const parsedTags = tagsInput
      .split(',')
      .map((t) => stripControlChars(t).trim().slice(0, 30))
      .filter((t) => t.length > 0)
      .slice(0, 10);

    const { cleanName, extractedRole } = stripBracketedRole(name);
    const cleanFullName = sanitizeName(cleanName || 'Friend') || 'Friend';
    const cleanDisplayName =
      sanitizeName(stripBracketedRole(displayName).cleanName || getFirstWord(cleanFullName) || 'Friend') || 'Friend';
    const cleanRole = stripControlChars(role.trim() || extractedRole || 'Companion').trim().slice(0, 60) || 'Companion';
    const safeAvatarUrl =
      avatarType === 'initials'
        ? undefined
        : avatarUrl && isSafeImageSource(avatarUrl)
          ? avatarUrl
          : undefined;

    const safeScenes = (scenes || []).slice(0, 5).map((sc, idx) => ({
      id: sc.id || `sc_${Date.now()}_${idx}`,
      name: stripControlChars(sc.name || `Scene ${idx + 1}`).trim().slice(0, 60) || `Scene ${idx + 1}`,
      description: sanitizeBio(sc.description || ''),
      emoji: stripControlChars(sc.emoji || '📍').slice(0, 4) || '📍',
    }));

    return {
      id: initialCharacter?.id || `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: cleanFullName,
      displayName: cleanDisplayName,
      fullName: cleanFullName,
      roleLabel: cleanRole,
      tagline: sanitizeTagline(tagline),
      personality: sanitizeBio(personality),
      backstory: sanitizeBio(backstory) || 'A passionate friend from West Bengal.',
      role: cleanRole,
      speakingStyle: sanitizeTagline(speakingStyle) || 'Conversational',
      greeting: sanitizeBio(greeting),
      genre,
      language,
      avatarEmoji: stripControlChars(avatarEmoji || '✨').slice(0, 8) || '✨',
      accentColor,
      avatarType,
      avatarUrl: safeAvatarUrl,
      scenes: safeScenes,
      visibility,
      isCustom: true,
      isNatok: initialCharacter?.isNatok,
      isDraft: !isPublish,
      updatedAt: Date.now(),
      tags: parsedTags.length > 0 ? parsedTags : ['Custom', 'Community'],
      creator: 'You (Creator)',
    };
  };

  const handleSaveDraft = () => {
    if (!name.trim()) {
      setError('Please provide at least a character name to save a draft');
      return;
    }
    const draftChar = constructCharacterObject(false);
    onSave(draftChar, false);
    playSuccessSound();
    onClose();
  };

  const handlePublish = () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(4)) return;
    if (!rulesAccepted) {
      setError('Please accept the Community Safety Guidelines before publishing');
      return;
    }
    const finalChar = constructCharacterObject(true);
    setSavedCharacter(finalChar);
    onSave(finalChar, true);
    playCoinSound();
    playSuccessSound();
    setShowSuccessScreen(true);
  };

  const handleShareCard = async () => {
    if (!savedCharacter) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 700;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark background with gradient
      const grad = ctx.createLinearGradient(0, 0, 0, 700);
      grad.addColorStop(0, '#0F0F17');
      grad.addColorStop(1, '#1A1A2E');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 700);

      // Card border
      ctx.strokeStyle = savedCharacter.accentColor || '#8B5CF6';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, 560, 660);

      // App Title
      ctx.fillStyle = '#14b8a6';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('KAHANI AI STUDIO', 300, 70);

      // Character Avatar Box
      ctx.fillStyle = savedCharacter.accentColor || '#8B5CF6';
      ctx.beginPath();
      ctx.arc(300, 170, 60, 0, Math.PI * 2);
      ctx.fill();

      // Emoji
      ctx.fillStyle = '#ffffff';
      ctx.font = '54px system-ui';
      ctx.fillText(savedCharacter.avatarEmoji || '✨', 300, 188);

      // Character Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px system-ui';
      ctx.fillText(savedCharacter.name, 300, 275);

      // Tagline
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'italic 18px system-ui';
      ctx.fillText(`"${savedCharacter.tagline.slice(0, 48)}"`, 300, 315);

      // Role & Genre Pill
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(100, 345, 400, 40);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 16px system-ui';
      ctx.fillText(`${savedCharacter.role} • ${savedCharacter.genre} • ${savedCharacter.language}`, 300, 370);

      // Personality box
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '15px system-ui';
      ctx.fillText(savedCharacter.personality.slice(0, 65), 300, 430);
      if (savedCharacter.personality.length > 65) {
        ctx.fillText(savedCharacter.personality.slice(65, 130), 300, 455);
      }

      // Scenes Count
      ctx.fillStyle = '#a855f7';
      ctx.font = 'bold 16px system-ui';
      ctx.fillText(`🎭 ${savedCharacter.scenes?.length || 1} Interactive Scenes Included`, 300, 515);

      // Required footer attribution
      ctx.fillStyle = '#64748b';
      ctx.font = '13px system-ui';
      ctx.fillText('Made with love in West Bengal, India', 300, 600);
      ctx.fillStyle = '#14b8a6';
      ctx.font = 'bold 15px system-ui';
      ctx.fillText('Developed by Jayed', 300, 625);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && navigator.share) {
        const file = new File([blob], `${savedCharacter.name}-KahaniAI.png`, { type: 'image/png' });
        await navigator.share({
          title: `Meet ${savedCharacter.name} on Kahani AI`,
          text: `I just created "${savedCharacter.name}" in Kahani AI Studio! Try chatting with them for free! Developed by Jayed.`,
          files: [file],
        });
      } else {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = `${savedCharacter.name}-share-card.png`;
        a.click();
      }
    } catch {
      // Silent share card fallback
    }
  };

  // Preview character object for test chat
  const currentCharacterSnapshot = constructCharacterObject(false);

  // ----------------------------------------------------
  // SUCCESS SCREEN
  // ----------------------------------------------------
  if (showSuccessScreen && savedCharacter) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
        <div className="w-full max-w-md bg-[#12121E] border border-zinc-800 rounded-3xl p-6 text-center shadow-2xl relative overflow-hidden">
          {/* Confetti & sparkle glow */}
          <div className="absolute -top-16 -left-16 w-36 h-36 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-36 h-36 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center text-4xl shadow-xl border border-white/20 mb-4 animate-bounce"
            style={{ backgroundColor: savedCharacter.accentColor || '#8B5CF6' }}>
            {savedCharacter.avatarUrl ? (
              <img src={savedCharacter.avatarUrl} alt={savedCharacter.name} className="w-full h-full object-cover rounded-3xl" />
            ) : (
              savedCharacter.avatarEmoji || '🎉'
            )}
          </div>

          <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold mb-2">
            ✨ Character Published Successfully!
          </span>

          <h3 className="text-2xl font-black text-white">{savedCharacter.name}</h3>
          <p className="text-sm text-zinc-400 mt-1 max-w-xs mx-auto italic">
            "{savedCharacter.tagline}"
          </p>

          <p className="text-xs text-zinc-500 mt-3">
            {savedCharacter.visibility === 'public'
              ? 'Now discoverable on Home and Explore tab for all companions!'
              : 'Saved as Private in My Creations.'}
          </p>

          <div className="flex flex-col gap-2.5 mt-6">
            <button
              onClick={() => setShowTestChat(true)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 text-zinc-950 font-bold flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20 active:scale-95 transition"
            >
              <MessageCircle className="w-4 h-4" /> Test Chat Now
            </button>

            <button
              onClick={handleShareCard}
              className="w-full py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-white font-medium flex items-center justify-center gap-2 border border-zinc-700 active:scale-95 transition text-sm"
            >
              <Share2 className="w-4 h-4 text-teal-400" /> Share Character Card (WhatsApp / Image)
            </button>

            <button
              onClick={onClose}
              className="w-full py-2.5 text-zinc-400 hover:text-white text-xs transition"
            >
              Back to Studio Home
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80 text-[11px] text-zinc-500">
            Developed by Jayed • Made with love in West Bengal
          </div>
        </div>

        {showTestChat && (
          <TestChatPhoneModal
            character={savedCharacter}
            onClose={() => setShowTestChat(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-xl max-h-[92vh] bg-[#12121E] border border-zinc-800 rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-center justify-between bg-[#161626]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-teal-500 flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                {initialCharacter ? 'Edit Character' : 'Create New Character'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                Step {currentStep} of 5: {
                  currentStep === 1 ? 'Basics' :
                  currentStep === 2 ? 'Personality' :
                  currentStep === 3 ? 'Look & Avatar' :
                  currentStep === 4 ? 'Roleplay Scenes' : 'Visibility & Rules'
                }
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTestChat(true)}
              className="px-2.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-xs font-semibold flex items-center gap-1.5 transition border border-purple-500/30"
              title="Test chat in phone frame"
            >
              <Eye className="w-3.5 h-3.5" /> Test
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Step Progress Stepper Bar */}
        <div className="w-full bg-zinc-900 h-1.5 flex">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`flex-1 transition-all duration-300 ${
                s <= currentStep
                  ? 'bg-gradient-to-r from-teal-400 to-purple-500'
                  : 'bg-zinc-800'
              }`}
            />
          ))}
        </div>

        {/* Magic Fill Banner */}
        <div className="bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-teal-900/40 border-b border-purple-500/20 p-3">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-purple-400 shrink-0" />
            <input
              type="text"
              value={magicPrompt}
              onChange={(e) => setMagicPrompt(e.target.value)}
              placeholder="Magic Fill: e.g. 'A friendly tea stall philosopher from North Kolkata' in any language"
              className="flex-1 bg-zinc-900/90 border border-purple-500/30 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-400 focus:outline-none focus:border-purple-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleMagicFill();
                }
              }}
            />
            <button
              type="button"
              onClick={handleMagicFill}
              disabled={!magicPrompt.trim() || isMagicFilling}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-teal-500 text-white text-xs font-bold flex items-center gap-1 shrink-0 disabled:opacity-40 transition active:scale-95 shadow-sm"
            >
              {isMagicFilling ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Filling...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Magic Fill
                </>
              )}
            </button>
          </div>
          {magicSuccessMsg && (
            <p className="text-[11px] text-teal-300 mt-1 font-medium animate-fadeIn">
              {magicSuccessMsg}
            </p>
          )}
        </div>

        {/* Form Body Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-zinc-300">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: BASICS */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <label className="block font-bold text-white mb-1.5">
                  Character Name <span className="text-teal-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={name}
                  onChange={(e) => {
                    const nextVal = e.target.value.slice(0, 40);
                    setName(nextVal);
                    if (!hasEditedDisplayName) {
                      setDisplayName(getFirstWord(nextVal).slice(0, 40));
                    }
                  }}
                  placeholder="e.g. Debu Sen, Rimi, Professor Shonku"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">
                  Short name for chat <span className="text-teal-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => {
                    const nextVal = e.target.value.slice(0, 40);
                    setDisplayName(nextVal);
                    setHasEditedDisplayName(nextVal.trim().length > 0);
                  }}
                  placeholder="e.g. Debu, Rimi, Priya"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                />
                <p className="text-[11px] text-zinc-400 mt-1">
                  Auto-filled from first word; editable. Appears in dialogue as{' '}
                  <span className="font-semibold text-amber-300">
                    {stripBracketedRole(displayName).cleanName || getFirstWord(name) || 'Friend'}:
                  </span>
                </p>
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">
                  Catchy Tagline <span className="text-teal-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value.slice(0, 120))}
                  placeholder="e.g. 'Coffee House-er sei bikal gulo ekhono baki ache!'"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-white mb-1.5">Primary Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-white mb-1.5">Genre</label>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value as GenreType)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                  >
                    {GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">
                  Tags (Comma separated)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value.slice(0, 200))}
                  placeholder="e.g. Kolkata, Adda, Tea Stall, Mystery, Nostalgia"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                />
              </div>
            </div>
          )}

          {/* STEP 2: PERSONALITY */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-white mb-1.5">Role / Archetype</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={role}
                    onChange={(e) => setRole(e.target.value.slice(0, 60))}
                    placeholder="e.g. Detective, Campus Senior, Tech Geek"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block font-bold text-white mb-1.5">Speaking Style</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={speakingStyle}
                    onChange={(e) => setSpeakingStyle(e.target.value.slice(0, 120))}
                    placeholder="e.g. Witty, poetic, sweet Bengali tone"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">
                  Personality Traits <span className="text-teal-400">*</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value.slice(0, 600))}
                  placeholder="e.g. Warm, observant, witty, always carries a diary and loves discussing vintage books."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400 resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">Origin & Backstory</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={backstory}
                  onChange={(e) => setBackstory(e.target.value.slice(0, 600))}
                  placeholder="e.g. Grew up wandering through College Street and Howrah Station, seeking untold stories."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400 resize-none"
                />
              </div>

              <div>
                <label className="block font-bold text-white mb-1.5">
                  Opening Greeting Message <span className="text-teal-400">*</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value.slice(0, 600))}
                  placeholder="First thing they say to the user (e.g. 'Arre bondhu! Kemon acho? Ek cup cha niye boso!')"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400 resize-none"
                />
              </div>
            </div>
          )}

          {/* STEP 3: LOOK & AVATAR */}
          {currentStep === 3 && (
            <div className="space-y-4 animate-fadeIn">
              <label className="block font-bold text-white">Choose Avatar Method</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAvatarType('ai');
                    if (!avatarUrl) handleGenerateAvatar();
                  }}
                  className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition ${
                    avatarType === 'ai'
                      ? 'bg-purple-900/40 border-purple-500 text-purple-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <span className="font-bold text-[11px]">Generate AI</span>
                </button>

                <label
                  className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 cursor-pointer transition ${
                    avatarType === 'upload'
                      ? 'bg-teal-900/40 border-teal-500 text-teal-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Upload className="w-5 h-5 text-teal-400" />
                  <span className="font-bold text-[11px] text-center">Use my own photo</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setAvatarType('initials')}
                  className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition ${
                    avatarType === 'initials'
                      ? 'bg-blue-900/40 border-blue-500 text-blue-200'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Type className="w-5 h-5 text-blue-400" />
                  <span className="font-bold text-[11px]">Use Initials</span>
                </button>
              </div>

              {/* Avatar Preview Box */}
              <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-bold text-white shadow-lg overflow-hidden border border-white/20"
                    style={{ backgroundColor: accentColor }}
                  >
                    {avatarType === 'upload' && avatarUrl ? (
                      <img src={avatarUrl} alt="Uploaded" className="w-full h-full object-cover" />
                    ) : avatarType === 'ai' && avatarUrl ? (
                      <img src={avatarUrl} alt="AI Generated" className="w-full h-full object-cover" />
                    ) : avatarType === 'initials' ? (
                      <span>{name.slice(0, 2).toUpperCase() || 'AI'}</span>
                    ) : (
                      avatarEmoji
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{name || 'Your Character'}</h4>
                    <p className="text-[11px] text-zinc-400">
                      Mode:{' '}
                      <span className="capitalize text-teal-300 font-semibold">{avatarType}</span>
                    </p>
                  </div>
                </div>

                {avatarType === 'ai' && !avatarUrl && (
                  <button
                    type="button"
                    onClick={handleGenerateAvatar}
                    disabled={isGeneratingAvatar}
                    className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-xs font-semibold flex items-center gap-1.5 transition border border-purple-500/30"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isGeneratingAvatar ? 'Chai ban rahi hai, tasveer tayyar ho rahi hai...' : 'Tasveer banao'}</span>
                  </button>
                )}
              </div>

              {/* Emoji Selection */}
              <div>
                <label className="block font-bold text-white mb-1.5">Pick Icon / Emoji</label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_EMOJIS.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setAvatarEmoji(em)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg border transition ${
                        avatarEmoji === em
                          ? 'border-teal-400 bg-teal-500/20 scale-110'
                          : 'border-zinc-800 bg-zinc-900 hover:border-zinc-700'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Color Selection */}
              <div>
                <label className="block font-bold text-white mb-1.5">Accent Color Theme</label>
                <div className="flex items-center gap-2">
                  {ACCENT_COLORS.map((color) => (
                    <button
                      type="button"
                      key={color}
                      onClick={() => setAccentColor(color)}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        accentColor === color ? 'ring-2 ring-white scale-110' : 'opacity-80'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SCENES (1 to 5 scenes) */}
          {currentStep === 4 && (
            <div className="space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-white">Interactive Roleplay Scenes</h3>
                  <p className="text-[11px] text-zinc-400">Add 1 to 5 roleplay scenes for your character</p>
                </div>
                {scenes.length < 5 && (
                  <button
                    type="button"
                    onClick={handleAddScene}
                    className="px-2.5 py-1 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-bold text-xs flex items-center gap-1 border border-teal-500/30"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Scene ({scenes.length}/5)
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {scenes.map((scene, idx) => (
                  <div
                    key={scene.id || idx}
                    className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-2 relative"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={scene.emoji || '📍'}
                          onChange={(e) => handleUpdateScene(idx, 'emoji', e.target.value.slice(0, 2))}
                          className="w-8 h-8 text-center bg-zinc-800 rounded-lg text-sm border border-zinc-700"
                        />
                        <span className="font-bold text-white text-xs">Scene #{idx + 1}</span>
                      </div>
                      {scenes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveScene(idx)}
                          className="text-zinc-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      maxLength={60}
                      value={scene.name}
                      onChange={(e) => handleUpdateScene(idx, 'name', e.target.value.slice(0, 60))}
                      placeholder="Scene Title (e.g. College Street Cafe)"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400"
                    />

                    <textarea
                      rows={2}
                      maxLength={600}
                      value={scene.description}
                      onChange={(e) => handleUpdateScene(idx, 'description', e.target.value.slice(0, 600))}
                      placeholder="Atmospheric setting description..."
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-400 resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: VISIBILITY & SAFETY RULES */}
          {currentStep === 5 && (
            <div className="space-y-4 animate-fadeIn">
              <div>
                <label className="block font-bold text-white mb-2">Publish Visibility</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      visibility === 'public'
                        ? 'bg-teal-950/40 border-teal-500 ring-1 ring-teal-500'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">Public</span>
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          visibility === 'public' ? 'text-teal-400' : 'text-zinc-600'
                        }`}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Visible on Home and Explore grid for the community.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVisibility('private')}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      visibility === 'private'
                        ? 'bg-purple-950/40 border-purple-500 ring-1 ring-purple-500'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">Private</span>
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          visibility === 'private' ? 'text-purple-400' : 'text-zinc-600'
                        }`}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Only visible to you under My Creations.
                    </p>
                  </button>
                </div>
              </div>

              {/* Community Rules Reminder Box */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
                  <h4 className="font-bold text-xs text-white">Community Safety Rules</h4>
                </div>
                <ul className="text-[11px] space-y-1 list-disc list-inside text-amber-200/90 leading-relaxed">
                  <li>No abuse, hate speech, threats, or harassment.</li>
                  <li>No phone numbers, addresses, or personal contact details.</li>
                  <li>No impersonation of living private individuals or unauthorized likenesses.</li>
                  <li>Keep content family-friendly and respectful of Bengal & Indian heritage.</li>
                </ul>

                <label className="flex items-center gap-2.5 pt-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rulesAccepted}
                    onChange={(e) => setRulesAccepted(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-500 bg-zinc-900 border-zinc-700 focus:ring-0"
                  />
                  <span className="text-xs font-semibold text-white">
                    I agree to the Community Safety Guidelines
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-[#161626] border-t border-zinc-800 flex items-center justify-between gap-3">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="px-3.5 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs flex items-center gap-1.5 transition active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-3.5 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs transition active:scale-95"
            >
              Save as Draft
            </button>
          )}

          <div className="flex items-center gap-2">
            {currentStep < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-teal-500/20 transition active:scale-95"
              >
                Aage badho <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 via-teal-400 to-emerald-400 text-zinc-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-teal-500/30 transition active:scale-95"
              >
                <Sparkles className="w-4 h-4" /> Publish Character
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Test Chat Modal Preview */}
      {showTestChat && (
        <TestChatPhoneModal
          character={currentCharacterSnapshot}
          onClose={() => setShowTestChat(false)}
        />
      )}
    </div>
  );
};
