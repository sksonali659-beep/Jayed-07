import React, { useState, useEffect } from 'react';
import { KahaniCoinIcon } from './DesignIcons';
import {
  CoinFlyEventDetail,
  computeMeterCountSteps,
  isBigMeterChange,
  isReducedMotionEnabled,
  triggerHaptic,
} from '../utils/microInteractions';

/**
 * Requirement 7: Smooth sliding switch with spring thumb and reduced-motion fade support.
 */
interface SlidingSwitchProps {
  checked: boolean;
  onChange: (nextChecked: boolean) => void;
  label?: string;
  testId?: string;
  accent?: 'crimson' | 'gold';
  disabled?: boolean;
}

export const SlidingSwitch: React.FC<SlidingSwitchProps> = ({
  checked,
  onChange,
  label,
  testId,
  accent = 'crimson',
  disabled = false,
}) => {
  const activeBg = accent === 'gold' ? 'bg-amber-500 border-amber-400' : 'bg-[#E5173F] border-[#E5173F]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        triggerHaptic(10);
        onChange(!checked);
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-[20px] border p-0.5 transition-opacity duration-150 ${
        checked ? activeBg : 'bg-zinc-800 border-white/15'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md switch-thumb-slide"
        style={{
          transform: checked ? 'translate3d(20px, 0, 0)' : 'translate3d(0px, 0, 0)',
        }}
      />
    </button>
  );
};

/**
 * Requirement 5: Smoothly filling meter bar with counting number, floating "+2" / "-3" delta,
 * and single bar flash on big changes (|delta| >= 4).
 */
interface AnimatedMeterItemProps {
  meterId: string;
  localizedName: string;
  value: number;
  delta?: number;
  color?: string;
  animateChange?: boolean;
}

export const AnimatedMeterItem: React.FC<AnimatedMeterItemProps> = ({
  meterId,
  localizedName,
  value,
  delta,
  color = '#E5173F',
  animateChange = false,
}) => {
  const hasDelta = typeof delta === 'number' && delta !== 0;
  const isPositive = (delta || 0) > 0;
  const bigChange = animateChange && isBigMeterChange(delta);
  const reducedMotion = isReducedMotionEnabled();

  const initialVal =
    animateChange && hasDelta && !reducedMotion
      ? Math.min(100, Math.max(0, value - (delta || 0)))
      : value;

  const [displayValue, setDisplayValue] = useState<number>(initialVal);
  const [barScale, setBarScale] = useState<number>(initialVal / 100);
  const [showFloatingDelta, setShowFloatingDelta] = useState<boolean>(Boolean(animateChange && hasDelta));

  useEffect(() => {
    if (!animateChange || !hasDelta || reducedMotion) {
      setDisplayValue(value);
      setBarScale(Math.min(1, Math.max(0, value / 100)));
      return;
    }

    const startVal = Math.min(100, Math.max(0, value - (delta || 0)));
    const steps = computeMeterCountSteps(startVal, value, 6);
    const stepInterval = Math.max(25, Math.floor(210 / steps.length));

    // Trigger smooth bar fill on next frame
    const rafId = requestAnimationFrame(() => {
      setBarScale(Math.min(1, Math.max(0, value / 100)));
    });

    let idx = 0;
    const timer = setInterval(() => {
      if (idx < steps.length) {
        setDisplayValue(steps[idx]);
        idx++;
      } else {
        clearInterval(timer);
      }
    }, stepInterval);

    setShowFloatingDelta(true);
    const hideFloatTimer = setTimeout(() => {
      setShowFloatingDelta(false);
    }, 1100);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(timer);
      clearTimeout(hideFloatTimer);
    };
  }, [value, delta, animateChange, hasDelta, reducedMotion]);

  return (
    <div
      data-testid={`meter-card-${meterId}`}
      className={`relative flex flex-col gap-1 p-2 rounded-[12px] bg-zinc-900/75 border border-white/[0.08] overflow-visible ${
        bigChange ? 'meter-big-flash' : ''
      }`}
    >
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-zinc-200 truncate">{localizedName}:</span>
        <div className="relative flex items-center gap-1 font-mono">
          <span
            data-testid={`meter-value-${meterId}`}
            className="text-zinc-200 font-bold tabular-nums"
          >
            {displayValue}/100
          </span>
          {hasDelta && (
            <span
              data-testid={`meter-delta-badge-${meterId}`}
              className={`text-[10px] font-bold px-1.5 py-0.2 rounded-[12px] ${
                isPositive
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                  : 'bg-[#E5173F]/20 text-rose-300 border border-[#E5173F]/35'
              }`}
            >
              {isPositive ? `+${delta}` : delta}
            </span>
          )}

          {/* Floating "+2" or "-3" that floats up and fades */}
          {showFloatingDelta && hasDelta && (
            <span
              data-testid={`meter-delta-float-${meterId}`}
              aria-hidden="true"
              className={`pointer-events-none absolute -top-4 right-0 text-[11px] font-extrabold font-mono meter-delta-float ${
                isPositive ? 'text-amber-300' : 'text-[#E5173F]'
              }`}
            >
              {isPositive ? `+${delta}` : delta}
            </span>
          )}
        </div>
      </div>

      {/* Smooth GPU-accelerated bar using scaleX */}
      <div className="w-full h-1.5 bg-zinc-800 rounded-[12px] overflow-hidden relative">
        <div
          className="h-full w-full rounded-[12px] origin-left meter-bar-fill"
          style={{
            transform: `scaleX(${Math.min(1, Math.max(0, barScale))})`,
            backgroundColor: color || '#E5173F',
          }}
        />
      </div>
    </div>
  );
};

/**
 * Requirement 6: Coins fly into the coin pill on a reward.
 */
interface FlyingCoinParticle {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  delayMs: number;
  active: boolean;
}

export const CoinFlyOverlay: React.FC = () => {
  const [coins, setCoins] = useState<FlyingCoinParticle[]>([]);

  useEffect(() => {
    const handleCoinFly = (event: Event) => {
      const custom = event as CustomEvent<CoinFlyEventDetail>;
      const detail = custom.detail;
      if (!detail) return;

      const pillEl = document.querySelector('[data-coin-pill="true"]') as HTMLElement | null;
      const targetRect = pillEl?.getBoundingClientRect();
      const endX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth - 72;
      const endY = targetRect ? targetRect.top + targetRect.height / 2 : 24;

      if (isReducedMotionEnabled()) {
        if (pillEl) {
          pillEl.classList.add('coin-pill-pulse');
          setTimeout(() => pillEl.classList.remove('coin-pill-pulse'), 240);
        }
        return;
      }

      const batchId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const count = Math.min(8, Math.max(4, detail.count || 6));
      const created: FlyingCoinParticle[] = Array.from({ length: count }, (_, idx) => ({
        id: `${batchId}-${idx}`,
        startX: detail.startX + (idx - count / 2) * 10,
        startY: detail.startY + (idx % 2 === 0 ? -6 : 6),
        endX,
        endY,
        delayMs: idx * 35,
        active: false,
      }));

      setCoins((prev) => [...prev, ...created]);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCoins((prev) =>
            prev.map((c) => (c.id.startsWith(batchId) ? { ...c, active: true } : c))
          );
        });
      });

      setTimeout(() => {
        if (pillEl) {
          pillEl.classList.add('coin-pill-pulse');
          setTimeout(() => pillEl.classList.remove('coin-pill-pulse'), 220);
        }
      }, 240);

      setTimeout(() => {
        setCoins((prev) => prev.filter((c) => !c.id.startsWith(batchId)));
      }, 650);
    };

    window.addEventListener('kahani-coin-fly', handleCoinFly);
    return () => window.removeEventListener('kahani-coin-fly', handleCoinFly);
  }, []);

  if (coins.length === 0) return null;

  return (
    <div
      data-testid="coin-fly-overlay"
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      {coins.map((c) => {
        const x = c.active ? c.endX : c.startX;
        const y = c.active ? c.endY : c.startY;
        const scale = c.active ? 0.65 : 1.05;
        const opacity = c.active ? 0.15 : 1;

        return (
          <div
            key={c.id}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              transform: `translate3d(${Math.round(x - 10)}px, ${Math.round(y - 10)}px, 0) scale(${scale})`,
              opacity,
              transition: `transform 420ms cubic-bezier(0.22, 1, 0.36, 1) ${c.delayMs}ms, opacity 420ms ease-in ${c.delayMs}ms`,
            }}
          >
            <KahaniCoinIcon className="w-5 h-5 drop-shadow" />
          </div>
        );
      })}
    </div>
  );
};

/**
 * Requirement 8: Custom small pull-down-to-refresh animation for Home rows.
 */
interface PullToRefreshIndicatorProps {
  pullDistance: number;
  isRefreshing: boolean;
  threshold?: number;
}

export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  pullDistance,
  isRefreshing,
  threshold = 48,
}) => {
  if (pullDistance <= 2 && !isRefreshing) return null;

  const progress = isRefreshing ? 1 : Math.min(1, pullDistance / threshold);
  const translateY = isRefreshing ? 8 : Math.min(54, pullDistance * 0.65) - 18;
  const rotation = isRefreshing ? 0 : Math.round(progress * 180);

  return (
    <div
      data-testid="home-pull-refresh-indicator"
      className="w-full flex items-center justify-center pointer-events-none overflow-hidden"
      style={{
        height: isRefreshing ? '44px' : `${Math.min(56, Math.round(pullDistance * 0.8))}px`,
        opacity: Math.max(0.2, progress),
        transition: isRefreshing || pullDistance === 0 ? 'height 180ms ease-out, opacity 180ms ease-out' : 'none',
      }}
    >
      <div
        className="px-3 py-1.5 rounded-[20px] bg-[#1F2126] border border-white/15 shadow-lg flex items-center gap-2"
        style={{
          transform: `translate3d(0, ${Math.round(translateY)}px, 0) scale(${0.85 + progress * 0.15})`,
        }}
      >
        {/* Small hand-crafted SVG clay cup + spark */}
        <svg
          viewBox="0 0 24 24"
          className={`w-4 h-4 text-[#E5173F] ${isRefreshing ? 'pull-refresh-cup-rock' : ''}`}
          style={{
            transform: isRefreshing ? undefined : `rotate(${rotation}deg)`,
          }}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 10H18L16.6 19.2C16.45 20.2 15.6 21 14.6 21H9.4C8.4 21 7.55 20.2 7.4 19.2L6 10Z"
            stroke="#F59E0B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 6.5C9.5 5.2 10.5 4.5 10.5 3.3M14.5 6.5C14.5 5.2 15.5 4.5 15.5 3.3"
            stroke="#E5173F"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span className="type-xs font-bold text-zinc-200">
          {isRefreshing ? 'Chai garam ho rahi hai...' : progress >= 1 ? 'Chhodo refresh ke liye' : 'Neeche kheench kar refresh karo'}
        </span>
      </div>
    </div>
  );
};
