import React, { useState } from 'react';
import { X, HelpCircle, ChevronDown, ChevronUp, Flame, Coins, Sparkles, Mic, Shield } from 'lucide-react';

interface FaqModalProps {
  onClose: () => void;
}

interface FaqItem {
  id: string;
  icon: any;
  question: string;
  answer: string;
  bullets?: string[];
}

const FAQS: FaqItem[] = [
  {
    id: 'streaks',
    icon: Flame,
    question: 'How do daily streaks work?',
    answer:
      'Log in once every day (Asia/Kolkata IST) to keep your streak burning! Each day awards increasing free coins from Day 1 (10 coins) to Day 7 (100 coins).',
    bullets: [
      'Resets at midnight IST (Asia/Kolkata).',
      'If you miss a day, your streak will break, but you get a free "Restore Streak" button with zero penalty!',
      '7-day milestones award special badges like "7-Day Streak" and "Week Warrior".',
    ],
  },
  {
    id: 'coins',
    icon: Coins,
    question: 'How do coins work? Are they really 100% free?',
    answer:
      'Yes, 100% free forever! Coins are purely for fun, game duels, and celebration animations. There are NO in-app purchases, NO real money, and NO payment screens.',
    bullets: [
      'You start with 500 free starter coins.',
      'Earn coins from the 4-Hour Spin Wheel (5 to 50 coins).',
      'Earn coins from 3 daily missions, Quiz Duels, and Riddle Master games.',
      'Visit the Coin Store anytime to claim free coin packs with a sparkle animation.',
    ],
  },
  {
    id: 'character_creation',
    icon: Sparkles,
    question: 'How do I create my own character in Studio?',
    answer:
      'Head to the Studio tab and tap "+ Create Character" to open the 5-step character wizard.',
    bullets: [
      'Step 1 (Basics): Name, catchy tagline, language (Bengali, Banglish, Hinglish, Hindi, English), and genre.',
      'Step 2 (Personality): Role, speaking style, backstory, and custom greeting message.',
      'Step 3 (Look): Generate with AI, upload your own photo (auto-resized), or pick stylish monograms & emojis.',
      'Step 4 (Scenes): Add 1 to 5 roleplay scenes setting the ambiance (e.g. College Street Cafe or Monsoon Adda).',
      'Magic Fill: Type a 1-line prompt in any language and Gemini will fill out the character details as JSON automatically!',
      'Test Chat: Preview your character inside a phone frame before publishing.',
    ],
  },
  {
    id: 'voice',
    icon: Mic,
    question: 'How do I use voice speech and calls?',
    answer:
      'Kahani AI supports hands-free voice calls and auto voice narration using native browser Web Speech synthesis and recognition.',
    bullets: [
      'Tap the Phone call icon in any chat to start a simulated voice call with live waveform animation.',
      'Speak naturally in your language (bn-IN for Bengali, hi-IN for Hindi, en-IN for English).',
      'Enable "Auto Voice Speech" in Settings to hear spoken narration of character replies automatically.',
      'You can adjust playback speech rate from 0.8x to 1.5x.',
    ],
  },
];

export const FaqModal: React.FC<FaqModalProps> = ({ onClose }) => {
  const [expandedId, setExpandedId] = useState<string | null>('streaks');

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none text-white">
      <div className="w-full max-w-lg max-h-[90vh] bg-[#141424] border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-[#16162a] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center border border-teal-500/30">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white font-['Outfit']">Frequently Asked Questions</h3>
              <p className="text-[11px] text-zinc-400">Everything you need to know about Kahani AI</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-zinc-800 text-zinc-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FAQ Accordion List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 no-scrollbar text-xs">
          {FAQS.map((faq) => {
            const isExpanded = expandedId === faq.id;
            const Icon = faq.icon;
            return (
              <div
                key={faq.id}
                className={`rounded-2xl border transition overflow-hidden ${
                  isExpanded
                    ? 'bg-zinc-900 border-teal-500/40 shadow-md'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <button
                  onClick={() => toggleExpand(faq.id)}
                  className="w-full p-4 flex items-center justify-between text-left gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-zinc-800 text-teal-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-zinc-100">{faq.question}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-teal-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-zinc-800/60 space-y-2 text-zinc-300 leading-relaxed animate-fadeIn">
                    <p>{faq.answer}</p>
                    {faq.bullets && (
                      <ul className="list-disc list-inside space-y-1 text-zinc-400 pl-1 pt-1 text-[11px]">
                        {faq.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Credit */}
        <div className="p-3.5 bg-[#16162a] border-t border-zinc-800 flex items-center justify-between text-xs">
          <span className="text-zinc-500 text-[11px]">Made with love in West Bengal • Developed by Jayed</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 text-zinc-950 font-bold active:scale-95 transition"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
