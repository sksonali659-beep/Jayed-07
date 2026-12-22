import React, { useState } from 'react';
import { UserProfile, AppLanguage, UserGender } from '../types';
import { User, Sparkles, Upload, ShieldCheck, ArrowRight, LogIn } from 'lucide-react';
import { signInWithGooglePopup, getFriendlyFirebaseError } from '../firebase';
import { getUiCopy } from '../utils/microcopy';
import { sanitizeName, resizeAndRedrawImageOnCanvas } from '../utils/security';

interface ProfileSetupViewProps {
  initialLanguage: AppLanguage;
  onSave: (profileData: Partial<UserProfile>) => void;
}

const PRESET_AVATARS = ['🌟', '🚀', '🦊', '🎨', '🦁', '🦉', '✨', '🎧', '⚡', '☕', '🌸', '🌊'];

export const ProfileSetupView: React.FC<ProfileSetupViewProps> = ({
  initialLanguage,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('🌟');
  const [customAvatar, setCustomAvatar] = useState<string | null>(null);
  const [isAdult, setIsAdult] = useState(false);
  const [gender, setGender] = useState<UserGender | null>(null);
  const [error, setError] = useState('');
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const uiCopy = getUiCopy(initialLanguage);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const safeDataUrl = await resizeAndRedrawImageOnCanvas(file);
      setCustomAvatar(safeDataUrl);
      setSelectedAvatar('');
      setError('');
    } catch (err: any) {
      setError(err?.message || 'Only JPEG, PNG or WebP images up to 2 MB are allowed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isAdult) {
      setError('Aage badhne ke liye 18+ confirm karein (Please confirm you are 18 or older)');
      return;
    }
    if (!gender) {
      setError('Kripya "Aap kaun ho?" mein ek option chunein (Ladka / Ladki / Batana nahi chahta/chahti)');
      return;
    }

    setError('');
    setIsSigningInGoogle(true);
    try {
      const user = await signInWithGooglePopup();
      if (!user) {
        return;
      }
      const resolvedName = sanitizeName(name) || sanitizeName(user.displayName) || 'Story Lover';
      const resolvedAvatar = customAvatar || selectedAvatar || user.photoURL || '✨';
      onSave({
        userId: user.uid,
        email: user.email || '',
        name: resolvedName,
        avatar: resolvedAvatar,
        isAdult: true,
        isGuest: false,
        gender,
        showAllStories: false,
        preferredLanguage: initialLanguage,
        onboardingCompleted: true,
      });
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleSubmitGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeName(name);
    if (!cleanName) {
      setError('Apna naam ya nickname likhein (Please enter your name)');
      return;
    }
    if (!isAdult) {
      setError('Aage badhne ke liye 18+ confirm karein (Please confirm you are 18 or older)');
      return;
    }
    if (!gender) {
      setError('Kripya "Aap kaun ho?" mein ek option chunein (Ladka / Ladki / Batana nahi chahta/chahti)');
      return;
    }

    onSave({
      name: cleanName,
      avatar: customAvatar || selectedAvatar || '✨',
      isAdult: true,
      isGuest: true,
      gender,
      showAllStories: false,
      preferredLanguage: initialLanguage,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B0B0B] text-white p-6 overflow-y-auto select-none">
      {/* Background glow */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-[#E5173F]/10 blur-3xl pointer-events-none" />

      {/* Top Banner */}
      <div className="pt-2 text-center z-10">
        <img
          src="/logo.png"
          alt="Kahani AI Logo"
          className="w-12 h-12 mx-auto mb-2 object-contain rounded-xl shadow-lg"
        />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[12px] bg-[#E5173F]/15 border border-[#E5173F]/30 text-white type-xs font-semibold mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#E5173F]" />
          <span>Almost Ready</span>
        </div>
        <h2 className="type-xl font-extrabold font-brand-serif text-white">
          Apni Pehchaan Banao
        </h2>
        <p className="mt-1 type-xs text-zinc-400 max-w-xs mx-auto">
          Google se judoge toh coins aur streak har phone par safe rahenge, ya seedha Guest banke shuru karo!
        </p>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmitGuest} className="my-auto py-3 max-w-sm mx-auto w-full z-10 space-y-4">
        {/* Avatar Selection */}
        <div className="flex flex-col items-center">
          <div className="relative mb-2">
            <div className="w-20 h-20 rounded-[20px] bg-[#1F2126] border border-white/15 p-1 shadow-xl">
              <div className="w-full h-full rounded-[16px] bg-zinc-900 flex items-center justify-center overflow-hidden">
                {customAvatar ? (
                  <img src={customAvatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl">{selectedAvatar}</span>
                )}
              </div>
            </div>

            <label className="absolute -bottom-1 -right-1 p-1.5 rounded-[12px] bg-[#E5173F] hover:bg-[#c91235] text-white shadow-lg cursor-pointer transition active:scale-90">
              <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <p className="type-xs text-zinc-400 mb-2">Pick an avatar or upload photo</p>

          {/* Preset Avatars */}
          <div className="flex flex-wrap justify-center gap-1.5 max-w-xs">
            {PRESET_AVATARS.map((emoji) => {
              const isSelected = selectedAvatar === emoji && !customAvatar;
              return (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => {
                    setSelectedAvatar(emoji);
                    setCustomAvatar(null);
                  }}
                  className={`w-8 h-8 rounded-[12px] flex items-center justify-center text-base transition ${
                    isSelected
                      ? 'bg-[#E5173F]/25 border border-[#E5173F] scale-105 shadow-md'
                      : 'bg-zinc-900 border border-white/10 hover:bg-zinc-800'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        </div>

        {/* Name Input */}
        <div>
          <label className="block type-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#E5173F]" />
            Your Name / Nickname
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value.slice(0, 40));
              if (error) setError('');
            }}
            placeholder="e.g. Jay, Sonali, Alex..."
            maxLength={40}
            className="w-full px-4 py-3 rounded-[12px] bg-[#1F2126] border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-[#E5173F] type-sm transition"
          />
        </div>

        {/* 18+ Confirmation Checkbox */}
        <div className="p-4 rounded-[20px] kahani-card">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isAdult}
              onChange={(e) => {
                setIsAdult(e.target.checked);
                if (error) setError('');
              }}
              className="mt-0.5 w-5 h-5 rounded-md accent-[#E5173F] cursor-pointer"
            />
            <div className="type-xs space-y-0.5">
              <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#E5173F]" />
                I confirm I am 18 or older
              </span>
              <p className="text-zinc-400 leading-relaxed type-xs">
                Kahani AI characters provide safe, supportive adult conversation. Images stay cached on your device.
              </p>
            </div>
          </label>
        </div>

        {/* GENDER CHOICE */}
        <div
          data-testid="profile-setup-gender-section"
          className="p-4 rounded-[20px] kahani-card space-y-2.5"
        >
          <div className="space-y-1">
            <div className="type-sm font-extrabold text-white">Aap kaun ho?</div>
            <p className="type-xs text-zinc-400 leading-snug">
              Isse sirf aapke liye sahi kahaniyaan dikhane ke liye use karte hain. Baad mein Settings mein badal sakte ho.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              data-testid="gender-btn-male"
              onClick={() => {
                setGender('male');
                if (error) setError('');
              }}
              className={`py-2.5 px-3 rounded-[12px] font-bold type-sm border transition cursor-pointer ${
                gender === 'male'
                  ? 'bg-[#E5173F] border-[#E5173F] glow-crimson-btn text-white'
                  : 'bg-zinc-900 border-white/10 text-zinc-200 hover:border-white/20'
              }`}
            >
              Ladka
            </button>

            <button
              type="button"
              data-testid="gender-btn-female"
              onClick={() => {
                setGender('female');
                if (error) setError('');
              }}
              className={`py-2.5 px-3 rounded-[12px] font-bold type-sm border transition cursor-pointer ${
                gender === 'female'
                  ? 'bg-[#E5173F] border-[#E5173F] glow-crimson-btn text-white'
                  : 'bg-zinc-900 border-white/10 text-zinc-200 hover:border-white/20'
              }`}
            >
              Ladki
            </button>
          </div>

          <button
            type="button"
            data-testid="gender-btn-unspecified"
            onClick={() => {
              setGender('unspecified');
              if (error) setError('');
            }}
            className={`w-full py-1.5 px-3 rounded-[12px] type-xs font-semibold border transition cursor-pointer ${
              gender === 'unspecified'
                ? 'bg-zinc-800 border-white/25 text-white'
                : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Batana nahi chahta/chahti
          </button>
        </div>

        {/* Error message */}
        {error && (
          <p className="type-xs text-[#E5173F] font-medium text-center bg-[#E5173F]/10 border border-[#E5173F]/30 py-2 px-3 rounded-[12px]">
            {error}
          </p>
        )}

        {/* Google Sign-In Button */}
        <button
          type="button"
          data-testid="google-signin-btn"
          disabled={isSigningInGoogle}
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-[12px] bg-white hover:bg-zinc-100 text-zinc-900 font-bold type-sm shadow-xl transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          <LogIn className="w-4 h-4 text-[#E5173F]" />
          <span>{isSigningInGoogle ? 'Connecting Google Account...' : 'Sign in with Google'}</span>
        </button>

        {/* Guest Option */}
        <button
          type="submit"
          data-testid="guest-continue-btn"
          className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-semibold type-sm active:scale-[0.98] transition cursor-pointer"
        >
          <span>{uiCopy.letUsStart} (Guest)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Credit Footer */}
      <div className="py-1 text-center z-10 type-xs text-zinc-500">
        Developed by Jayed • 100% Free Forever
      </div>
    </div>
  );
};
