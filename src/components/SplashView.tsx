import React, { useEffect } from 'react';
import { Sparkles, BookOpen } from 'lucide-react';

interface SplashViewProps {
  onFinish: () => void;
}

export const SplashView: React.FC<SplashViewProps> = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2400);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B0B0B] text-white p-6 overflow-hidden select-none cursor-pointer"
    >
      {/* Soft animated background orbs */}
      <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-[#E5173F]/20 blur-3xl animate-pulse pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-amber-500/15 blur-3xl animate-pulse pointer-events-none" style={{ animationDelay: '1s' }} />

      {/* Top spacer */}
      <div className="pt-8" />

      {/* Center Branding with Uploaded Logo */}
      <div className="relative flex flex-col items-center text-center z-10 px-4 max-w-md w-full animate-in fade-in duration-1000 ease-out">
        {/* Logo Image centered, about 60% of screen width with soft fade-in */}
        <div className="relative flex items-center justify-center">
          {/* Soft ambient glow behind logo using orange and gold from the logo */}
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-amber-500/25 via-[#E5173F]/20 to-orange-500/20 blur-2xl animate-pulse pointer-events-none" />
          
          <img
            src="/logo.png"
            alt="Kahani AI - Developed by Jayed"
            className="w-[60vw] max-w-[280px] sm:max-w-[320px] h-auto object-contain drop-shadow-2xl rounded-2xl transition-all duration-700 ease-out hover:scale-102"
          />
        </div>

        {/* Developed by Jayed exactly under the logo as written in the logo */}
        <div className="mt-4 flex flex-col items-center">
          <div className="flex items-center gap-3">
            <div className="h-px w-8 bg-gradient-to-r from-transparent via-amber-400/60 to-amber-300" />
            <span className="text-sm sm:text-base font-medium tracking-widest text-[#F2D7A5] font-['Outfit'] uppercase">
              Developed by Jayed
            </span>
            <div className="h-px w-8 bg-gradient-to-l from-transparent via-amber-400/60 to-amber-300" />
          </div>
          <p className="mt-2 text-xs sm:text-sm text-zinc-400 font-medium tracking-wide flex items-center gap-1.5">
            <span>Every story has a friend</span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E5173F]" />
          </p>
        </div>

        {/* Subtle loading dots with logo colors */}
        <div className="mt-6 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#E5173F] animate-ping" style={{ animationDuration: '1.2s' }} />
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" style={{ animationDuration: '1.4s', animationDelay: '0.2s' }} />
          <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping" style={{ animationDuration: '1.6s', animationDelay: '0.4s' }} />
        </div>
      </div>

      {/* Credit Footer */}
      <div className="pb-6 z-10 text-center">
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1F2126] border border-zinc-800 text-xs text-zinc-300">
          <BookOpen className="w-3.5 h-3.5 text-[#E5173F]" />
          <span>Developed by Jayed</span>
        </div>
      </div>
    </div>
  );
};
