import React from 'react';
import { ShieldCheck, FileText, Lock, Mail, LifeBuoy, ArrowLeft, HelpCircle } from 'lucide-react';
import { RemoteAppConfig } from '../firebase';
import { PublicPageType, extractSupportContactFromConfig } from '../utils/twaSupport';

interface PublicLegalSupportPageProps {
  page: PublicPageType;
  remoteConfig: RemoteAppConfig;
  onNavigate: (path: string) => void;
}

export const PublicLegalSupportPage: React.FC<PublicLegalSupportPageProps> = ({
  page,
  remoteConfig,
  onNavigate,
}) => {
  const { email: supportEmail, href: supportHref } = extractSupportContactFromConfig(
    remoteConfig.supportLink
  );

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div
      data-testid={`public-page-${page}`}
      className="min-h-[100dvh] w-full bg-[#0B0B0B] text-white font-sans px-4 py-6 sm:py-10"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Kahani AI"
              className="w-10 h-10 rounded-xl object-contain"
            />
            <div>
              <h1 className="text-lg font-bold text-white font-['Outfit']">
                {page === 'privacy'
                  ? 'Privacy Policy & DPDP Act'
                  : page === 'terms'
                  ? 'Terms of Service & Community Guidelines'
                  : 'Support & Helpdesk'}
              </h1>
              <p className="text-xs text-zinc-400">
                Kahani AI • Every story has a friend • Developed by Jayed
              </p>
            </div>
          </div>

          <a
            href="/"
            data-testid="public-page-back-home"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Open App</span>
          </a>
        </header>

        {/* Navigation Links between /privacy, /terms, /support */}
        <nav aria-label="Public legal and support pages" className="flex items-center gap-2">
          <a
            href="/privacy"
            onClick={(e) => handleLinkClick(e, '/privacy')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              page === 'privacy'
                ? 'bg-teal-500 text-zinc-950'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </a>
          <a
            href="/terms"
            onClick={(e) => handleLinkClick(e, '/terms')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              page === 'terms'
                ? 'bg-purple-500 text-white'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Service</span>
          </a>
          <a
            href="/support"
            onClick={(e) => handleLinkClick(e, '/support')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              page === 'support'
                ? 'bg-[#E5173F] text-white'
                : 'bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800'
            }`}
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Support</span>
          </a>
        </nav>

        {/* Page Body */}
        {page === 'privacy' && (
          <main className="rounded-3xl bg-[#141424] border border-zinc-800 p-5 sm:p-6 space-y-5 text-sm text-zinc-300 leading-relaxed">
            <div className="p-4 rounded-2xl bg-teal-950/30 border border-teal-500/30 text-teal-200 space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-white">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>Digital Personal Data Protection (DPDP) Act, 2023 Notice</span>
              </div>
              <p className="text-xs text-teal-200/90">
                Kahani AI is designed with privacy-by-default architecture in India. We believe your storytelling, thoughts, and conversations are strictly private.
              </p>
            </div>

            <section className="space-y-1.5">
              <h2 className="font-bold text-white text-sm">1. What Data We Save</h2>
              <p className="text-zinc-400 text-xs">
                We only store the minimal information necessary to deliver character conversations and interactive stories:
              </p>
              <ul className="list-disc list-inside space-y-1 text-zinc-300 text-xs pl-1">
                <li>Your chosen nickname and avatar emoji</li>
                <li>Your preferred dialogue language (e.g. Bengali, Banglish, Hinglish)</li>
                <li>Conversation histories and messages with characters</li>
                <li>Custom characters and stories you create in Studio</li>
                <li>Game streaks, quiz scores, and fun free coins</li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-bold text-white text-sm">
                2. Where Data Is Stored & How AI Replies Work
              </h2>
              <p className="text-zinc-300 text-xs" data-testid="privacy-gemini-local-disclosure">
                Your chat text is processed by <strong>Google Gemini</strong> to create replies, and your chats are stored on your phone (directly on your own device in browser LocalStorage and IndexedDB).
              </p>
              <p className="text-zinc-400 text-xs">
                All your data is saved <strong>directly on your own device</strong> (in browser LocalStorage). It is used solely to run the app features you interact with.
              </p>
              <p className="text-teal-300 font-semibold text-xs" data-testid="privacy-gender-sentence">
                Aapka 'Ladka/Ladki' ka jawab sirf kahaniyaan chunne ke liye hai. Aap ise kabhi bhi badal ya hata sakte ho.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-bold text-white text-sm">3. We Never Sell Your Data</h2>
              <p className="text-zinc-400 text-xs">
                Your data is <strong>never sold, rented, monetized, or shared</strong> with data brokers or marketing advertisers.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-bold text-white text-sm">4. Right to Erasure (Delete Anytime)</h2>
              <p className="text-zinc-400 text-xs">
                Under India's DPDP Act, you have absolute ownership over your personal data. You can completely wipe your account and all data at any time from Settings ("Delete all my data") or download your data as JSON ("Download my data").
              </p>
            </section>

            <section className="pt-3 border-t border-zinc-800 space-y-1.5">
              <h2 className="font-bold text-white text-sm">5. Grievance & Support Contact</h2>
              <p className="text-zinc-400 text-xs">
                For privacy queries or grievance redressal under Indian regulations, reach out to our team:
              </p>
              <div className="flex items-center gap-2 text-teal-300 font-semibold text-xs">
                <Mail className="w-3.5 h-3.5" />
                <a
                  href={supportHref}
                  data-testid="public-privacy-support-email"
                  className="underline hover:text-teal-200"
                >
                  {supportEmail}
                </a>
                <span>• Grievance Officer: Jayed (West Bengal, India)</span>
              </div>
            </section>
          </main>
        )}

        {page === 'terms' && (
          <main className="rounded-3xl bg-[#141424] border border-zinc-800 p-5 sm:p-6 space-y-5 text-sm text-zinc-300 leading-relaxed">
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 text-purple-200 space-y-1">
              <h2 className="font-bold text-sm text-white">Community & Safety Guidelines</h2>
              <p className="text-xs text-purple-200/90">
                Kahani AI is a warm, empathetic, and culturally rich storytelling haven. Please help keep it safe for everyone.
              </p>
            </div>

            <section className="space-y-1.5">
              <h3 className="font-bold text-white text-sm">1. Age Requirement & 18+ Confirmation</h3>
              <p className="text-zinc-400 text-xs">
                Users under 18 must use the app under parental or guardian guidance. Roleplay involving adult themes requires explicit 18+ confirmation in Settings.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="font-bold text-white text-sm">2. Strictly Prohibited Content</h3>
              <ul className="list-disc list-inside space-y-1 text-zinc-300 text-xs pl-1">
                <li>No hate speech, threats, harassment, or defamation.</li>
                <li>No phone numbers, physical addresses, or private financial details.</li>
                <li>No impersonation of living private persons or non-consensual likenesses.</li>
                <li>Zero tolerance for child exploitation, self-harm encouragement, or explicit violence.</li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h3 className="font-bold text-white text-sm">3. AI Character Disclaimer</h3>
              <p className="text-zinc-400 text-xs">
                All characters are simulated AI personas for entertainment and creative storytelling. They are not licensed medical, legal, or psychiatric advisors. In emergencies in India, call <strong>112</strong> or Tele-MANAS at <strong>14416</strong>.
              </p>
            </section>

            <section className="space-y-1.5">
              <h3 className="font-bold text-white text-sm">4. 100% Free Service</h3>
              <p className="text-zinc-400 text-xs">
                All characters, game modes, and studio features are 100% free with no hidden charges, paywalls, or real-money transactions. Coins are purely for fun.
              </p>
            </section>

            <section className="pt-3 border-t border-zinc-800 space-y-1.5">
              <h3 className="font-bold text-white text-sm">5. Support Contact</h3>
              <div className="flex items-center gap-2 text-teal-300 font-semibold text-xs">
                <Mail className="w-3.5 h-3.5" />
                <a
                  href={supportHref}
                  data-testid="public-terms-support-email"
                  className="underline hover:text-teal-200"
                >
                  {supportEmail}
                </a>
              </div>
              <p className="text-xs text-zinc-500 pt-1">
                Terms last updated: 2026 • Made with love in West Bengal, India by Jayed
              </p>
            </section>
          </main>
        )}

        {page === 'support' && (
          <main className="rounded-3xl bg-[#141424] border border-zinc-800 p-5 sm:p-6 space-y-5 text-sm text-zinc-300 leading-relaxed">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E5173F]/15 border border-[#E5173F]/30 flex items-center justify-center text-[#E5173F]">
                <LifeBuoy className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Support & Helpdesk</h2>
                <p className="text-xs text-zinc-400">We are here to assist you anytime</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-zinc-300 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
              <p>
                Have a question, feedback, or need help with custom characters? Contact our support desk directly:
              </p>
              <div
                data-testid="public-support-email"
                className="p-3 rounded-xl bg-black/60 border border-zinc-800 text-amber-300 font-mono text-center font-bold text-sm"
              >
                {supportEmail}
              </div>
              <a
                href={supportHref}
                className="w-full py-3 rounded-xl bg-[#E5173F] hover:bg-[#c91235] text-white font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <Mail className="w-4 h-4" />
                <span>Contact Support ({supportEmail})</span>
              </a>
            </div>

            <section className="space-y-2.5 pt-2 border-t border-zinc-800">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <HelpCircle className="w-4 h-4 text-teal-400" />
                <span>Frequently Asked Questions</span>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                  <h3 className="font-bold text-white">How do daily streaks work?</h3>
                  <p className="text-zinc-400">
                    Log in once every day (Asia/Kolkata IST) to keep your streak burning! Each day awards increasing free coins from Day 1 (10 coins) to Day 7 (100 coins).
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                  <h3 className="font-bold text-white">How do coins work? Are they really 100% free?</h3>
                  <p className="text-zinc-400">
                    Yes, 100% free forever! Coins are purely for fun, game duels, and celebration animations.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                  <h3 className="font-bold text-white">How do I create my own character in Studio?</h3>
                  <p className="text-zinc-400">
                    Head to the Studio tab and tap "+ Create Character" to open the 5-step character wizard with Magic Fill and Test Chat.
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                  <h3 className="font-bold text-white">Emergency & Mental Health Support (India)</h3>
                  <p className="text-zinc-400">
                    In an emergency call <strong>112</strong>. For 24/7 free mental health support in India, call Tele-MANAS at <strong>14416</strong>.
                  </p>
                </div>
              </div>
            </section>
          </main>
        )}

        <footer className="text-center text-xs text-zinc-500 pt-2">
          Made with love in West Bengal, India by Jayed • Developed by Jayed
        </footer>
      </div>
    </div>
  );
};
