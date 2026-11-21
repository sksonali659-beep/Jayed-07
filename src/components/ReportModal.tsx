import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';
import { saveReport, getStoredProfile } from '../storage';
import { auth, submitReportToFirestore } from '../firebase';
import { sanitizeReportReason } from '../utils/security';

interface ReportModalProps {
  targetType: 'character' | 'message';
  targetId: string;
  targetName?: string;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  targetType,
  targetId,
  targetName,
  onClose,
}) => {
  const [selectedReason, setSelectedReason] = useState('Inappropriate or explicit content');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const REASONS = [
    'Inappropriate or explicit content',
    'Harassment, hate speech or threats',
    'Self-harm or dangerous advice',
    'Impersonation or misinformation',
    'Spam or misleading metadata',
    'Other safety concern',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeReason = sanitizeReportReason(selectedReason);
    const safeDetails = sanitizeReportReason(details);
    saveReport({
      targetType,
      targetId,
      targetName,
      reason: safeReason,
      details: safeDetails,
      timestamp: Date.now(),
    });
    if (auth.currentUser) {
      const profile = getStoredProfile();
      submitReportToFirestore({
        user: auth.currentUser,
        reporterName: profile.name || auth.currentUser.displayName || 'User',
        targetType,
        characterId: targetId,
        characterName: targetName || targetId,
        reason: safeReason,
        details: safeDetails,
      }).catch(() => {});
    }
    setSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md rounded-3xl bg-[#141422] border border-zinc-800 p-6 shadow-2xl relative text-white">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto text-2xl">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold">Report Received</h3>
            <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
              Thank you for keeping Kahani AI safe. Our moderation team has logged this report and
              will review the content immediately.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base">
                  Report {targetType === 'character' ? 'Character' : 'Message'}
                </h3>
                {targetName && (
                  <p className="text-xs text-zinc-400 truncate max-w-[240px]">
                    {targetName}
                  </p>
                )}
              </div>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Please tell us why you are reporting this. We take safety, respect, and emotional
              wellbeing very seriously.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300">Reason</label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
                {REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                      selectedReason === reason
                        ? 'bg-rose-500/10 border-rose-500/50 text-rose-200'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reportReason"
                      checked={selectedReason === reason}
                      onChange={() => setSelectedReason(reason)}
                      className="accent-rose-500"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Additional Details (Optional)
              </label>
              <textarea
                value={details}
                maxLength={500}
                onChange={(e) => setDetails(e.target.value.slice(0, 500))}
                rows={2}
                placeholder="Help us understand the context..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:opacity-95 text-xs font-semibold text-white shadow-lg transition active:scale-95"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
