import React from 'react';

interface IllustrationProps {
  className?: string;
}

/**
 * Custom hand-crafted SVG illustration for Empty Chats:
 * A warm earthen kulhad chai cup with rising steam and two playful speech bubbles.
 */
export const EmptyChatsIllustration: React.FC<IllustrationProps> = ({ className = 'w-28 h-28' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="50" fill="#1F2126" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="38" fill="#E5173F" fillOpacity="0.08" />

    {/* Left speech bubble */}
    <rect
      x="22"
      y="28"
      width="42"
      height="26"
      rx="10"
      fill="#1F2126"
      stroke="#E5173F"
      strokeWidth="1.8"
    />
    <path d="M32 54L27 61L40 54" fill="#1F2126" stroke="#E5173F" strokeWidth="1.8" strokeLinejoin="round" />
    <line x1="31" y1="38" x2="52" y2="38" stroke="#F5F5F7" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="31" y1="45" x2="45" y2="45" stroke="#A0A4B0" strokeWidth="2.2" strokeLinecap="round" />

    {/* Right warm gold bubble */}
    <rect
      x="56"
      y="42"
      width="42"
      height="24"
      rx="10"
      fill="#E5173F"
    />
    <path d="M86 66L91 72L79 66" fill="#E5173F" />
    <circle cx="69" cy="54" r="2.2" fill="#FFFFFF" />
    <circle cx="77" cy="54" r="2.2" fill="#FFFFFF" />
    <circle cx="85" cy="54" r="2.2" fill="#FFFFFF" />

    {/* Kulhad Chai at bottom */}
    <path
      d="M45 76H75L71 98C70.5 100.8 68.1 103 65.2 103H54.8C51.9 103 49.5 100.8 49 98L45 76Z"
      fill="#2A2D34"
      stroke="#FBBF24"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M43 76H77" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M55 68C55 65 57 64 57 61" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
    <path d="M63 69C63 66 65 65 65 62" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
  </svg>
);

/**
 * Custom hand-crafted SVG illustration for Empty Favourites:
 * Layered story cards with a glowing crimson heart and golden spark stars.
 */
export const EmptyFavouritesIllustration: React.FC<IllustrationProps> = ({ className = 'w-28 h-28' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="50" fill="#1F2126" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
    <circle cx="60" cy="60" r="36" fill="#E5173F" fillOpacity="0.08" />

    {/* Back tilted card */}
    <rect
      x="30"
      y="30"
      width="42"
      height="56"
      rx="8"
      transform="rotate(-10 30 30)"
      fill="#16181D"
      stroke="rgba(255,255,255,0.16)"
      strokeWidth="1.5"
    />

    {/* Front story card */}
    <rect
      x="44"
      y="28"
      width="46"
      height="62"
      rx="9"
      fill="#1F2126"
      stroke="#E5173F"
      strokeWidth="1.8"
    />

    {/* Heart emblem inside card */}
    <path
      d="M67 66C67 66 55 58.2 55 50.5C55 46.8 57.9 44 61.3 44C63.5 44 65.5 45.2 67 47C68.5 45.2 70.5 44 72.7 44C76.1 44 79 46.8 79 50.5C79 58.2 67 66 67 66Z"
      fill="#E5173F"
      fillOpacity="0.22"
      stroke="#E5173F"
      strokeWidth="2"
      strokeLinejoin="round"
    />

    <line x1="54" y1="76" x2="80" y2="76" stroke="#F5F5F7" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="58" y1="82" x2="76" y2="82" stroke="#A0A4B0" strokeWidth="1.8" strokeLinecap="round" />

    {/* Gold sparkles */}
    <path d="M92 34L94 39L99 41L94 43L92 48L90 43L85 41L90 39L92 34Z" fill="#FBBF24" />
    <circle cx="28" cy="76" r="3" fill="#FBBF24" />
  </svg>
);

/**
 * Custom hand-crafted SVG illustration for Empty Badges:
 * A shield crest and star trophy waiting on a velvet pedestal.
 */
export const EmptyBadgesIllustration: React.FC<IllustrationProps> = ({ className = 'w-28 h-28' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="50" fill="#1F2126" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
    <circle cx="60" cy="58" r="36" fill="#FBBF24" fillOpacity="0.08" />

    {/* Shield Crest */}
    <path
      d="M60 24L86 34V56C86 73.5 74.8 87.8 60 93C45.2 87.8 34 73.5 34 56V34L60 24Z"
      fill="#1F2126"
      stroke="#FBBF24"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M60 31L79 38.5V55.5C79 69 70.8 80.2 60 84.8C49.2 80.2 41 69 41 55.5V38.5L60 31Z"
      fill="#E5173F"
      fillOpacity="0.12"
      stroke="#E5173F"
      strokeWidth="1.4"
      strokeDasharray="3 3"
    />

    {/* Center Star */}
    <path
      d="M60 42L64.3 50.8L74 52.2L67 59L68.6 68.6L60 64L51.4 68.6L53 59L46 52.2L55.7 50.8L60 42Z"
      fill="#FBBF24"
      fillOpacity="0.25"
      stroke="#FBBF24"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Custom hand-crafted SVG illustration for Empty Streak:
 * A warm Indian diya / hearth bowl with a glowing crimson-gold flame ready to ignite.
 */
export const EmptyStreakIllustration: React.FC<IllustrationProps> = ({ className = 'w-28 h-28' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="60" cy="60" r="50" fill="#1F2126" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
    <circle cx="60" cy="56" r="36" fill="#FBBF24" fillOpacity="0.09" />

    {/* Outer Flame */}
    <path
      d="M60 24C60 24 78 41 78 57C78 67.5 69.9 76 60 76C50.1 76 42 67.5 42 57C42 48.5 47.5 40.5 52 35C52.5 40.5 56 43 56 43C54.5 34.5 60 24 60 24Z"
      fill="#E5173F"
      fillOpacity="0.22"
      stroke="#E5173F"
      strokeWidth="2"
      strokeLinejoin="round"
    />

    {/* Inner Gold Flame */}
    <path
      d="M60 42C60 42 69 50.5 69 59C69 64.2 65 68.5 60 68.5C55 68.5 51 64.2 51 59C51 50.5 60 42 60 42Z"
      fill="#FBBF24"
    />

    {/* Diya base */}
    <path
      d="M34 80H86C84 91 73.5 97 60 97C46.5 97 36 91 34 80Z"
      fill="#262930"
      stroke="#FBBF24"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <line x1="30" y1="80" x2="90" y2="80" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
