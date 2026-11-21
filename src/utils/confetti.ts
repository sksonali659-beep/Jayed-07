import { isReducedMotionEnabled } from './microInteractions';

// Zero-dependency pure canvas confetti burst (respects reduced motion & crimson/gold palette)
export function triggerConfetti() {
  if (typeof document === 'undefined') return;

  // When reduced motion is on, show a simple fast celebratory fade instead of flying particles
  if (isReducedMotionEnabled()) {
    const flash = document.createElement('div');
    flash.style.position = 'fixed';
    flash.style.inset = '0';
    flash.style.pointerEvents = 'none';
    flash.style.zIndex = '99999';
    flash.style.background =
      'radial-gradient(circle at 50% 40%, rgba(245, 158, 11, 0.18), rgba(229, 23, 63, 0.08) 55%, transparent 80%)';
    flash.style.opacity = '0';
    flash.style.transition = 'opacity 180ms linear';
    document.body.appendChild(flash);
    requestAnimationFrame(() => {
      flash.style.opacity = '1';
      setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => flash.remove(), 200);
      }, 220);
    });
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '99999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  // Crimson & gold celebration palette (no purple or teal)
  const colors = ['#E5173F', '#F59E0B', '#FBBF24', '#FDE68A', '#FB7185', '#FFFFFF'];
  const particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    rotation: number;
    vRot: number;
    alpha: number;
  }> = [];

  for (let i = 0; i < 48; i++) {
    particles.push({
      x: width / 2 + (Math.random() - 0.5) * 60,
      y: height * 0.42,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 1.2) * 11 - 3,
      size: Math.random() * 5 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
      alpha: 1,
    });
  }

  const durationMs = 1150;
  const startTime = Date.now();
  function render() {
    if (!ctx) return;
    const elapsed = Date.now() - startTime;
    if (elapsed > durationMs) {
      canvas.remove();
      return;
    }

    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.38; // gravity
      p.vx *= 0.98; // drag
      p.rotation += p.vRot;
      p.alpha = Math.max(0, 1 - elapsed / durationMs);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
}
