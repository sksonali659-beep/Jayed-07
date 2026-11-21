import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Clock, RotateCw } from 'lucide-react';
import { playCoinSound, playSpinClickSound, playSuccessSound } from '../soundEngine';
import { getSpinWheelStatus, recordSpinWheelResult } from '../storage';
import { KahaniCoinIcon } from './DesignIcons';

interface SpinWheelProps {
  onSpinCompleted: (prizeCoins: number) => void;
}

export const SpinWheelCanvas: React.FC<SpinWheelProps> = ({ onSpinCompleted }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinStatus, setSpinStatus] = useState(getSpinWheelStatus());
  const [prizeWin, setPrizeWin] = useState<number | null>(null);

  const slices = [
    { label: '5 Coins', coins: 5, color: '#1F2126' },
    { label: '10 Coins', coins: 10, color: '#9F1239' },
    { label: '20 Coins', coins: 20, color: '#27272A' },
    { label: '50 Coins', coins: 50, color: '#D97706' },
    { label: '5 Coins', coins: 5, color: '#18181B' },
    { label: '10 Coins', coins: 10, color: '#E5173F' },
    { label: '20 Coins', coins: 20, color: '#27272A' },
    { label: '50 Coins', coins: 50, color: '#F59E0B' },
  ];

  const currentAngleRef = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSpinStatus(getSpinWheelStatus());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    drawWheel(currentAngleRef.current);
  }, []);

  const drawWheel = (angleRad: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2;
    const cy = height / 2;
    const radius = cx - 12;

    ctx.clearRect(0, 0, width, height);

    const numSlices = slices.length;
    const arc = (Math.PI * 2) / numSlices;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);

    slices.forEach((slice, idx) => {
      const startArc = idx * arc;
      const endArc = startArc + arc;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startArc, endArc);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.stroke();

      ctx.save();
      ctx.rotate(startArc + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`+${slice.coins} K`, radius - 20, 5);
      ctx.restore();
    });

    // Center Hub
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#0B0B0B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPIN', cx, cy);
  };

  const handleStartSpin = () => {
    if (isSpinning || !spinStatus.canSpin) return;

    setIsSpinning(true);
    setPrizeWin(null);

    const winningIndex = Math.floor(Math.random() * slices.length);
    const prize = slices[winningIndex].coins;

    const numSlices = slices.length;
    const arc = (Math.PI * 2) / numSlices;

    const targetSliceAngle = (Math.PI * 2) - (winningIndex * arc + arc / 2) - Math.PI / 2;
    const totalRotation = Math.PI * 2 * 5 + targetSliceAngle;

    const duration = 3500;
    const startTimestamp = performance.now();
    let lastTickAngle = currentAngleRef.current;

    const animate = (now: number) => {
      const elapsed = now - startTimestamp;
      const progress = Math.min(1, elapsed / duration);

      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentAngle = currentAngleRef.current + easeOut * totalRotation;

      if (Math.abs(currentAngle - lastTickAngle) >= arc) {
        playSpinClickSound();
        lastTickAngle = currentAngle;
      }

      drawWheel(currentAngle);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        currentAngleRef.current = currentAngle % (Math.PI * 2);
        setIsSpinning(false);
        setPrizeWin(prize);

        playCoinSound();
        setTimeout(() => playSuccessSound(), 300);

        recordSpinWheelResult(prize);
        setSpinStatus(getSpinWheelStatus());
        onSpinCompleted(prize);
      }
    };

    requestAnimationFrame(animate);
  };

  const formatCountdown = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h}h ${m}m ${s}s`;
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-[#0B0B0B]/80 border border-white/10 rounded-[20px] relative overflow-hidden">
      {/* Top Pointer */}
      <div className="z-10 -mb-2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[12px] border-t-amber-400 drop-shadow-md" />

      {/* Wheel Canvas */}
      <canvas ref={canvasRef} width={250} height={250} className="rounded-full shadow-2xl border-2 border-amber-500/30" />

      {/* Prize Win Notice */}
      {prizeWin !== null && (
        <div className="mt-3 px-4 py-2 bg-amber-500/20 border border-amber-500/40 rounded-[12px] flex items-center gap-2">
          <KahaniCoinIcon className="w-4 h-4" />
          <span className="type-sm font-extrabold text-amber-300">You won +{prizeWin} Coins!</span>
        </div>
      )}

      {/* Action Button / Countdown */}
      <div className="mt-4 w-full flex flex-col items-center">
        {spinStatus.canSpin ? (
          <button
            onClick={handleStartSpin}
            disabled={isSpinning}
            className="w-full max-w-xs py-3 px-6 type-sm font-extrabold text-white bg-[#E5173F] glow-crimson-btn hover:bg-[#c91235] rounded-[12px] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSpinning ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>Spinning Wheel...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Spin Wheel Now</span>
              </>
            )}
          </button>
        ) : (
          <div className="w-full max-w-xs py-2.5 px-4 bg-[#1F2126] border border-white/10 rounded-[12px] text-center">
            <div className="type-xs text-zinc-400">Next Free Spin In</div>
            <div className="type-sm font-mono font-bold text-amber-400 tabular-nums flex items-center justify-center gap-1.5 mt-0.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatCountdown(spinStatus.msRemaining)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
