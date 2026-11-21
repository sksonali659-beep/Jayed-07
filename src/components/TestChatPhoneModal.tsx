import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types';
import { X, Send, Sparkles, AlertCircle } from 'lucide-react';
import { recordAIRequestSent, recordAIReplyReceived, recordAIError } from '../portraitStorage';
import { resolveCharacterNames, parseMessageToCleanParts } from '../utils/characterNames';
import { secureApiFetch } from '../aiClient';

interface TestChatPhoneModalProps {
  character: Partial<Character>;
  onClose: () => void;
}

interface TestMessage {
  id: string;
  sender: 'character' | 'user';
  text: string;
  timestamp: number;
}

export const TestChatPhoneModal: React.FC<TestChatPhoneModalProps> = ({ character, onClose }) => {
  const resolved = resolveCharacterNames(character);
  const [messages, setMessages] = useState<TestMessage[]>([
    {
      id: 'greeting_0',
      sender: 'character',
      text: character.greeting || 'Namaste! Great to meet you. Ask me anything to test my persona!',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [replyFailed, setReplyFailed] = useState(false);
  const [lastUserText, setLastUserText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent, retryTextOverride?: string) => {
    if (e) e.preventDefault();
    const userText = (retryTextOverride !== undefined ? retryTextOverride : input).trim();
    if (!userText || isLoading) return;

    setLastUserText(userText);
    setReplyFailed(false);

    const lastMsg = messages[messages.length - 1];
    const shouldReuse =
      retryTextOverride !== undefined &&
      lastMsg &&
      lastMsg.sender === 'user' &&
      lastMsg.text === userText;

    let updated: TestMessage[];
    if (shouldReuse) {
      updated = [...messages];
    } else {
      const userMsg: TestMessage = {
        id: `u_${Date.now()}`,
        sender: 'user',
        text: userText,
        timestamp: Date.now(),
      };
      updated = [...messages, userMsg];
      setMessages(updated);
    }

    setInput('');
    setIsLoading(true);
    recordAIRequestSent('gemini-3.8-flash');

    try {
      const res = await secureApiFetch('/api/chat', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: `test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          latestUserMessage: userText,
          messageCount: updated.length,
          character: {
            name: resolved.fullName || character.name || 'Test Character',
            displayName: resolved.displayName,
            fullName: resolved.fullName,
            roleLabel: resolved.roleLabel || character.role || 'Companion',
            tagline: character.tagline || 'In development',
            personality: character.personality || 'Friendly and lively',
            backstory: character.backstory || 'Created in Kahani AI Studio',
            role: resolved.roleLabel || character.role || 'Companion',
            speakingStyle: character.speakingStyle || 'Natural colloquial',
            genre: character.genre || 'Friendship',
            tags: character.tags || ['Custom'],
            language: character.language || 'Bengali',
            isNatok: Boolean(character.isNatok),
          },
          messages: updated.map((m) => ({
            id: m.id,
            sender: m.sender,
            text: m.text,
            timestamp: m.timestamp,
          })),
          userName: 'Tester',
          userMood: 'Curious',
          language: character.language || 'Bengali',
          scene: character.scenes?.[0] || {
            name: 'Studio Test Room',
            description: 'Testing character tone and chemistry',
          },
          mode: 'chat',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || (!data.reply && !data.dialogue)) {
        const errMsg = data.error || `HTTP ${res.status}`;
        recordAIError(data.modelUsed || 'gemini-3.8-flash', errMsg, data.errorTime);
        throw new Error(errMsg);
      }

      recordAIReplyReceived(data.modelUsed || 'gemini-3.8-flash');
      const botText = data.reply || data.dialogue;
      setMessages((prev) => [
        ...prev,
        {
          id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sender: 'character',
          text: botText,
          timestamp: Date.now(),
        },
      ]);
    } catch {
      setReplyFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      {/* Outer Phone Frame */}
      <div className="relative w-full max-w-[360px] h-[640px] max-h-[92vh] bg-[#0c0c14] border-4 border-zinc-700/80 rounded-[42px] shadow-2xl flex flex-col overflow-hidden ring-1 ring-white/10">
        {/* Dynamic Island / Notch */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full z-20 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-zinc-800" />
        </div>

        {/* Top Header of Phone */}
        <div className="pt-7 pb-2.5 px-4 bg-[#141424] border-b border-zinc-800 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-lg overflow-hidden border border-white/20 shrink-0 shadow-sm"
              style={{ backgroundColor: character.accentColor || '#8B5CF6' }}
            >
              {character.avatarUrl ? (
                <img src={character.avatarUrl} alt={character.name} className="w-full h-full object-cover" />
              ) : (
                character.avatarEmoji || '✨'
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-bold text-white truncate max-w-[120px]">
                  {resolved.fullName || character.name || 'Preview'}
                </h4>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                  Test
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 truncate max-w-[140px]">
                {resolved.roleLabel || character.role || character.tagline || 'Studio Persona'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
              title="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scene Info Pill */}
        {character.scenes && character.scenes.length > 0 && (
          <div className="bg-purple-950/40 border-b border-purple-500/20 px-3 py-1 flex items-center gap-1.5 text-[10px] text-purple-300">
            <span>{character.scenes[0].emoji || '📍'}</span>
            <span className="font-semibold truncate">Testing in: {character.scenes[0].name}</span>
          </div>
        )}

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs text-white">
          <div className="text-center my-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-800/80 text-[10px] text-zinc-400">
              <Sparkles className="w-3 h-3 text-amber-400" /> Test Chat Simulation
            </span>
          </div>

          {messages.map((m) => {
            const isMe = m.sender === 'user';
            if (isMe) {
              return (
                <div key={m.id} className="flex flex-col items-end animate-slideUp">
                  <div className="max-w-[82%] px-3 py-2 rounded-2xl leading-relaxed text-[12px] bg-gradient-to-r from-teal-500 to-emerald-600 text-zinc-950 font-medium rounded-br-none">
                    {m.text}
                  </div>
                </div>
              );
            }
            const parsed = parseMessageToCleanParts(
              { text: m.text, characterName: resolved.displayName },
              {
                displayName: resolved.displayName,
                fullName: resolved.fullName,
                characterName: character.name,
                storyTitle: character.storyTitle,
                isNatok: Boolean(character.isNatok),
              }
            );
            return (
              <div key={m.id} className="flex flex-col items-start animate-slideUp">
                <div className="max-w-[85%] px-3 py-2 rounded-2xl leading-relaxed text-[12px] bg-zinc-800/90 text-zinc-100 border border-zinc-700/60 rounded-bl-none space-y-1">
                  {parsed.narration && (
                    <div className="text-zinc-400 italic text-[11px]">
                      {character.isNatok && (
                        <span className="font-bold not-italic text-amber-300 mr-1">Sutradhar:</span>
                      )}
                      *{parsed.narration}*
                    </div>
                  )}
                  {parsed.turns.map((turn, idx) => (
                    <div key={idx}>
                      <span
                        className="font-bold mr-1"
                        style={{
                          color: turn.isNarrator
                            ? '#FBBF24'
                            : character.accentColor || '#FDE68A',
                        }}
                      >
                        {turn.speaker}:
                      </span>
                      <span>{turn.isNarrator ? turn.dialogue : `"${turn.dialogue}"`}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-zinc-800/50 w-28 text-[11px] text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse delay-150" />
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse delay-300" />
              <span className="text-[10px]">Thinking...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Phone Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-2.5 bg-[#141424] border-t border-zinc-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message"
            style={{ fontSize: '16px' }}
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded-2xl px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:outline-none focus:border-teal-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Send test message"
            className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-gradient-to-tr from-teal-400 to-emerald-400 text-zinc-950 font-bold flex items-center justify-center disabled:opacity-40 transition active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {replyFailed && !isLoading && (
          <div className="px-3 py-1.5 bg-red-500/15 border-t border-red-500/30 flex items-center justify-between gap-2">
            <span className="text-[11px] text-red-300 font-medium flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              Could not get a reply. Tap to retry.
            </span>
            <button
              type="button"
              onClick={() => handleSend(undefined, lastUserText)}
              className="px-2.5 py-1 rounded-lg bg-red-500 hover:bg-red-400 text-white text-[11px] font-bold transition"
            >
              Retry
            </button>
          </div>
        )}

        {/* Phone Home Bar indicator */}
        <div className="w-full pb-2 pt-1 flex justify-center bg-[#141424]">
          <div className="w-24 h-1 bg-zinc-600 rounded-full" />
        </div>
      </div>
    </div>
  );
};
