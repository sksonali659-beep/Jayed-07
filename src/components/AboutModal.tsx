import React from 'react';
import { X, Sparkles, Shield, Award, Infinity as InfinityIcon } from 'lucide-react';
import { APP_VERSION_LABEL } from '../version';

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#1F2126] border border-zinc-800 p-6 shadow-2xl text-white space-y-5 no-scrollbar animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Kahani AI"
              className="w-10 h-10 object-contain rounded-xl drop-shadow-md flex-shrink-0"
            />
            <div>
              <h3 className="text-base font-bold font-brand-serif text-white">About Kahani AI</h3>
              <p className="text-[11px] text-[#E5173F] font-medium">Every story has a friend</p>
              <p
                data-testid="about-version-label"
                className="text-[11px] text-zinc-400 font-mono mt-0.5"
              >
                {APP_VERSION_LABEL}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Creator Highlight Badge */}
        <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-widest">
            <Award className="w-3.5 h-3.5" />
            <span>Sole Creator & Developer</span>
          </div>
          <div className="text-2xl font-extrabold font-brand-serif text-white">
            Developed by Jayed
          </div>
          <p className="text-xs text-[#8E929B] pt-1">
            Built with passion in West Bengal to bring interactive cultural storytelling and empathetic AI companionship to everyone.
          </p>
        </div>

        {/* Core Principles */}
        <div className="space-y-3 text-xs">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 flex-shrink-0">
              <InfinityIcon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">100% Free & Unlimited Forever</h4>
              <p className="text-[#8E929B] mt-0.5 leading-relaxed">
                Zero paywalls, zero subscriptions, and zero limits. Every character, voice mode, and story creation tool is open to everyone for free.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="p-2 rounded-xl bg-[#E5173F]/10 text-[#E5173F] flex-shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Powered by Google Gemini 3.8</h4>
              <p className="text-[#8E929B] mt-0.5 leading-relaxed">
                State-of-the-art conversational intelligence that understands cultural nuances across Bengali, Banglish, Hinglish, Hindi, and English.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 flex-shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Client-First Privacy & DPDP Act</h4>
              <p className="text-[#8E929B] mt-0.5 leading-relaxed">
                All your chats, custom characters, streaks, and profile details are saved directly inside your device's browser storage under India's DPDP Act 2023.
              </p>
            </div>
          </div>
        </div>

        {/* Mandatory Credit in About footer */}
        <div className="pt-2 border-t border-zinc-800 text-center space-y-0.5">
          <p className="text-xs font-semibold text-amber-300">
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
          className="w-full py-3 rounded-full bg-[#E5173F] hover:bg-[#c91235] text-white font-bold text-xs shadow-lg active:scale-95 transition cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
