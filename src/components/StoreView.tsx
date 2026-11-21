import React, { useState, useEffect } from 'react';
import {
  claimDailyMission,
  claimDailyStreak,
  getDailyMissions,
  getDailyStreakInfo,
  getStoredProgress,
  restoreBrokenStreak,
  STREAK_REWARDS,
  addXPAndCoins,
  getProfile,
} from '../storage';
import { ALL_BADGES } from '../badges';
import { playCoinSound, playSuccessSound } from '../soundEngine';
import { triggerConfetti } from '../utils/confetti';
import { SpinWheelCanvas } from './SpinWheelCanvas';
import { WalletHistoryModal } from './WalletHistoryModal';
import {
  Sparkles,
  Award,
  Gift,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Copy,
  ExternalLink,
  Receipt,
  FileCheck,
  Crown,
  LogIn,
} from 'lucide-react';
import {
  RemoteAppConfig,
  DEFAULT_REMOTE_APP_CONFIG,
  PaymentRecord,
  SubscriptionPlan,
  FirestoreUserRecord,
  isValidUtrNumber,
  generatePaymentCode,
  isMobilePhoneDevice,
  CANONICAL_UPI_SAFETY_TEXT,
  getUpiSafetyText,
  buildUpiIntentUri,
  checkPaymentSubmissionLimits,
  getLastPaymentSubmitTimestamp,
  submitUtrPaymentToFirestore,
  getFriendlyFirebaseError,
  getFriendlyPaymentError,
  isPremiumActive,
  formatDateTimeIST,
  FirebaseUser,
} from '../firebase';
import { KahaniCoinIcon, StreakFlameIcon, BadgeLineIcon } from './DesignIcons';
import { EmptyBadgesIllustration, EmptyStreakIllustration } from './EmptyStateIllustrations';
import { getStreakDayCopy, getUiCopy } from '../utils/microcopy';
import { triggerCoinFly } from '../utils/microInteractions';

interface StoreViewProps {
  onRefreshProfile: () => void;
  onOpenStreak?: () => void;
  remoteConfig?: RemoteAppConfig;
  firebaseUser?: FirebaseUser | null;
  firestoreUser?: FirestoreUserRecord | null;
  userName?: string;
  payments?: PaymentRecord[];
  onSignInWithGoogle?: () => Promise<void>;
}

export const StoreView: React.FC<StoreViewProps> = ({
  onRefreshProfile,
  onOpenStreak,
  remoteConfig = DEFAULT_REMOTE_APP_CONFIG,
  firebaseUser = null,
  firestoreUser = null,
  userName = 'Reader',
  payments = [],
  onSignInWithGoogle,
}) => {
  const [progress, setProgress] = useState(getStoredProgress());
  const [streakInfo, setStreakInfo] = useState(getDailyStreakInfo());
  const [missions, setMissions] = useState(getDailyMissions());
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [claimingPackId, setClaimingPackId] = useState<string | null>(null);
  const [claimedMissionId, setClaimedMissionId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Paid Plans state (active ONLY when remoteConfig.subscriptionMode === true)
  const moneyConfig = remoteConfig.money || {
    upiId: remoteConfig.upiId,
    payeeName: remoteConfig.payeeName || remoteConfig.upiName || 'Kahani AI',
    plans: remoteConfig.plans,
  };
  const plans = moneyConfig.plans?.length
    ? moneyConfig.plans
    : remoteConfig.plans?.length
      ? remoteConfig.plans
      : DEFAULT_REMOTE_APP_CONFIG.plans;
  const configUpiId = moneyConfig.upiId || remoteConfig.upiId || DEFAULT_REMOTE_APP_CONFIG.upiId;
  const configPayeeName =
    moneyConfig.payeeName || remoteConfig.payeeName || remoteConfig.upiName || DEFAULT_REMOTE_APP_CONFIG.payeeName;

  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => (plans[1] || plans[0])?.id || 'plus_monthly');
  const activePlan: SubscriptionPlan =
    plans.find((p) => p.id === selectedPlanId) || plans[0] || DEFAULT_REMOTE_APP_CONFIG.plans[0];

  const [paymentCode, setPaymentCode] = useState<string>(() => generatePaymentCode());
  const [utrInput, setUtrInput] = useState('');
  const [utrTouched, setUtrTouched] = useState(false);
  const [payerNameInput, setPayerNameInput] = useState('');
  const [confirmedExactAmount, setConfirmedExactAmount] = useState(false);
  const [utrError, setUtrError] = useState('');
  const [utrSuccess, setUtrSuccess] = useState('');
  const [isSubmittingUtr, setIsSubmittingUtr] = useState(false);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [showRefundPolicy, setShowRefundPolicy] = useState(false);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!remoteConfig.subscriptionMode) return;
    const timer = setInterval(() => {
      setNowTickMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [remoteConfig.subscriptionMode]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const refreshAllState = () => {
    const p = getStoredProgress();
    setProgress(p);
    setStreakInfo(getDailyStreakInfo());
    setMissions(getDailyMissions());
    onRefreshProfile();
  };

  const userLang = getProfile().preferredLanguage || 'Hinglish';
  const uiCopy = getUiCopy(userLang);
  const currentDayCopy = getStreakDayCopy(streakInfo.cycleDayNumber, userLang);

  const handleClaimStreak = (e?: React.MouseEvent<HTMLElement>) => {
    if (!streakInfo.canClaim) return;
    playCoinSound();
    triggerCoinFly({
      fromElement: e?.currentTarget || null,
      count: streakInfo.cycleDayNumber === 7 ? 10 : 6,
    });
    claimDailyStreak();
    playSuccessSound();
    try {
      triggerConfetti();
    } catch {}
    refreshAllState();
    showToast(currentDayCopy.toastLine);
  };

  const handleRestoreStreak = () => {
    restoreBrokenStreak();
    playCoinSound();
    refreshAllState();
    showToast(uiCopy.streakSafeToast);
  };

  const handleClaimMission = (missionId: string, e?: React.MouseEvent<HTMLElement>) => {
    setClaimedMissionId(missionId);
    playCoinSound();
    triggerCoinFly({
      fromElement: e?.currentTarget || null,
      count: 6,
    });

    setTimeout(() => {
      const res = claimDailyMission(missionId);
      playSuccessSound();
      setClaimedMissionId(null);
      refreshAllState();
      showToast(`${uiCopy.coinsReceivedToast} (+${res.coinsEarned})`);
    }, 350);
  };

  const FREE_COIN_PACKS = [
    {
      id: 'pack_100',
      title: 'Free Chai Pack',
      coins: 100,
      tag: 'Starter',
      desc: 'Free coins for quick chat adda',
    },
    {
      id: 'pack_250',
      title: 'Adda Bundle',
      coins: 250,
      tag: 'Popular',
      desc: 'Generous refill for quizzes & riddles',
    },
    {
      id: 'pack_500',
      title: 'Royal Treasury',
      coins: 500,
      tag: 'Grand',
      desc: 'Big sack of coins for story creation',
    },
    {
      id: 'pack_1000',
      title: 'Maharaja Vault',
      coins: 1000,
      tag: 'Maximum',
      desc: 'Unlimited fun with zero payment',
    },
  ];

  const handleClaimPack = (pack: typeof FREE_COIN_PACKS[0], e?: React.MouseEvent<HTMLElement>) => {
    setClaimingPackId(pack.id);
    playCoinSound();
    triggerCoinFly({
      fromElement: e?.currentTarget || null,
      count: 7,
    });

    setTimeout(() => {
      addXPAndCoins(20, pack.coins, 'store_free', `Free Claim: ${pack.title}`);
      playSuccessSound();
      try {
        triggerConfetti();
      } catch {}
      setClaimingPackId(null);
      refreshAllState();
      showToast(`${uiCopy.coinsReceivedToast} (+${pack.coins})`);
    }, 350);
  };

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    setSelectedPlanId(plan.id);
    setPaymentCode(generatePaymentCode());
    setConfirmedExactAmount(false);
    setUtrError('');
    setUtrSuccess('');
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(configUpiId);
      showToast(uiCopy.copiedToast);
    } catch {
      showToast(`UPI ID: ${configUpiId}`);
    }
  };

  const handleCopyPaymentCode = async () => {
    try {
      await navigator.clipboard.writeText(paymentCode);
      showToast(uiCopy.copiedToast);
    } catch {
      showToast(`Code: ${paymentCode}`);
    }
  };

  const isSignedInGoogleUser = Boolean(firebaseUser && !firebaseUser.isAnonymous);
  const isUtrValid = isValidUtrNumber(utrInput);
  const isPayerNameValid = payerNameInput.trim().length <= 60;
  const limitStatus = checkPaymentSubmissionLimits({
    payments,
    lastLocalSubmitMs: getLastPaymentSubmitTimestamp(),
    nowMs: nowTickMs,
  });

  const canSubmitPayment =
    isSignedInGoogleUser &&
    isUtrValid &&
    isPayerNameValid &&
    confirmedExactAmount &&
    !isSubmittingUtr &&
    limitStatus.allowed &&
    firestoreUser?.paymentsBlocked !== true;

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setUtrTouched(true);
    setUtrError('');
    setUtrSuccess('');

    if (!isSignedInGoogleUser || !firebaseUser) {
      setUtrError('Sign in with Google to continue');
      return;
    }

    const cleanUtr = utrInput.trim();
    if (!isValidUtrNumber(cleanUtr)) {
      setUtrError('Please enter a valid 12-digit UTR number (digits only).');
      return;
    }

    if (payerNameInput.trim().length > 60) {
      setUtrError('Name shown in your UPI app must be 60 characters or less.');
      return;
    }

    if (!confirmedExactAmount) {
      setUtrError(`Please confirm that you paid ₹${activePlan.price} from your own UPI app.`);
      return;
    }

    if (!limitStatus.allowed && limitStatus.message) {
      setUtrError(limitStatus.message);
      return;
    }

    setIsSubmittingUtr(true);
    try {
      await submitUtrPaymentToFirestore({
        user: firebaseUser,
        planId: activePlan.id,
        planName: activePlan.name,
        amountInr: activePlan.price,
        utr: cleanUtr,
        paymentCode,
        payerName: payerNameInput.trim() || undefined,
        existingPayments: payments,
        paymentsBlocked: firestoreUser?.paymentsBlocked,
      });
      setUtrInput('');
      setUtrTouched(false);
      setPayerNameInput('');
      setConfirmedExactAmount(false);
      setPaymentCode(generatePaymentCode());
      setNowTickMs(Date.now());
      setUtrSuccess('Payment submitted. We check every payment by hand. This usually takes up to one day.');
      showToast(uiCopy.savedToast);
    } catch (err) {
      setUtrError(getFriendlyPaymentError(err));
    } finally {
      setIsSubmittingUtr(false);
    }
  };

  const unlockedBadgeIds = new Set(progress.unlockedBadgeIds || []);
  const isSubscriptionMode = Boolean(remoteConfig.subscriptionMode);
  const userHasActivePremium = isPremiumActive(firestoreUser?.premiumUntil);
  const isPhoneDevice = isMobilePhoneDevice();
  const localizedSafetyText = getUpiSafetyText(userLang);
  const supportHref = (remoteConfig.supportLink || 'mailto:support@kahaniai.app').startsWith('http') ||
    (remoteConfig.supportLink || 'mailto:support@kahaniai.app').startsWith('mailto:')
      ? remoteConfig.supportLink || 'mailto:support@kahaniai.app'
      : `mailto:${remoteConfig.supportLink}`;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 pb-28 no-scrollbar select-none text-white max-w-2xl mx-auto w-full screen-transition-enter">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#E5173F] glow-crimson-btn text-white px-4 py-2 rounded-[12px] font-bold type-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Coin Balance Hero Card */}
      <div className="relative p-6 rounded-[20px] kahani-card overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              data-coin-pill="true"
              className="w-14 h-14 rounded-[12px] bg-amber-500/10 border border-amber-400/30 flex items-center justify-center shadow-lg"
            >
              <KahaniCoinIcon className="w-8 h-8" />
            </div>
            <div>
              <div className="type-xs uppercase tracking-wider text-amber-300/90 font-bold flex items-center gap-1.5">
                <span>Free Coin Balance</span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              </div>
              <div className="type-xl font-extrabold text-white font-mono tracking-tight mt-0.5 flex items-baseline gap-2">
                <span>{progress.coins}</span>
                <span className="type-xs font-semibold text-zinc-400">Coins</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsWalletOpen(true)}
            className="px-4 py-2 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 type-xs font-bold text-zinc-200 border border-white/10 transition active:scale-95 cursor-pointer shadow-sm"
          >
            History
          </button>
        </div>

        {/* Status Notice */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between type-xs text-[#8E929B]">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              {isSubscriptionMode
                ? 'Free Coins & Optional Premium Plans'
                : '100% Free · No Real Money · Just for Fun'}
            </span>
          </div>
          <span className="type-xs font-mono text-zinc-500">Asia/Kolkata (IST)</span>
        </div>
      </div>

      {/* CONDITIONAL: PAID PLANS (Shown ONLY when Subscription mode is ON in config/app) */}
      {isSubscriptionMode && (
        <div
          data-testid="subscription-plans-card"
          className="p-6 rounded-[20px] kahani-card border-amber-500/30 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h3 className="type-lg font-bold text-white font-brand-serif">
                  Kahani Plus Plans
                </h3>
                <p className="type-xs text-zinc-400">
                  Pay via UPI & submit your 12-digit UTR number
                </p>
              </div>
            </div>
            <span className="type-xs font-bold text-amber-300 bg-amber-500/15 px-3 py-1 rounded-[12px] border border-amber-500/30">
              UPI
            </span>
          </div>

          {/* 3. SAFETY TEXT (in the user's language + canonical text) shown on every payment screen */}
          <div
            data-testid="upi-safety-banner"
            className="p-3.5 rounded-[12px] bg-amber-500/10 border border-amber-500/30 space-y-1.5 type-xs text-amber-200 leading-relaxed"
          >
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>UPI Safety Notice</span>
            </div>
            <p>{localizedSafetyText}</p>
            {localizedSafetyText !== CANONICAL_UPI_SAFETY_TEXT && (
              <p className="text-zinc-300">{CANONICAL_UPI_SAFETY_TEXT}</p>
            )}
          </div>

          {/* User's own Premium Status & Expiry Date */}
          <div className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 flex items-center justify-between type-xs">
            <span className="text-zinc-400 font-semibold">Your Membership Status</span>
            {userHasActivePremium ? (
              <span
                data-testid="premium-active-until"
                className="text-emerald-400 font-bold"
              >
                Active until {formatDateTimeIST(firestoreUser?.premiumUntil)}
              </span>
            ) : (
              <span className="text-zinc-300 font-semibold">Free Plan</span>
            )}
          </div>

          {/* Plans Grid (from config/app only) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {plans.map((plan) => {
              const isSelected = activePlan?.id === plan.id;
              return (
                <button
                  type="button"
                  key={plan.id}
                  onClick={() => handleSelectPlan(plan)}
                  className={`p-4 rounded-[12px] border text-left transition cursor-pointer relative ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-400 text-white shadow-md'
                      : 'bg-zinc-900/90 border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  {plan.badge && (
                    <span className="inline-block type-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-[12px] bg-[#E5173F] text-white mb-1.5">
                      {plan.badge}
                    </span>
                  )}
                  <div className="type-xs font-bold text-white">{plan.name}</div>
                  <div className="type-lg font-extrabold text-amber-300 font-mono mt-0.5">
                    ₹{plan.price}
                  </div>
                  <div className="type-xs text-zinc-400 mt-0.5">
                    {plan.durationLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 1. PAYEE AND AMOUNT FROM CONFIG ONLY + 2. UNIQUE 8-CHAR PAYMENT CODE */}
          <div className="p-4 rounded-[12px] bg-zinc-900 border border-white/10 space-y-3">
            <div className="space-y-1">
              <div
                data-testid="upi-pay-to-line"
                className="type-sm font-bold text-white"
              >
                Pay to: {configPayeeName} ({configUpiId})
              </div>
              <div
                data-testid="upi-amount-line"
                className="type-sm font-extrabold text-amber-300 font-mono"
              >
                Amount: ₹{activePlan.price}
              </div>
              <p
                data-testid="upi-verify-before-pay-line"
                className="type-xs text-zinc-300"
              >
                Check that this name and amount appear in your UPI app before you pay.
              </p>
            </div>

            {/* UPI ID Row with Copy Button */}
            <div className="p-3 rounded-[12px] bg-black/50 border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="type-xs uppercase tracking-wider text-zinc-400 font-semibold">
                  UPI ID
                </div>
                <div
                  data-testid="upi-id-display"
                  className="type-sm font-mono font-bold text-amber-300 truncate"
                >
                  {configUpiId}
                </div>
              </div>
              <button
                type="button"
                data-testid="copy-upi-btn"
                onClick={handleCopyUpi}
                className="px-3 py-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 type-xs font-bold text-zinc-200 border border-white/10 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>

            {/* Unique 8-Character Payment Code Row with Copy Button */}
            <div className="p-3 rounded-[12px] bg-black/50 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="type-xs uppercase tracking-wider text-zinc-400 font-semibold">
                    Unique Payment Note / Code
                  </div>
                  <div
                    data-testid="payment-code-display"
                    className="type-sm font-mono font-extrabold text-emerald-300 tracking-wider"
                  >
                    {paymentCode}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="copy-payment-code-btn"
                  onClick={handleCopyPaymentCode}
                  className="px-3 py-1.5 rounded-[12px] bg-zinc-800 hover:bg-zinc-700 type-xs font-bold text-zinc-200 border border-white/10 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
              <p
                data-testid="keep-payment-note-line"
                className="type-xs text-zinc-300"
              >
                Keep this note ({paymentCode}) as it is. It helps us find your payment.
              </p>
            </div>

            {/* Phone vs Computer Action */}
            {isPhoneDevice && (
              <a
                data-testid="pay-with-upi-btn"
                href={buildUpiIntentUri({
                  upiId: configUpiId,
                  payeeName: configPayeeName,
                  price: activePlan.price,
                  code: paymentCode,
                })}
                className="w-full py-2.5 px-4 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs flex items-center justify-center gap-2 transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Pay with UPI</span>
              </a>
            )}
          </div>

          {/* 4. SUBMITTING THE PAYMENT FORM */}
          <form
            data-testid="utr-payment-form"
            onSubmit={handleSubmitUtr}
            className="p-4 rounded-[12px] bg-zinc-900/90 border border-white/10 space-y-3"
          >
            {!isSignedInGoogleUser && (
              <div
                data-testid="guest-signin-required-banner"
                className="p-3 rounded-[12px] bg-amber-500/10 border border-amber-500/30 space-y-2"
              >
                <p className="type-xs font-bold text-amber-200">
                  Sign in with Google to continue
                </p>
                {onSignInWithGoogle && (
                  <button
                    type="button"
                    data-testid="store-google-signin-btn"
                    disabled={isSigningInGoogle}
                    onClick={async () => {
                      setUtrError('');
                      setIsSigningInGoogle(true);
                      try {
                        await onSignInWithGoogle();
                      } catch (err) {
                        setUtrError(getFriendlyFirebaseError(err));
                      } finally {
                        setIsSigningInGoogle(false);
                      }
                    }}
                    className="w-full py-2 px-3 rounded-[12px] bg-white hover:bg-zinc-100 disabled:opacity-60 text-zinc-900 font-bold type-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#E5173F]" />
                    <span>{isSigningInGoogle ? 'Signing in...' : 'Sign in with Google to continue'}</span>
                  </button>
                )}
              </div>
            )}

            {/* 12-Digit UTR Number */}
            <div className="space-y-1">
              <label
                htmlFor="utr-number-input"
                className="block type-xs font-bold text-zinc-200"
              >
                12-digit UTR number
              </label>
              <input
                id="utr-number-input"
                data-testid="utr-number-input"
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={utrInput}
                onChange={(e) => {
                  const rawVal = e.target.value;
                  const digitsOnly = rawVal.replace(/\D/g, '').slice(0, 12);
                  setUtrInput(digitsOnly);
                  setUtrTouched(true);
                  if (utrError) setUtrError('');
                }}
                placeholder="Enter 12-digit UTR (digits only)"
                className="w-full px-3 py-2 rounded-[12px] bg-black/60 border border-white/10 text-white font-mono type-xs focus:outline-none focus:border-amber-400"
              />
              {utrTouched && utrInput.length > 0 && !isUtrValid && (
                <p
                  data-testid="utr-validation-error"
                  className="type-xs text-[#E5173F] font-medium"
                >
                  UTR must be exactly 12 digits (0–9 only).
                </p>
              )}
            </div>

            {/* Optional field: Name shown in your UPI app (max 60 characters) */}
            <div className="space-y-1">
              <label
                htmlFor="payer-name-input"
                className="block type-xs font-bold text-zinc-200"
              >
                Name shown in your UPI app (optional)
              </label>
              <input
                id="payer-name-input"
                data-testid="payer-name-input"
                type="text"
                maxLength={60}
                value={payerNameInput}
                onChange={(e) => setPayerNameInput(e.target.value.slice(0, 60))}
                placeholder="Name shown in your UPI app"
                className="w-full px-3 py-2 rounded-[12px] bg-black/40 border border-white/10 text-white type-xs focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Required Checkbox */}
            <label className="flex items-start gap-2.5 type-xs text-zinc-200 cursor-pointer select-none pt-1">
              <input
                data-testid="confirm-exact-amount-checkbox"
                type="checkbox"
                checked={confirmedExactAmount}
                onChange={(e) => setConfirmedExactAmount(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-[#E5173F] cursor-pointer"
              />
              <span>I paid exactly ₹{activePlan.price} from my own UPI app</span>
            </label>

            {/* Abuse limit message if 3 pending payments or 60s cooldown active */}
            {!limitStatus.allowed && limitStatus.message && (
              <p
                data-testid="payment-abuse-limit-notice"
                className="type-xs text-amber-300 font-medium"
              >
                {limitStatus.message}
              </p>
            )}

            <button
              data-testid="submit-utr-btn"
              type="submit"
              disabled={!canSubmitPayment}
              className="w-full py-2.5 px-4 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmittingUtr ? 'Submitting...' : 'Submit'}
            </button>

            {utrError && (
              <div
                data-testid="utr-submit-error"
                className="type-xs text-[#E5173F] font-medium space-y-1"
              >
                <p>{utrError}</p>
                {utrError.includes('We could not save this') && (
                  <a
                    href={supportHref}
                    className="inline-block underline text-amber-300 font-semibold"
                  >
                    Contact support ({remoteConfig.supportLink})
                  </a>
                )}
              </div>
            )}
            {utrSuccess && (
              <p
                data-testid="utr-submit-success"
                className="type-xs text-emerald-400 font-medium"
              >
                {utrSuccess}
              </p>
            )}
          </form>

          {/* 7. STATUS: "My payments" list */}
          <div
            data-testid="store-purchase-history"
            className="pt-2 border-t border-white/10 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="type-xs font-bold text-zinc-200 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-amber-400" />
                <span>My payments</span>
              </span>
              <button
                type="button"
                data-testid="store-refund-policy-btn"
                onClick={() => setShowRefundPolicy((v) => !v)}
                className="type-xs text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Refund Policy</span>
              </button>
            </div>

            <p
              data-testid="pending-verification-note"
              className="type-xs text-zinc-400"
            >
              We check every payment by hand. This usually takes up to one day.
            </p>

            {showRefundPolicy && (
              <div className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 type-xs text-zinc-300 leading-relaxed">
                If your payment UTR is not verified within 24 hours or if a duplicate payment occurs, contact support ({remoteConfig.supportLink}) with your 12-digit UTR for a full resolution.
              </div>
            )}

            {payments.length === 0 ? (
              <p className="type-xs text-zinc-500">No payments submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => {
                  const statusLower = String(p.status || 'pending').toLowerCase();
                  const statusLabel =
                    statusLower === 'approved'
                      ? 'Approved'
                      : statusLower === 'rejected'
                        ? 'Rejected'
                        : 'Pending';
                  const displayPrice = p.amountInr ?? p.amount ?? 0;
                  const rejectReason = p.rejectNote || p.rejectionReason || '';

                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 space-y-1.5 type-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">
                            {p.planName} (₹{displayPrice})
                          </div>
                          <div className="type-xs font-mono text-zinc-400">
                            UTR: {p.utr}
                            {p.paymentCode ? ` • Note: ${p.paymentCode}` : ''}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-[12px] type-xs font-bold ${
                            statusLower === 'approved'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : statusLower === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      {statusLower === 'pending' && (
                        <p className="type-xs text-zinc-400">
                          We check every payment by hand. This usually takes up to one day.
                        </p>
                      )}
                      {statusLower === 'rejected' && rejectReason && (
                        <p className="type-xs text-rose-300 font-medium">
                          Reject note: {rejectReason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Free Coin Packs (Instant Refill with Zero Prices) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="type-lg font-bold font-brand-serif text-white">Instant Free Refill</h3>
            <p className="type-xs text-[#8E929B]">Need more coins? Tap any pack to add instantly!</p>
          </div>
          <span className="type-xs font-bold text-[#E5173F] bg-[#E5173F]/10 px-2.5 py-1 rounded-[12px] border border-[#E5173F]/20">
            FREE FOREVER
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {FREE_COIN_PACKS.map((pack) => {
            const isClaiming = claimingPackId === pack.id;
            return (
              <div
                key={pack.id}
                className="p-4 rounded-[20px] kahani-card hover:border-white/15 transition flex flex-col justify-between group relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="type-xs font-bold text-amber-400 font-mono tracking-wider flex items-center gap-1">
                      <KahaniCoinIcon className="w-3.5 h-3.5" />
                      <span>+{pack.coins}</span>
                    </span>
                    <span className="type-xs font-bold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-[12px]">
                      {pack.tag}
                    </span>
                  </div>
                  <h4 className="type-sm font-bold font-brand-serif text-white mt-2 group-hover:text-amber-300 transition">
                    {pack.title}
                  </h4>
                  <p className="type-xs text-[#8E929B] mt-0.5 leading-snug">
                    {pack.desc}
                  </p>
                </div>

                <button
                  onClick={(e) => handleClaimPack(pack, e)}
                  disabled={isClaiming}
                  className="mt-3 w-full py-2 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isClaiming ? 'Adding...' : 'Claim Free'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Daily Streak Reward Card */}
      <div className="p-6 rounded-[20px] kahani-card space-y-4">
        <div
          onClick={onOpenStreak}
          className={`flex items-center justify-between ${onOpenStreak ? 'cursor-pointer hover:opacity-95 transition' : ''}`}
          title={onOpenStreak ? 'View full Daily Streak timeline' : undefined}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
              <StreakFlameIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="type-lg font-bold text-white font-brand-serif">{currentDayCopy.title}</h3>
              <p className="type-xs text-[#8E929B]">{currentDayCopy.celebrationLine}</p>
            </div>
          </div>
          <span className="type-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-[12px] border border-amber-500/20 shrink-0">
            {progress.streakCount}d
          </span>
        </div>

        {progress.streakCount === 0 && (
          <div className="p-3 rounded-[12px] bg-black/40 border border-white/[0.08] flex items-center gap-3">
            <EmptyStreakIllustration className="w-14 h-14 shrink-0" />
            <div>
              <div className="type-xs font-bold text-white">{uiCopy.emptyStreakTitle}</div>
              <div className="type-xs text-zinc-400">{uiCopy.emptyStreakBody}</div>
            </div>
          </div>
        )}

        {/* Broken streak warning with Free Restore */}
        {streakInfo.isBroken && (
          <div className="p-3 rounded-[12px] bg-[#E5173F]/10 border border-[#E5173F]/30 flex items-center justify-between gap-3">
            <div>
              <div className="type-xs font-bold text-white">Streak Missed!</div>
              <div className="type-xs text-zinc-400">Restore your streak for free with zero penalty.</div>
            </div>
            <button
              onClick={handleRestoreStreak}
              className="px-3 py-1.5 rounded-[12px] bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white font-bold type-xs transition active:scale-95 cursor-pointer"
            >
              Restore Free
            </button>
          </div>
        )}

        {/* 7-Day Rewards Bar */}
        <div className="grid grid-cols-7 gap-1.5 pt-1 text-center">
          {(remoteConfig.streakRewards?.length === 7 ? remoteConfig.streakRewards : STREAK_REWARDS).map((reward, i) => {
            const dayNum = i + 1;
            const isCompleted = !streakInfo.isBroken && ((progress.streakCount - 1) % 7) >= i;
            const isToday = !streakInfo.isBroken && ((progress.streakCount - 1) % 7) === i && streakInfo.canClaim;

            return (
              <div
                key={i}
                className={`p-2 rounded-[12px] border flex flex-col items-center justify-between transition ${
                  isToday
                    ? 'bg-[#E5173F]/20 border-[#E5173F] shadow-sm'
                    : isCompleted
                    ? 'bg-zinc-800/80 border-white/10 text-zinc-300'
                    : 'bg-zinc-900/60 border-white/5 text-zinc-500'
                }`}
              >
                <span className="type-xs font-bold">D{dayNum}</span>
                <KahaniCoinIcon className="w-4 h-4 my-1" />
                <span className={`type-xs font-bold font-mono ${isToday ? 'text-white' : 'text-amber-400'}`}>
                  +{reward}
                </span>
              </div>
            );
          })}
        </div>

        {/* Streak Claim Button */}
        <button
          onClick={(e) => handleClaimStreak(e)}
          disabled={!streakInfo.canClaim}
          className={`w-full py-3 rounded-[12px] font-bold type-xs uppercase tracking-wider transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer ${
            streakInfo.canClaim
              ? 'bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white'
              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/10'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>{streakInfo.canClaim ? `Claim Today's Gift (+${streakInfo.nextRewardCoins} Coins)` : 'Already Claimed Today'}</span>
        </button>
      </div>

      {/* 4. 4-Hour Spin Wheel Card */}
      {remoteConfig.features.spinWheel !== false && (
        <div className="p-6 rounded-[20px] kahani-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="type-lg font-bold text-white font-brand-serif">4-Hour Spin Wheel</h3>
              <p className="type-xs text-[#8E929B]">Spin every 4 hours for guaranteed free coins</p>
            </div>
            <span className="type-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-[12px] border border-amber-500/20">
              5 to 50 Coins
            </span>
          </div>

          <div className="flex justify-center py-2">
            <SpinWheelCanvas
              onSpinCompleted={() => refreshAllState()}
            />
          </div>
        </div>
      )}

      {/* 5. Daily Missions (IST Midnight Reset) */}
      <div className="p-6 rounded-[20px] kahani-card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="type-lg font-bold text-white font-brand-serif">Daily Missions</h3>
            <p className="type-xs text-[#8E929B]">Complete quests to earn bonus coins & XP</p>
          </div>
          <Clock className="w-4 h-4 text-zinc-400" />
        </div>

        <div className="space-y-2.5 pt-1">
          {missions.map((m) => {
            const isReady = m.currentCount >= m.targetCount && !m.claimed;
            const isClaimed = m.claimed;

            return (
              <div
                key={m.id}
                className="p-3 rounded-[12px] bg-zinc-900 border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="type-xs font-bold text-white truncate">{m.title}</h4>
                    <span className="type-xs font-mono text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded-[12px] border border-amber-500/20 flex items-center gap-1">
                      <span>+{m.rewardCoins}</span>
                      <KahaniCoinIcon className="w-3 h-3" />
                    </span>
                  </div>
                  <p className="type-xs text-[#8E929B] mt-0.5 truncate">{m.description}</p>

                  {/* Progress Bar */}
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-[#E5173F] rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (m.currentCount / m.targetCount) * 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  {isClaimed ? (
                    <span className="flex items-center gap-1 type-xs text-zinc-500 font-semibold px-2.5 py-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
                      <span>Done</span>
                    </span>
                  ) : (
                    <button
                      onClick={(e) => handleClaimMission(m.id, e)}
                      disabled={!isReady || claimedMissionId === m.id}
                      className={`px-3 py-1.5 rounded-[12px] font-bold type-xs transition active:scale-95 cursor-pointer ${
                        isReady
                          ? 'bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] text-white'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-white/10'
                      }`}
                    >
                      {claimedMissionId === m.id ? 'Claiming...' : isReady ? 'Claim' : `${m.currentCount}/${m.targetCount}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Collectible Badges Gallery (12 Badges) */}
      <div className="p-6 rounded-[20px] kahani-card space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="type-lg font-bold text-white font-brand-serif">Collectible Badges</h3>
              <p className="type-xs text-[#8E929B]">
                {uiCopy.badgeEarnedLabel}: {unlockedBadgeIds.size} / {ALL_BADGES.length}
              </p>
            </div>
          </div>
          <span className="type-xs font-mono font-bold text-[#E5173F] bg-[#E5173F]/10 px-2.5 py-1 rounded-[12px] border border-[#E5173F]/25">
            Level {progress.level}
          </span>
        </div>

        {unlockedBadgeIds.size === 0 && (
          <div className="p-4 rounded-[12px] bg-black/40 border border-white/[0.08] flex items-center gap-3">
            <EmptyBadgesIllustration className="w-16 h-16 shrink-0" />
            <div>
              <div className="type-sm font-bold text-white font-brand-serif">{uiCopy.emptyBadgesTitle}</div>
              <div className="type-xs text-zinc-400">{uiCopy.emptyBadgesBody}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
          {ALL_BADGES.map((b) => {
            const isEarned = unlockedBadgeIds.has(b.id);
            return (
              <div
                key={b.id}
                className={`p-3 rounded-[12px] border text-center transition flex flex-col items-center justify-center ${
                  isEarned
                    ? 'bg-zinc-900 border-amber-500/30 text-white'
                    : 'bg-zinc-900/50 border-white/5 text-zinc-500 opacity-60'
                }`}
                title={b.description}
              >
                <div className={`w-9 h-9 rounded-[12px] mb-1.5 flex items-center justify-center ${isEarned ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  <BadgeLineIcon badgeId={b.id} className="w-4 h-4" />
                </div>
                <div className="type-xs font-bold truncate max-w-full leading-tight">
                  {b.title}
                </div>
                <div className="type-xs text-[#8E929B] mt-0.5 truncate max-w-full">
                  {isEarned ? uiCopy.badgeEarnedLabel : uiCopy.badgeLockedLabel}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Wallet History Modal */}
      <WalletHistoryModal
        isOpen={isWalletOpen}
        onClose={() => setIsWalletOpen(false)}
        coins={progress.coins}
      />
    </div>
  );
};
