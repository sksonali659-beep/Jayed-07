// Canvas Share Card Generator for Kahani AI
// Generates 1200x630 social share cards with 'Developed by Jayed' attribution

export interface ShareCardOptions {
  title: string;
  subtitle: string;
  scoreText?: string;
  badgeIcon?: string;
  userName?: string;
}

export function generateShareCardCanvas(options: ShareCardOptions): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Dark Gradient Background
  const gradient = ctx.createLinearGradient(0, 0, 1200, 630);
  gradient.addColorStop(0, '#0f172a'); // slate-900
  gradient.addColorStop(0.5, '#1e1b4b'); // indigo-950
  gradient.addColorStop(1, '#020617'); // slate-950
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 630);

  // Decorative Accent Glow Circles
  ctx.save();
  ctx.fillStyle = 'rgba(139, 92, 246, 0.15)'; // purple glow
  ctx.beginPath();
  ctx.arc(1000, 150, 300, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)'; // emerald glow
  ctx.beginPath();
  ctx.arc(200, 500, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw Star Sparkles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  const sparkles = [
    { x: 150, y: 120, r: 3 },
    { x: 1050, y: 100, r: 4 },
    { x: 880, y: 520, r: 3.5 },
    { x: 250, y: 450, r: 2.5 },
  ];
  sparkles.forEach((s) => {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 2. Card Inner Container Border
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.strokeRect(40, 40, 1120, 550);

  // 3. Header: App Name Branding
  ctx.fillStyle = '#10b981'; // Emerald
  ctx.font = 'bold 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('✨ KAHANI AI', 80, 110);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('West Bengal & Pan-India AI Character Companion', 320, 110);

  // 4. Main Badge / Icon Circle
  const icon = options.badgeIcon || '🏆';
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(220, 310, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b5cf6';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = '90px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 220, 310);
  ctx.restore();

  // 5. Title & Subtitle Content
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(options.title, 360, 270);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(options.subtitle, 360, 330);

  if (options.scoreText) {
    ctx.fillStyle = '#f59e0b'; // Amber score
    ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(options.scoreText, 360, 400);
  }

  if (options.userName) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Player: ${options.userName}`, 80, 520);
  }

  // 6. Mandatory Footer Attribution: Developed by Jayed
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.beginPath();
  ctx.moveTo(80, 545);
  ctx.lineTo(1120, 545);
  ctx.stroke();

  ctx.fillStyle = '#fbbf24'; // Golden amber
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Made with love in West Bengal, India by Jayed', 80, 575);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#a855f7';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Developed by Jayed', 1120, 575);

  return canvas;
}

export async function shareOrDownloadCard(options: ShareCardOptions): Promise<void> {
  const canvas = generateShareCardCanvas(options);
  
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return resolve();

      const filename = `kahani_share_${Date.now()}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: options.title,
            text: `${options.title} - ${options.subtitle} | Kahani AI (Developed by Jayed)`,
            files: [file],
          });
          resolve();
          return;
        } catch (e) {
          // Fallback if user cancels or share fails
        }
      }

      // Fallback 1: Web Share API without file
      if (navigator.share) {
        try {
          await navigator.share({
            title: options.title,
            text: `${options.title}: ${options.subtitle} on Kahani AI! (Developed by Jayed)`,
            url: window.location.href,
          });
          resolve();
          return;
        } catch (e) {
          // Fallback to download
        }
      }

      // Fallback 2: Direct PNG download
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
      resolve();
    }, 'image/png');
  });
}
