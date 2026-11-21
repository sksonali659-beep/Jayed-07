import React, { useState, useMemo } from 'react';
import { Character, Conversation, AppLanguage } from '../types';
import {
  Trash2,
  Search,
  Plus,
  Pin,
  PinOff,
  AlertTriangle,
  X,
} from 'lucide-react';
import { formatRelativeTime, togglePinConversation, getPinnedConversations, getProfile } from '../storage';
import { CharacterPortrait } from './CharacterPortrait';
import { resolveCharacterNames, parseMessageToCleanParts } from '../utils/characterNames';
import { getCleanShortTitle } from './DesignIcons';
import { EmptyChatsIllustration } from './EmptyStateIllustrations';
import { getUiCopy } from '../utils/microcopy';
import { computeStaggerDelayMs, setSharedPosterOrigin } from '../utils/microInteractions';

interface ChatsListViewProps {
  conversations: Record<string, Conversation>;
  allCharacters: Character[];
  language?: AppLanguage;
  onOpenChat: (character: Character) => void;
  onDeleteChat: (characterId: string) => void;
  onExplore: () => void;
}

export const ChatsListView: React.FC<ChatsListViewProps> = ({
  conversations,
  allCharacters,
  language,
  onOpenChat,
  onDeleteChat,
  onExplore,
}) => {
  const [search, setSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => getPinnedConversations());
  const [confirmDeleteChar, setConfirmDeleteChar] = useState<Character | null>(null);

  const resolvedLang = language || getProfile().preferredLanguage || 'Hinglish';
  const uiCopy = useMemo(() => getUiCopy(resolvedLang), [resolvedLang]);

  const handleTogglePin = (charId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    togglePinConversation(charId);
    setPinnedIds(getPinnedConversations());
  };

  // Merge conversation info with character and sort by pinned first, then updatedAt
  const chatList = Object.values(conversations)
    .map((conv) => {
      const char = allCharacters.find((c) => c.id === conv.characterId);
      const lastMsg = conv.messages[conv.messages.length - 1];
      const isPinned = pinnedIds.includes(conv.characterId) || !!conv.isPinned;
      return {
        conv,
        char,
        lastMsg,
        isPinned,
        updatedAt: conv.updatedAt || lastMsg?.timestamp || 0,
      };
    })
    .filter((item): item is typeof item & { char: Character } => !!item.char)
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.updatedAt - a.updatedAt;
    });

  const filtered = chatList.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.char.name.toLowerCase().includes(q) ||
      Boolean(item.char.storyTitle?.toLowerCase().includes(q)) ||
      Boolean(item.char.displayName?.toLowerCase().includes(q)) ||
      Boolean(item.char.fullName?.toLowerCase().includes(q)) ||
      item.lastMsg?.text.toLowerCase().includes(q)
    );
  });

  const formatChatTime = (timestamp: number) => {
    if (!timestamp) return 'Today';
    const date = new Date(timestamp);
    const now = new Date();
    const isSameDay =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isSameDay) return 'Today';
    return formatRelativeTime(timestamp);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-28 no-scrollbar select-none text-white bg-[#0B0B0B] max-w-2xl mx-auto w-full screen-transition-enter">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="type-xl font-extrabold font-brand-serif text-white">
            Chats
          </h2>
          <p className="type-xs text-[#8E929B]">
            {chatList.length} active {chatList.length === 1 ? 'story' : 'stories'}
          </p>
        </div>

        <button
          onClick={onExplore}
          className="flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn type-xs font-bold text-white active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Search Bar */}
      {chatList.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-[#1F2126] border border-white/10 text-white placeholder-zinc-500 type-xs focus:outline-none focus:border-[#E5173F] transition"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Chat List */}
      <div className="space-y-2">
        {filtered.map(({ conv, char, lastMsg, isPinned }, idx) => {
          const unreadCount = Math.min(9, Math.max(1, (conv.messages.length % 3) + 1));
          const cleanTitle = getCleanShortTitle(char);

          return (
            <div
              key={char.id}
              data-pressable="true"
              style={{ animationDelay: `${computeStaggerDelayMs(idx)}ms` }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setSharedPosterOrigin({
                  characterId: char.id,
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                  timestamp: Date.now(),
                });
                onOpenChat(char);
              }}
              className="p-3 rounded-[12px] kahani-card kahani-stagger-card hover:border-white/15 transition flex items-center justify-between gap-3 cursor-pointer group relative"
            >
              {/* Avatar */}
              <div className="relative w-12 h-12 rounded-[12px] overflow-hidden flex-shrink-0 border border-white/15 shadow-md">
                <CharacterPortrait
                  character={char}
                  size="sm"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#1F2126]" />
              </div>

              {/* Character Details & Message Preview */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="font-bold type-sm font-brand-serif text-white truncate group-hover:text-[#E5173F] transition">
                      {cleanTitle}
                    </h3>
                    {isPinned && (
                      <Pin className="w-3 h-3 text-[#E5173F] fill-[#E5173F] flex-shrink-0" />
                    )}
                  </div>
                  <span className="type-xs font-medium text-[#8E929B] flex-shrink-0">
                    {formatChatTime(conv.updatedAt || lastMsg?.timestamp || 0)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-1">
                  <p className="type-xs text-[#8E929B] truncate leading-tight flex-1">
                    {lastMsg
                      ? lastMsg.sender === 'user'
                        ? lastMsg.text
                        : (() => {
                            const resolved = resolveCharacterNames(char);
                            const cleaned = parseMessageToCleanParts(lastMsg, {
                              displayName: resolved.displayName,
                              fullName: resolved.fullName,
                              characterName: char.name,
                              storyTitle: char.storyTitle,
                              storyRollTitle: conv.storyRoll?.title,
                              isNatok: Boolean(char.isNatok),
                            });
                            return cleaned.turns[0]
                              ? `${cleaned.turns[0].speaker}: "${cleaned.turns[0].dialogue}"`
                              : lastMsg.text;
                          })()
                      : char.tagline}
                  </p>

                  <span className="min-w-[20px] h-5 px-1.5 rounded-[12px] bg-[#E5173F] text-white type-xs font-bold flex items-center justify-center flex-shrink-0 shadow-md">
                    {unreadCount}
                  </span>
                </div>
              </div>

              {/* Actions: Pin & Delete on hover/touch */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <button
                  onClick={(e) => handleTogglePin(char.id, e)}
                  className="p-1.5 rounded-[12px] text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                  title={isPinned ? 'Unpin' : 'Pin to top'}
                >
                  {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDeleteChar(char);
                  }}
                  className="p-1.5 rounded-[12px] text-zinc-400 hover:text-[#E5173F] hover:bg-[#E5173F]/10 transition"
                  title="Delete chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && chatList.length > 0 && (
          <div className="text-center py-8 text-zinc-400 type-xs">
            No chats match "{search}".
          </div>
        )}

        {chatList.length === 0 && (
          <div
            className="text-center py-12 space-y-4 rounded-[20px] kahani-card p-6 flex flex-col items-center"
            data-testid="empty-chats-state"
          >
            <EmptyChatsIllustration className="w-28 h-28 mx-auto" />
            <div className="space-y-1 max-w-xs">
              <h3 className="font-bold type-lg text-white font-brand-serif">
                {uiCopy.emptyChatsTitle}
              </h3>
              <p className="type-xs text-[#8E929B] mx-auto">
                {uiCopy.emptyChatsBody}
              </p>
            </div>
            <button
              onClick={onExplore}
              className="px-6 py-2.5 rounded-[12px] bg-[#E5173F] glow-crimson-btn text-white font-bold type-xs hover:bg-[#c91235] transition active:scale-95 cursor-pointer"
            >
              {uiCopy.emptyChatsCta}
            </button>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteChar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setConfirmDeleteChar(null)}
        >
          <div
            className="w-full max-w-sm rounded-[20px] kahani-card p-6 text-white space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#E5173F]">
              <AlertTriangle className="w-6 h-6 flex-shrink-0" />
              <h3 className="font-bold type-lg font-brand-serif text-white">Delete Conversation?</h3>
            </div>
            <p className="type-xs text-[#8E929B] leading-relaxed">
              Are you sure you want to delete your conversation with{' '}
              <strong className="text-white">{getCleanShortTitle(confirmDeleteChar)}</strong>? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDeleteChar(null)}
                className="px-4 py-2 rounded-[12px] type-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteChat(confirmDeleteChar.id);
                  setConfirmDeleteChar(null);
                }}
                className="px-4 py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] type-xs font-bold text-white transition"
              >
                Delete Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
