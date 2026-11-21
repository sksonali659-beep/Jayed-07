import React, { useState, useEffect, useRef } from 'react';
import {
  AppLanguage,
  Character,
  ChatMessage,
  UserProfile,
  resolveCharacterDefaultLanguage,
  getLocalizedCharacterGreeting,
} from '../types';
import {
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';
import { resolveCharacterNames } from '../utils/characterNames';
import { secureApiFetch } from '../aiClient';

interface VoiceCallModalProps {
  character: Character;
  profile: UserProfile;
  sceneName: string;
  storyLanguage?: AppLanguage;
  onHangUp: (callMessages: ChatMessage[]) => void;
  onOpenCrisisModal: () => void;
}

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  character,
  profile,
  sceneName,
  storyLanguage,
  onHangUp,
  onOpenCrisisModal,
}) => {
  const activeCallLang: AppLanguage = storyLanguage || resolveCharacterDefaultLanguage(character);
  const displayName = resolveCharacterNames(character).displayName;
  const initialGreeting = getLocalizedCharacterGreeting(character, profile.name, activeCallLang).dialogue;

  const [callState, setCallState] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState('');
  const [lastAiReply, setLastAiReply] = useState(initialGreeting);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(profile.speechRate || 1.0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const callMessagesRef = useRef<ChatMessage[]>([
    {
      id: `call-init-${Date.now()}`,
      sender: 'character',
      text: initialGreeting,
      timestamp: Date.now(),
    },
  ]);

  const recognitionRef = useRef<any>(null);

  // Timer for call duration
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Initial welcome speech when call opens
  useEffect(() => {
    const timeout = setTimeout(() => {
      speakAloud(initialGreeting);
    }, 400);

    return () => {
      clearTimeout(timeout);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  // Format call duration MM:SS
  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Select optimal voice for language
  // bn-IN for Bengali and Banglish, hi-IN for Hindi and Hinglish, en-IN for English.
  const getBestVoice = (lang: string) => {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();

    if (lang === 'Bengali' || lang === 'Banglish') {
      const bnVoice =
        voices.find((v) => v.lang.toLowerCase() === 'bn-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
      if (bnVoice) {
        setVoiceNotice(null);
        return bnVoice;
      }
      setVoiceNotice('This voice is not available on this phone');
      return null;
    }

    if (lang === 'Hindi' || lang === 'Hinglish') {
      const hiVoice =
        voices.find((v) => v.lang.toLowerCase() === 'hi-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
      if (hiVoice) {
        setVoiceNotice(null);
        return hiVoice;
      }
      setVoiceNotice('This voice is not available on this phone');
      return null;
    }

    // English
    const enVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase() === 'en-us') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoice) {
      setVoiceNotice(null);
      return enVoice;
    }
    setVoiceNotice('This voice is not available on this phone');
    return null;
  };

  // Speak AI reply aloud
  const speakAloud = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setCallState('idle');
      return;
    }

    window.speechSynthesis.cancel();
    setCallState('speaking');

    const cleanText = text.replace(/[*_#]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = speechRate;

    const matchedVoice = getBestVoice(activeCallLang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    if (activeCallLang === 'Bengali' || activeCallLang === 'Banglish') {
      utterance.lang = 'bn-IN';
    } else if (activeCallLang === 'Hindi' || activeCallLang === 'Hinglish') {
      utterance.lang = 'hi-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.onend = () => {
      setCallState('idle');
    };
    utterance.onerror = () => {
      setCallState('idle');
    };

    window.speechSynthesis.speak(utterance);
  };

  // Start Speech Recognition (Tap to Speak)
  const startListening = () => {
    if (isMuted) return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage('Speech recognition is not supported in this browser. Try Chrome/Edge.');
      return;
    }

    // Stop speaking if AI is talking
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.continuous = false;
      recognition.interimResults = true;

      if (activeCallLang === 'Bengali' || activeCallLang === 'Banglish') {
        recognition.lang = 'bn-IN';
      } else if (activeCallLang === 'Hindi' || activeCallLang === 'Hinglish') {
        recognition.lang = 'hi-IN';
      } else {
        recognition.lang = 'en-IN';
      }

      recognition.onstart = () => {
        setCallState('listening');
        setTranscript('');
        setErrorMessage(null);
      };

      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
      };

      recognition.onerror = (event: any) => {
        if (event.error !== 'no-speech') {
          setErrorMessage('Could not hear clearly. Please check your microphone permission.');
        }
        setCallState('idle');
      };

      recognition.onend = () => {
        if (transcript.trim()) {
          processVoiceInput(transcript.trim());
        } else {
          setCallState('idle');
        }
      };

      recognition.start();
    } catch {
      setErrorMessage('Could not access microphone.');
      setCallState('idle');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
  };

  // Process User Voice & Query Gemini
  const processVoiceInput = async (userText: string) => {
    const userMsg: ChatMessage = {
      id: `call-usr-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: Date.now(),
    };

    callMessagesRef.current.push(userMsg);
    setCallState('thinking');

    try {
      const res = await secureApiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          character,
          messages: callMessagesRef.current,
          userName: profile.name || 'Bondhu',
          userMood: profile.currentMood || 'Happy',
          scene: { name: sceneName, description: 'Live audio call' },
          language: activeCallLang,
          mode: 'chat',
        }),
      });

      const data = await res.json();
      const replyText = data.dialogue || data.reply || initialGreeting;

      const botMsg: ChatMessage = {
        id: `call-bot-${Date.now()}`,
        sender: 'character',
        text: replyText,
        narration: data.narration,
        dialogue: data.dialogue || replyText,
        timestamp: Date.now(),
        isSafetyAlert: !!data.isSafetyAlert,
      };

      callMessagesRef.current.push(botMsg);
      setLastAiReply(replyText);

      if (data.isSafetyAlert) {
        onOpenCrisisModal();
      }

      speakAloud(replyText);
    } catch (e) {
      setLastAiReply(initialGreeting);
      speakAloud(initialGreeting);
    }
  };

  const handleOrbClick = () => {
    if (callState === 'listening') {
      stopListening();
    } else if (callState === 'speaking') {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setCallState('idle');
    } else {
      startListening();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 bg-[#0B0B14] text-white select-none overflow-hidden font-['Noto_Sans_Bengali']">
      {/* Background Ambience */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full opacity-30 blur-[90px] pointer-events-none transition-all duration-700"
        style={{
          backgroundColor:
            callState === 'listening'
              ? '#06B6D4'
              : callState === 'speaking'
              ? character.accentColor
              : callState === 'thinking'
              ? '#EC4899'
              : '#8B5CF6',
        }}
      />

      {/* Top Bar */}
      <div className="w-full max-w-md flex flex-col items-center z-10 space-y-1 pt-2">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/80 border border-zinc-800 text-[11px] text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live Call • {formatDuration(callDuration)}</span>
        </div>

        <div className="text-center pt-2">
          <h2 className="text-xl font-bold font-['Outfit']">{displayName}</h2>
          <p className="text-[11px] text-zinc-400">AI character. Not a real person.</p>
        </div>

        {/* Small message if no Bengali voice is available on phone (Requirement 5) */}
        {voiceNotice && (
          <div className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-[10px] text-amber-300 flex items-center gap-1.5 animate-fadeIn">
            <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
            <span>{voiceNotice}</span>
          </div>
        )}
      </div>

      {/* Center Interactive Orb */}
      <div className="flex flex-col items-center justify-center z-10 my-auto space-y-6">
        <div className="relative flex items-center justify-center cursor-pointer" onClick={handleOrbClick}>
          {/* Outer Pulsing Waveform Rings */}
          {callState === 'listening' && (
            <>
              <div className="absolute w-64 h-64 rounded-full border-2 border-teal-400/40 animate-ping" />
              <div className="absolute w-72 h-72 rounded-full border border-teal-500/20 animate-pulse" />
            </>
          )}

          {callState === 'speaking' && (
            <>
              <div className="absolute w-64 h-64 rounded-full border-2 border-purple-500/40 animate-pulse" />
              <div className="absolute w-80 h-80 rounded-full border border-teal-400/30 animate-ping" style={{ animationDuration: '2.5s' }} />
            </>
          )}

          {/* Core Orb */}
          <div
            className={`w-44 h-44 rounded-full shadow-2xl flex items-center justify-center transition-all duration-500 ${
              callState === 'listening'
                ? 'scale-110 shadow-teal-500/50'
                : callState === 'speaking'
                ? 'scale-105 shadow-purple-500/50'
                : 'scale-100 hover:scale-105'
            }`}
            style={{
              background:
                callState === 'listening'
                  ? 'radial-gradient(circle at 35% 35%, #67e8f9, #0891b2, #0e7490)'
                  : callState === 'speaking'
                  ? `radial-gradient(circle at 35% 35%, #c084fc, ${character.accentColor}, #4c1d95)`
                  : callState === 'thinking'
                  ? 'radial-gradient(circle at 35% 35%, #f472b6, #db2777, #831843)'
                  : 'radial-gradient(circle at 35% 35%, #a855f7, #6366f1, #1e1b4b)',
            }}
          >
            <div className="text-5xl filter drop-shadow-lg select-none">
              {character.avatarEmoji}
            </div>
          </div>
        </div>

        {/* State Label & Subtitle */}
        <div className="text-center space-y-1">
          <p className="text-sm font-semibold tracking-wide text-zinc-200">
            {callState === 'listening' && 'Listening to you... (bn-IN)'}
            {callState === 'thinking' && 'Thinking...'}
            {callState === 'speaking' && `${displayName} is speaking...`}
            {callState === 'idle' && 'Tap the orb to speak'}
          </p>
          <p className="text-xs text-zinc-400">
            {callState === 'idle'
              ? 'Speak in Bengali (বাংলা), Banglish, English, or Hindi'
              : 'Tap orb anytime to interrupt or pause'}
          </p>
        </div>

        {/* Live Audio Transcript Preview */}
        <div className="w-full max-w-sm px-4 py-3 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 backdrop-blur-md text-xs text-zinc-300 min-h-[58px] flex items-center justify-center text-center">
          {transcript ? (
            <p className="text-teal-300 italic line-clamp-2">"{transcript}"</p>
          ) : (
            <p className="text-zinc-400 line-clamp-2 italic">"{lastAiReply}"</p>
          )}
        </div>

        {errorMessage && (
          <div className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-950/40 border border-amber-800/40 px-3 py-1.5 rounded-xl">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Bottom Control Actions */}
      <div className="w-full max-w-xs flex items-center justify-around z-10 pb-4">
        {/* Mute / Unmute */}
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`w-12 h-12 rounded-full border flex items-center justify-center transition active:scale-90 ${
            isMuted
              ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
              : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:text-white'
          }`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {/* Big Red Hang Up Button */}
        <button
          onClick={() => onHangUp(callMessagesRef.current)}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:opacity-95 text-white flex items-center justify-center shadow-xl shadow-rose-950/50 active:scale-95 transition"
          title="Hang Up"
        >
          <PhoneOff className="w-7 h-7" />
        </button>

        {/* Speed Toggle */}
        <button
          onClick={() => {
            const speeds = [0.8, 1.0, 1.2, 1.5];
            const nextIdx = (speeds.indexOf(speechRate) + 1) % speeds.length;
            setSpeechRate(speeds[nextIdx]);
          }}
          className="w-12 h-12 rounded-full bg-zinc-800/80 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center text-xs font-bold transition active:scale-90"
          title="Voice Speed"
        >
          {speechRate}x
        </button>
      </div>
    </div>
  );
};
