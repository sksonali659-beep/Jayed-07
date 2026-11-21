import React, { useState, useEffect } from 'react';
import { Character, AppLanguage } from '../types';
import {
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Edit3,
  MessageCircle,
  Eye,
  Globe,
  Lock,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
} from 'lucide-react';
import { CreationWizardModal } from './CreationWizardModal';
import { TestChatPhoneModal } from './TestChatPhoneModal';
import { getStoredDrafts, saveStoredDraft, deleteStoredDraft, duplicateCharacter } from '../storage';
import { playCoinSound, playSuccessSound, playNotificationSound } from '../soundEngine';
import { getCleanShortTitle } from './DesignIcons';

interface StudioViewProps {
  customCharacters: Character[];
  onSaveCharacter: (character: Character) => void;
  onDeleteCharacter: (characterId: string) => void;
  onChatWithCharacter: (character: Character) => void;
  userLanguage: AppLanguage;
  onBack?: () => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  customCharacters,
  onSaveCharacter,
  onDeleteCharacter,
  onChatWithCharacter,
  userLanguage,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'published' | 'drafts'>('published');
  const [drafts, setDrafts] = useState<Character[]>(() => getStoredDrafts());
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [testCharacter, setTestCharacter] = useState<Character | null>(null);
  const [characterToDelete, setCharacterToDelete] = useState<{ id: string; name: string; isDraft: boolean } | null>(null);

  useEffect(() => {
    setDrafts(getStoredDrafts());
  }, []);

  const handleOpenCreateNew = () => {
    setEditingCharacter(null);
    setIsWizardOpen(true);
    playNotificationSound();
  };

  const handleEdit = (char: Character) => {
    setEditingCharacter(char);
    setIsWizardOpen(true);
    playNotificationSound();
  };

  const handleDuplicate = (charId: string) => {
    const duplicated = duplicateCharacter(charId);
    if (duplicated) {
      setDrafts(getStoredDrafts());
      setActiveTab('drafts');
      playCoinSound();
    }
  };

  const confirmDelete = () => {
    if (!characterToDelete) return;
    if (characterToDelete.isDraft) {
      deleteStoredDraft(characterToDelete.id);
      setDrafts(getStoredDrafts());
    } else {
      onDeleteCharacter(characterToDelete.id);
    }
    playSuccessSound();
    setCharacterToDelete(null);
  };

  const handleSaveWizard = (char: Character, isPublish: boolean) => {
    if (isPublish) {
      deleteStoredDraft(char.id);
      setDrafts(getStoredDrafts());
      onSaveCharacter(char);
      setActiveTab('published');
    } else {
      saveStoredDraft(char);
      setDrafts(getStoredDrafts());
      setActiveTab('drafts');
    }
    setIsWizardOpen(false);
    setEditingCharacter(null);
  };

  const currentList = activeTab === 'published' ? customCharacters : drafts;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 pb-28 no-scrollbar select-none text-white bg-[#0B0B0B] max-w-2xl mx-auto w-full animate-fadeIn">
      {/* Top Header with Back button */}
      <div className="flex items-center justify-between pb-1">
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
          <h2 className="type-xl font-extrabold font-brand-serif text-white">
            Creator Studio
          </h2>
        </div>

        <button
          onClick={handleOpenCreateNew}
          className="px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Character</span>
        </button>
      </div>

      {/* Studio Banner */}
      <div className="relative overflow-hidden rounded-[20px] kahani-card p-6">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/20 text-[#E5173F] type-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Kahani Creator Studio
            </div>
            <h1 className="type-lg font-extrabold text-white font-brand-serif">
              Design Characters & Stories
            </h1>
            <p className="type-xs text-[#8E929B] mt-1 max-w-sm">
              Craft unforgettable companions with personalized personalities, cultural backgrounds, and interactive scenes.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs: Published vs Drafts */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2 bg-[#1F2126] p-1 rounded-[12px] border border-white/10">
          <button
            onClick={() => setActiveTab('published')}
            className={`px-4 py-1.5 rounded-[12px] type-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'published'
                ? 'bg-[#E5173F] glow-crimson-tab text-white'
                : 'text-[#8E929B] hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> Published ({customCharacters.length})
          </button>

          <button
            onClick={() => setActiveTab('drafts')}
            className={`px-4 py-1.5 rounded-[12px] type-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'drafts'
                ? 'bg-[#E5173F] glow-crimson-tab text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" /> Drafts ({drafts.length})
          </button>
        </div>
      </div>

      {/* Characters List or Empty State */}
      {currentList.length === 0 ? (
        <div className="text-center py-14 px-4 rounded-[20px] kahani-card space-y-3">
          <div className="w-16 h-16 rounded-[20px] mx-auto bg-[#E5173F]/10 border border-[#E5173F]/20 flex items-center justify-center text-[#E5173F]">
            {activeTab === 'published' ? (
              <BookOpen className="w-7 h-7 stroke-[2]" />
            ) : (
              <Edit3 className="w-7 h-7 stroke-[2]" />
            )}
          </div>
          <h3 className="type-lg font-bold font-brand-serif text-white">
            {activeTab === 'published' ? 'No Published Characters Yet' : 'No Drafts in Progress'}
          </h3>
          <p className="type-xs text-zinc-400 max-w-xs mx-auto">
            {activeTab === 'published'
              ? 'Bring your own original Kolkata hero, chai companion, or detective to life!'
              : 'Save characters in progress and refine them whenever inspiration strikes.'}
          </p>
          <button
            onClick={handleOpenCreateNew}
            className="px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Start Creating Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentList.map((char) => {
            const cleanTitle = getCleanShortTitle(char);
            return (
              <div
                key={char.id}
                className="p-4 rounded-[20px] kahani-card hover:border-white/15 transition flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-14 h-14 rounded-[12px] flex items-center justify-center text-2xl shrink-0 overflow-hidden border border-white/15 shadow-md bg-[#27272A]"
                  >
                    {char.avatarUrl ? (
                      <img src={char.avatarUrl} alt={cleanTitle} className="w-full h-full object-cover" />
                    ) : (
                      char.avatarEmoji || '✨'
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-bold type-sm font-brand-serif text-white truncate">{cleanTitle}</h3>
                      <span
                        className={`type-xs px-2 py-0.5 rounded-[12px] font-semibold ${
                          char.visibility === 'private'
                            ? 'bg-zinc-800 text-zinc-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {activeTab === 'drafts' ? 'Draft' : char.visibility || 'Public'}
                      </span>
                    </div>

                    <p className="type-xs text-zinc-400 line-clamp-1 italic mt-0.5">
                      "{char.tagline}"
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="type-xs px-2 py-0.5 rounded-[12px] bg-zinc-800 text-zinc-300">
                        {char.genre}
                      </span>
                      <span className="type-xs px-2 py-0.5 rounded-[12px] bg-[#E5173F]/10 text-[#E5173F]">
                        {char.language}
                      </span>
                      {char.scenes && char.scenes.length > 0 && (
                        <span className="type-xs px-2 py-0.5 rounded-[12px] bg-zinc-800 text-zinc-400">
                          {char.scenes.length} Scenes
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-1.5 type-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onChatWithCharacter(char)}
                      className="px-3 py-1.5 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                    <button
                      onClick={() => setTestCharacter(char)}
                      className="p-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                      title="Test Chat Preview"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit(char)}
                      className="p-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                      title="Edit character"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDuplicate(char.id)}
                      className="p-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                      title="Duplicate character"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        setCharacterToDelete({
                          id: char.id,
                          name: cleanTitle,
                          isDraft: activeTab === 'drafts',
                        })
                      }
                      className="p-1.5 rounded-[12px] bg-zinc-800 hover:bg-[#E5173F]/20 text-zinc-400 hover:text-[#E5173F] transition"
                      title="Delete character"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Creation Wizard Modal */}
      {isWizardOpen && (
        <CreationWizardModal
          initialCharacter={editingCharacter}
          userLanguage={userLanguage}
          onSave={handleSaveWizard}
          onClose={() => {
            setIsWizardOpen(false);
            setEditingCharacter(null);
          }}
        />
      )}

      {/* Test Chat Simulation Modal */}
      {testCharacter && (
        <TestChatPhoneModal
          character={testCharacter}
          onClose={() => setTestCharacter(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {characterToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-xs kahani-card rounded-[20px] p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-[12px] bg-[#E5173F]/20 text-[#E5173F] mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold font-brand-serif text-white type-sm">
              Delete "{characterToDelete.name}"?
            </h4>
            <p className="type-xs text-zinc-400">
              This action cannot be undone. Are you sure you want to remove this creation?
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setCharacterToDelete(null)}
                className="flex-1 py-2 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 type-xs font-semibold text-zinc-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] type-xs font-bold text-white transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
