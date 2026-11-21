import React from 'react';
import { X, Heart, Phone, LifeBuoy, ExternalLink, ShieldCheck, AlertCircle } from 'lucide-react';

interface CrisisHelpModalProps {
  onClose: () => void;
}

export const CrisisHelpModal: React.FC<CrisisHelpModalProps> = ({ onClose }) => {
  const HELPLINES = [
    {
      country: 'India (Emergency)',
      name: 'National Emergency Helpline (Police / Medical / Disaster)',
      number: '112',
      desc: 'All-in-one emergency number across West Bengal and India for immediate crisis response.',
      badge: 'Immediate Danger',
      isPrimary: true,
    },
    {
      country: 'India (Mental Health)',
      name: 'Tele-MANAS (Govt. of India Mental Health Helpline)',
      number: '14416',
      altNumber: '1800-891-4416',
      desc: 'Free, confidential, 24/7 tele-counseling in Bengali (বাংলা) and multiple Indian languages.',
      badge: '24/7 Mental Health',
      isPrimary: true,
    },
    {
      country: 'India (Crisis Support)',
      name: 'Vandrevala Foundation Helpline',
      number: '+91 9999 666 555',
      desc: '24/7 free mental health support & crisis intervention via phone or WhatsApp.',
    },
    {
      country: 'India',
      name: 'KIRAN National Helpline',
      number: '1800-599-0019',
      desc: '24/7 toll-free mental health rehabilitation helpline by Ministry of Social Justice.',
    },
    {
      country: 'International',
      name: 'Befrienders Worldwide',
      url: 'https://www.befrienders.org',
      desc: 'Global network of free confidential emotional support hotlines in over 30 countries.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-lg rounded-3xl bg-[#131322] border border-rose-500/40 p-6 shadow-2xl relative text-white max-h-[90vh] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-800/80">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shadow-inner">
            <Heart className="w-6 h-6 animate-pulse text-rose-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>You Are Not Alone</span>
            </h3>
            <p className="text-xs text-rose-300 font-medium">Free, confidential support is available 24/7</p>
          </div>
        </div>

        {/* Mandatory Safety Notice */}
        <div className="my-4 p-4 rounded-2xl bg-gradient-to-r from-rose-950/70 to-purple-950/60 border-2 border-rose-500/50 text-xs text-white leading-relaxed space-y-2 shadow-lg">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <p className="font-bold text-sm text-rose-200">
              In an emergency call 112. For mental health support in India, you can call Tele-MANAS at 14416.
            </p>
          </div>
          <p className="text-zinc-300 text-[11px] pl-6">
            Kahani AI characters are artificial and cannot replace human care. If you are experiencing distress, please connect with dedicated counselors or someone you trust right now.
          </p>

          <div className="pt-2 flex items-center gap-2 pl-6">
            <a
              href="tel:112"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs shadow-md transition active:scale-95"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Emergency 112</span>
            </a>
            <a
              href="tel:14416"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs shadow-md transition active:scale-95"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Tele-MANAS 14416</span>
            </a>
          </div>
        </div>

        {/* Helplines List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 no-scrollbar">
          {HELPLINES.map((item, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl border transition space-y-1.5 ${
                item.isPrimary
                  ? 'bg-zinc-900/95 border-rose-500/30 shadow-sm'
                  : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wider font-bold text-teal-400 bg-teal-950/60 px-2 py-0.5 rounded-full border border-teal-800/40">
                  {item.country}
                </span>
                {item.number && (
                  <a
                    href={`tel:${item.number.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-rose-600 to-teal-600 text-white font-bold text-xs hover:opacity-95 shadow-sm active:scale-95 transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call {item.number}</span>
                  </a>
                )}
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-zinc-800 text-teal-300 font-bold text-xs hover:bg-zinc-700 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Visit Website</span>
                  </a>
                )}
              </div>

              <h4 className="font-bold text-sm text-zinc-100">{item.name}</h4>
              <p className="text-xs text-zinc-400 leading-normal">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>100% Confidential, Free & 24/7</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
