import React, { useState } from 'react';
import { Character } from '../types';
import {
  X,
  MessageCircle,
  UserPlus,
  UserCheck,
  Share2,
  Flag,
  Sparkles,
  Quote,
  Check,
  BookOpen,
  ShieldAlert,
  Camera,
} from 'lucide-react';
import { getFollowedCharacters, toggleFollowCharacter, blockCharacter, saveCachedPortrait } from '../storage';
import { imageQueue } from '../imageQueue';
import { savePosterToLocalStorage } from '../posterStorage';
import { ReportModal } from './ReportModal';
import { CharacterPortrait } from './CharacterPortrait';
import { resolveCharacterNames } from '../utils/characterNames';
import { getCleanShortTitle } from './DesignIcons';

interface CharacterProfileModalProps {
  character: Character;
  onClose: () => void;
  onStartChat: (character: Character) => void;
  onCharacterBlocked?: (characterId: string) => void;
}

export const CharacterProfileModal: React.FC<CharacterProfileModalProps> = ({
  character,
  onClose,
  onStartChat,
  onCharacterBlocked,
}) => {
  const resolvedNames = resolveCharacterNames(character);
  const cleanTitle = getCleanShortTitle(character);
  const [isFollowing, setIsFollowing] = useState(() => {
    return getFollowedCharacters().includes(character.id);
  });
  const [showReport, setShowReport] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [customPhotoUploaded, setCustomPhotoUploaded] = useState(false);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        saveCachedPortrait(character.id, dataUrl);
        await imageQueue.setCustomPortrait(character.id, dataUrl);
        await savePosterToLocalStorage(character.id, dataUrl);
        setCustomPhotoUploaded(true);
        setTimeout(() => setCustomPhotoUploaded(false), 2500);
      }
    };
    reader.readAsDataURL(file);
  };

  const baseFollowers = React.useMemo(() => {
    let hash = 0;
    for (let i = 0; i < character.id.length; i++) {
      hash = (hash << 5) - hash + character.id.charCodeAt(i);
      hash |= 0;
    }
    return 800 + Math.abs(hash % 4200);
  }, [character.id]);

  const followerCount = baseFollowers + (isFollowing ? 1 : 0);

  const handleToggleFollow = () => {
    const nextState = toggleFollowCharacter(character.id);
    setIsFollowing(nextState);
  };

  const handleShare = async () => {
    const shareData = {
      title: `${cleanTitle} on Kahani AI`,
      text: `Chat with ${cleanTitle} ("${character.tagline}") on Kahani AI!`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(
        `Meet ${cleanTitle} on Kahani AI — "${character.tagline}"\n${window.location.href}`
      );
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    } catch (e) {
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const creatorName = character.creator || (character.isCustom ? 'You' : 'Kahani Studio');

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[20px] kahani-card p-6 relative text-white max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top Close Button */}
        <button
          onClick={onClose}
          aria-label="Close profile"
          className="absolute top-4 right-4 z-20 p-2 rounded-[12px] bg-zinc-900/80 text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Ambient Top Glow */}
        <div
          className="absolute -top-20 -left-20 w-60 h-60 rounded-full opacity-15 blur-3xl pointer-events-none bg-[#E5173F]"
        />

        <div className="flex-1 overflow-y-auto no-scrollbar space-y-5 pr-1">
          {/* Header & Avatar */}
          <div className="flex flex-col items-center text-center pt-2">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handleCustomPhotoUpload}
              className="hidden"
            />
            <div className="relative">
              <CharacterPortrait
                character={character}
                size="xl"
                className="shadow-2xl"
              />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-[#1F2126]" />
            </div>

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="mt-2 px-3 py-1 rounded-[12px] bg-zinc-900 hover:bg-zinc-800 border border-white/10 type-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <Camera className="w-3 h-3 text-[#E5173F]" />
              <span>{customPhotoUploaded ? 'Photo saved!' : 'Use my own photo'}</span>
            </button>

            <h2 className="type-xl font-extrabold mt-3 text-white font-brand-serif">
              {cleanTitle}
            </h2>
            {resolvedNames.roleLabel && (
              <span className="type-xs font-semibold text-[#E5173F] mt-0.5">
                {resolvedNames.roleLabel}
              </span>
            )}
            <p className="type-xs text-zinc-400 italic mt-0.5 max-w-sm px-4">
              "{character.tagline}"
            </p>

            {/* Creator & Follower stats */}
            <div className="flex items-center gap-2 mt-3 type-xs">
              <span className="px-2.5 py-1 rounded-[12px] bg-zinc-900 border border-white/10 text-zinc-400">
                Created by <strong className="text-zinc-200">{creatorName}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/25 text-zinc-200 font-semibold">
                {followerCount.toLocaleString()} followers
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="grid grid-cols-5 gap-2 pt-1">
            {/* Start Chat CTA */}
            <button
              onClick={() => {
                onClose();
                onStartChat(character);
              }}
              className="col-span-2 py-3 px-3 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Start Chat</span>
            </button>

            {/* Follow Button */}
            <button
              onClick={handleToggleFollow}
              className={`col-span-1 py-3 px-2 rounded-[12px] border type-xs font-semibold flex items-center justify-center gap-1 transition active:scale-95 cursor-pointer ${
                isFollowing
                  ? 'bg-[#E5173F]/15 border-[#E5173F]/50 text-white'
                  : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/20'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-[#E5173F]" />
                  <span className="type-xs">Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="type-xs">Follow</span>
                </>
              )}
            </button>

            {/* Share Button */}
            <button
              onClick={handleShare}
              className="col-span-1 py-3 rounded-[12px] bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:border-white/20 flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Share Character"
            >
              {shareSuccess ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Report & Block Menu */}
            <div className="col-span-1 flex items-center gap-1">
              <button
                onClick={() => setShowReport(true)}
                className="w-1/2 h-full rounded-[12px] bg-zinc-900 border border-white/10 text-zinc-400 hover:text-[#E5173F] hover:border-[#E5173F]/40 flex items-center justify-center transition active:scale-95 cursor-pointer"
                title="Report Character"
              >
                <Flag className="w-3 h-3" />
              </button>

              <button
                onClick={() => {
                  blockCharacter(character.id);
                  if (onCharacterBlocked) onCharacterBlocked(character.id);
                  onClose();
                }}
                className="w-1/2 h-full rounded-[12px] bg-zinc-900 border border-white/10 text-zinc-400 hover:text-amber-400 hover:border-amber-500/40 flex items-center justify-center transition active:scale-95 cursor-pointer"
                title="Block Character"
              >
                <ShieldAlert className="w-3 h-3" />
              </button>
            </div>
          </div>

          {shareSuccess && (
            <div className="text-center type-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 py-1.5 rounded-[12px]">
              Link copied to clipboard!
            </div>
          )}

          {/* Personality & Bio Details */}
          <div className="space-y-3 bg-zinc-900/70 p-4 rounded-[12px] border border-white/10">
            <div>
              <h4 className="type-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#E5173F]" />
                <span>Personality</span>
              </h4>
              <p className="type-xs text-zinc-200 leading-relaxed">{character.personality}</p>
            </div>

            <div className="pt-2 border-t border-white/10">
              <h4 className="type-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-zinc-300" />
                <span>Backstory & Origin</span>
              </h4>
              <p className="type-xs text-zinc-300 leading-relaxed">{character.backstory}</p>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between type-xs">
              <span className="text-zinc-400">Genre</span>
              <span className="px-2 py-0.5 rounded-[12px] font-semibold bg-[#E5173F]/15 text-[#E5173F] border border-[#E5173F]/30">
                {character.genre}
              </span>
            </div>

            <div className="flex items-center justify-between type-xs">
              <span className="text-zinc-400">Default Dialect</span>
              <span className="px-2 py-0.5 rounded-[12px] bg-zinc-800 text-zinc-300 font-medium">
                {character.language}
              </span>
            </div>
          </div>

          {/* Tags */}
          {character.tags && character.tags.length > 0 && (
            <div>
              <h4 className="type-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Tags</h4>
              <div className="flex flex-wrap gap-1.5">
                {character.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-[12px] type-xs bg-zinc-900 border border-white/10 text-zinc-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* First Greeting Preview */}
          <div className="p-4 rounded-[12px] bg-zinc-900/50 border border-white/10 relative">
            <Quote className="w-4 h-4 text-zinc-600 mb-1" />
            <p className="type-xs italic text-zinc-300 leading-relaxed pl-2">
              "{character.greeting}"
            </p>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReport && (
        <ReportModal
          targetType="character"
          targetId={character.id}
          targetName={character.name}
          onClose={() => setShowReport(false)}
        />
      )}
    </div>
  );
};
