import React, { useState } from 'react';
import { MessageSquareHeart, Sparkles, Trophy, ArrowRight, Check } from 'lucide-react';
import { getProfile } from '../storage';
import { getUiCopy } from '../utils/microcopy';

interface OnboardingViewProps {
  onComplete: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onComplete }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const uiCopy = getUiCopy(getProfile().preferredLanguage);

  const slides = [
    {
      title: 'Kirdaaron se dil ki baat',
      subtitle: 'Garam chai ke saath campus gossip, raat ke 2 baje wali baatein, ya romanchak kahaniyan—30+ kirdaar aapka intezaar kar rahe hain.',
      icon: MessageSquareHeart,
      badge: 'Asli & Dil Se',
      highlightColor: 'text-[#E5173F]',
    },
    {
      title: 'Apna kirdaar khud banao',
      subtitle: 'Studio mein apni pasand ka naam, swabhav, pehla scene aur poori kahani apne hisaab se likho.',
      icon: Sparkles,
      badge: 'Kahani Studio',
      highlightColor: 'text-[#E5173F]',
    },
    {
      title: 'Khelo, jeeto aur streak banao',
      subtitle: 'Roz aao, 7-din wali streak chamkao, coins aur badges jeeto. 100% free hamesha ke liye!',
      icon: Trophy,
      badge: 'Coins & Streaks',
      highlightColor: 'text-amber-400',
    },
  ];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const current = slides[currentSlide];
  const IconComponent = current.icon;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B0B0B] text-white p-6 select-none overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-[#E5173F]/10 blur-3xl pointer-events-none" />

      {/* Top Header with Skip */}
      <div className="flex items-center justify-between pt-4 z-10">
        <div className="type-xs font-semibold tracking-wider uppercase text-zinc-400">
          Step {currentSlide + 1} of 3
        </div>
        {currentSlide < slides.length - 1 && (
          <button
            onClick={onComplete}
            className="type-xs font-medium text-zinc-400 hover:text-white px-3 py-1.5 rounded-[12px] hover:bg-zinc-800/60 transition active:scale-95"
          >
            Skip
          </button>
        )}
      </div>

      {/* Main Slide Card */}
      <div className="flex flex-col items-center text-center my-auto px-4 z-10">
        {/* Icon Emblem */}
        <div className="relative mb-8">
          <div className="w-32 h-32 rounded-[20px] kahani-card flex items-center justify-center">
            <IconComponent className={`w-14 h-14 ${current.highlightColor}`} />
          </div>
          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-[12px] type-xs font-semibold tracking-wide bg-zinc-900 border border-white/15 text-zinc-200 shadow-md whitespace-nowrap">
            {current.badge}
          </span>
        </div>

        {/* Title */}
        <h2 className="type-xl font-extrabold font-brand-serif tracking-tight text-white mb-3">
          {current.title}
        </h2>

        {/* Subtitle */}
        <p className="type-sm text-zinc-300 leading-relaxed max-w-sm">
          {current.subtitle}
        </p>
      </div>

      {/* Bottom Controls */}
      <div className="pb-8 z-10 space-y-6 max-w-sm mx-auto w-full">
        {/* Dots Indicator */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`h-2 rounded-full transition-all duration-150 ${
                idx === currentSlide
                  ? 'w-8 bg-[#E5173F]'
                  : 'w-2 bg-zinc-700 hover:bg-zinc-600'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={handleNext}
          className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-semibold type-base active:scale-[0.98] transition cursor-pointer"
        >
          {currentSlide === slides.length - 1 ? (
            <>
              <span>{uiCopy.letUsStart}</span>
              <Check className="w-5 h-5" />
            </>
          ) : (
            <>
              <span>{uiCopy.moveAhead}</span>
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
