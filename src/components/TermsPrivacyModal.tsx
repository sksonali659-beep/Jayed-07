import React from 'react';
import { X, ShieldCheck, FileText, Lock, Trash2, Mail, ExternalLink, AlertTriangle } from 'lucide-react';
import { purgeAllUserData } from '../storage';

interface TermsPrivacyModalProps {
  initialTab?: 'terms' | 'privacy';
  supportLink?: string;
  onClose: () => void;
  onDataPurged: () => void;
}

export const TermsPrivacyModal: React.FC<TermsPrivacyModalProps> = ({
  initialTab = 'privacy',
  supportLink,
  onClose,
  onDataPurged,
}) => {
  const [activeTab, setActiveTab] = React.useState<'terms' | 'privacy'>(initialTab);
  const supportEmail = (supportLink || 'mailto:support@kahaniai.app')
    .replace(/^mailto:/i, '')
    .split('?')[0]
    .trim() || 'support@kahaniai.app';

  const handlePurge = () => {
    if (
      window.confirm(
        'Are you sure you want to delete all your data and local account? This permanently erases all chats, creations, coins, streaks, and settings from this device.'
      )
    ) {
      purgeAllUserData();
      onDataPurged();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn select-none text-white">
      <div className="w-full max-w-lg max-h-[92vh] bg-[#141424] border border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-[#16162a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center border border-teal-500/30">
              {activeTab === 'privacy' ? <Lock className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-sm text-white font-['Outfit']">
                {activeTab === 'privacy' ? 'Privacy Policy & DPDP Act' : 'Terms & Community Guidelines'}
              </h3>
              <p className="text-[10px] text-zinc-400">Compliant with Indian Digital Data Protection (DPDP) Act 2023</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-zinc-800 text-zinc-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-zinc-800 bg-zinc-900/60 p-1">
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'privacy'
                ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-zinc-950 shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" /> Privacy & DPDP Act
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
              activeTab === 'terms'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Terms of Service
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs text-zinc-300 leading-relaxed no-scrollbar">
          {activeTab === 'privacy' ? (
            <div className="space-y-4 animate-fadeIn">
              <div className="p-3.5 rounded-2xl bg-teal-950/30 border border-teal-500/30 text-teal-200 space-y-1">
                <div className="flex items-center gap-2 font-bold text-xs text-white">
                  <ShieldCheck className="w-4 h-4 text-teal-400" />
                  <span>Digital Personal Data Protection (DPDP) Act, 2023 Notice</span>
                </div>
                <p className="text-[11px] text-teal-200/90">
                  Kahani AI is designed with privacy-by-default architecture in India. We believe your storytelling, thoughts, and conversations are strictly private.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">1. What Data We Save</h4>
                <p className="text-zinc-400">
                  We only store the minimal information necessary to deliver character conversations and interactive stories:
                </p>
                <ul className="list-disc list-inside space-y-1 mt-1 text-zinc-300 pl-1">
                  <li>Your chosen nickname and avatar emoji</li>
                  <li>Your preferred dialogue language (e.g. Bengali, Banglish, Hinglish)</li>
                  <li>Conversation histories and messages with characters</li>
                  <li>Custom characters and stories you create in Studio</li>
                  <li>Game streaks, quiz scores, and fun free coins</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">2. Where Data Is Stored & Used</h4>
                <p className="text-zinc-300 mb-1">
                  Your chat text is processed by <strong>Google Gemini</strong> to create replies, and your chats are stored on your phone.
                </p>
                <p className="text-zinc-400">
                  All your data is saved <strong>directly on your own device</strong> (in browser LocalStorage). It is used solely to run the app features you interact with.
                </p>
                <p className="text-teal-300 font-semibold mt-1.5" data-testid="privacy-gender-sentence">
                  Aapka 'Ladka/Ladki' ka jawab sirf kahaniyaan chunne ke liye hai. Aap ise kabhi bhi badal ya hata sakte ho.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">3. We Never Sell Your Data</h4>
                <p className="text-zinc-400">
                  Your data is <strong>never sold, rented, monetized, or shared</strong> with data brokers or marketing advertisers.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">4. Right to Erasure (Delete Anytime)</h4>
                <p className="text-zinc-400">
                  Under India's DPDP Act, you have absolute ownership over your personal data. You can completely wipe your account and all data at any time with one click below.
                </p>
                <button
                  onClick={handlePurge}
                  className="mt-2 px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete My Account & Wipe All Data
                </button>
              </div>

              <div className="pt-2 border-t border-zinc-800">
                <h4 className="font-bold text-white text-xs mb-1">5. Grievance & Support Contact</h4>
                <p className="text-zinc-400">
                  For privacy queries or grievance redressal under Indian regulations, reach out to our team:
                </p>
                <div className="mt-1 flex items-center gap-2 text-teal-300 font-semibold text-xs">
                  <Mail className="w-3.5 h-3.5" /> {supportEmail} • Grievance Officer: Jayed (West Bengal, India)
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-fadeIn">
              <div className="p-3.5 rounded-2xl bg-purple-950/30 border border-purple-500/30 text-purple-200 space-y-1">
                <h4 className="font-bold text-xs text-white">Community & Safety Guidelines</h4>
                <p className="text-[11px] text-purple-200/90">
                  Kahani AI is a warm, empathetic, and culturally rich storytelling haven. Please help keep it safe for everyone.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">1. Age Requirement & 18+ Confirmation</h4>
                <p className="text-zinc-400">
                  Users under 18 must use the app under parental or guardian guidance. Roleplay involving adult themes requires explicit 18+ confirmation in Settings.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">2. Strictly Prohibited Content</h4>
                <ul className="list-disc list-inside space-y-1 text-zinc-300 pl-1">
                  <li>No hate speech, threats, harassment, or defamation.</li>
                  <li>No phone numbers, physical addresses, or private financial details.</li>
                  <li>No impersonation of living private persons or non-consensual likenesses.</li>
                  <li>Zero tolerance for child exploitation, self-harm encouragement, or explicit violence.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">3. AI Character Disclaimer</h4>
                <p className="text-zinc-400">
                  All characters are simulated AI personas for entertainment and creative storytelling. They are not licensed medical, legal, or psychiatric advisors. In emergencies in India, call <strong>112</strong> or Tele-MANAS at <strong>14416</strong>.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-white text-xs mb-1">4. 100% Free Service</h4>
                <p className="text-zinc-400">
                  All characters, game modes, and studio features are 100% free with no hidden charges, paywalls, or real-money transactions. Coins are purely for fun.
                </p>
              </div>

              <div className="pt-2 border-t border-zinc-800 text-[11px] text-zinc-500">
                Terms last updated: 2026 • Made with love in West Bengal, India by Jayed
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#16162a] border-t border-zinc-800 flex items-center justify-between text-xs">
          <span className="text-zinc-500 text-[11px]">Developed by Jayed</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 text-zinc-950 font-bold active:scale-95 transition"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
