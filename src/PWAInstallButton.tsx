import React, { useState } from 'react';
import { usePWAInstall } from './usePWAInstall';
import { Download, Share, X } from 'lucide-react';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center gap-1.5 font-medium rounded-[12px] transition shadow-sm bg-[#E5173F] glow-crimson-btn text-white hover:bg-[#c91235] active:scale-95 ${
          compact ? 'px-2.5 py-1 type-xs' : 'px-3.5 py-2 type-sm'
        }`}
        title="Install Kahani AI to home screen"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-1.5 font-medium rounded-[12px] transition border border-white/15 text-zinc-200 hover:bg-zinc-800 ${
            compact ? 'px-2.5 py-1 type-xs' : 'px-3.5 py-2 type-sm'
          }`}
          title="Install on iOS Safari"
        >
          <Share className="w-3.5 h-3.5 text-[#E5173F]" />
          <span>Add to Home</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-[20px] kahani-card p-6 text-white">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h3 className="type-base font-semibold font-brand-serif text-zinc-100 flex items-center gap-2">
                  <span className="p-1.5 rounded-[12px] bg-[#E5173F]/20 text-[#E5173F]">
                    <Share className="w-4 h-4" />
                  </span>
                  Install on iPhone / iPad
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-[12px] text-zinc-400 hover:text-white hover:bg-zinc-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 space-y-3 type-sm text-zinc-300">
                <div className="flex items-start gap-3 p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                  <span className="flex-shrink-0 w-6 h-6 rounded-[12px] bg-[#E5173F] text-white font-bold type-xs flex items-center justify-center">
                    1
                  </span>
                  <p>
                    Tap the <strong>Share</strong> button <Share className="inline w-3.5 h-3.5 text-[#E5173F] mx-1" /> at the bottom of Safari.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-[12px] bg-zinc-900 border border-white/10">
                  <span className="flex-shrink-0 w-6 h-6 rounded-[12px] bg-zinc-800 text-white font-bold type-xs flex items-center justify-center">
                    2
                  </span>
                  <p>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-[12px] bg-[#E5173F] glow-crimson-btn py-2.5 type-sm font-semibold text-white active:scale-95 transition"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
