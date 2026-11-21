import React from 'react';
import { AppLanguage } from '../types';
import { Check, Globe2, X } from 'lucide-react';

interface LanguagePickerModalProps {
  currentLanguage: AppLanguage;
  onSelect: (lang: AppLanguage) => void;
  onClose?: () => void;
  isInitialSetup?: boolean;
}

export const LANGUAGES: {
  id: AppLanguage;
  label: string;
  nativeLabel: string;
  sample: string;
  badge: string;
}[] = [
  {
    id: 'Bengali',
    label: 'Bengali',
    nativeLabel: 'বাংলা (Bangla Script)',
    sample: '"কেমন আছো বন্ধু? আজকে একটা দারুণ গল্প বলি!"',
    badge: 'Default • চলিত বাংলা',
  },
  {
    id: 'Banglish',
    label: 'Banglish',
    nativeLabel: 'Bengali in English Letters',
    sample: '"Ki korcho bondhu? Kemon acho? Shob bhalo toh?"',
    badge: 'Everyday Spoken',
  },
  {
    id: 'Hinglish',
    label: 'Hinglish',
    nativeLabel: 'Hindi in English Letters',
    sample: '"Kya kar rahe ho yaar? Sab badhiya na? Tension mat lo!"',
    badge: 'Everyday Spoken',
  },
  {
    id: 'Hindi',
    label: 'Hindi',
    nativeLabel: 'हिंदी (Devanagari)',
    sample: '"नमस्ते दोस्त! आज कैसी चल रही है ज़िंदगी?"',
    badge: 'Devanagari',
  },
  {
    id: 'English',
    label: 'English',
    nativeLabel: 'English',
    sample: '"Hello friend, how was your day?"',
    badge: 'Universal',
  },
];

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  currentLanguage,
  onSelect,
  onClose,
  isInitialSetup = false,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-md rounded-[20px] kahani-card p-6 text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-[12px] bg-[#E5173F]/15 border border-[#E5173F]/30 text-[#E5173F]">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="type-lg font-bold font-brand-serif text-white">
                {isInitialSetup ? 'Choose AI Language' : 'Change AI Language'}
              </h3>
              <p className="type-xs text-zinc-400">
                Controls the dialogue language of all AI characters
              </p>
            </div>
          </div>
          {onClose && !isInitialSetup && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-[12px] text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Options */}
        <div className="mt-5 space-y-3">
          {LANGUAGES.map((lang) => {
            const isSelected = currentLanguage === lang.id;
            return (
              <button
                key={lang.id}
                onClick={() => onSelect(lang.id)}
                className={`w-full flex items-center justify-between p-4 rounded-[12px] text-left border transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#E5173F]/15 border-[#E5173F] shadow-md'
                    : 'bg-zinc-900/80 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold type-base text-zinc-100">
                      {lang.label}
                    </span>
                    <span className="type-xs text-zinc-400 font-medium">
                      ({lang.nativeLabel})
                    </span>
                    <span className="type-xs px-2 py-0.5 rounded-[12px] bg-zinc-800 border border-white/10 text-zinc-300">
                      {lang.badge}
                    </span>
                  </div>
                  <p className="type-xs text-zinc-400 italic">
                    {lang.sample}
                  </p>
                </div>

                <div
                  className={`w-6 h-6 rounded-[12px] flex items-center justify-center border transition flex-shrink-0 ml-2 ${
                    isSelected
                      ? 'bg-[#E5173F] border-[#E5173F] text-white font-bold'
                      : 'border-zinc-700 text-transparent'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </div>
              </button>
            );
          })}
        </div>

        {isInitialSetup && (
          <div className="mt-6">
            <p className="text-center type-xs text-zinc-400 mb-3">
              You can change your preferred dialect anytime from Chat or Profile.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
