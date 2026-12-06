import React, { useId } from 'react';

interface BrandLogoProps {
  variant?: 'header' | 'footer';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'header' }) => {
  const uid = useId().replace(/:/g, '');
  const isFooter = variant === 'footer';

  const goldGradId = `focGold-${uid}`;
  const riverGrad1Id = `focWave1-${uid}`;
  const riverGrad2Id = `focWave2-${uid}`;
  const coreGlowId = `focCore-${uid}`;
  const clipId = `focClip-${uid}`;

  return (
    <div className="flex items-center gap-3.5 sm:gap-4 text-left select-none">
      {/* Animated Emblem Badge */}
      <div className="relative shrink-0">
        {/* Ambient outer halo glow */}
        <div
          aria-hidden="true"
          className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-emerald-500/40 via-amber-400/45 to-cyan-400/40 blur-md opacity-70 group-hover:opacity-100 transition-opacity duration-500 animate-pulse-glow"
        />

        {/* Metallic gradient frame wrapper */}
        <div
          className={`relative rounded-2xl p-[1.5px] bg-gradient-to-br from-amber-300 via-emerald-400 to-cyan-400 shadow-lg shadow-emerald-950/30 group-hover:scale-105 transition-transform duration-300 ${
            isFooter ? 'w-13 h-13 sm:w-14 sm:h-14' : 'w-13 h-13 sm:w-15 sm:h-15'
          }`}
        >
          <div className="relative w-full h-full rounded-[14px] bg-delta-hero-nav shine-effect flex items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 64 64"
              className="w-10 h-10 sm:w-11 sm:h-11"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id={riverGrad1Id} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2dd4bf" />
                  <stop offset="50%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
                <linearGradient id={riverGrad2Id} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6ee7b7" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
                <radialGradient id={coreGlowId} cx="50%" cy="42%" r="50%">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <clipPath id={clipId}>
                  <rect x="10" y="10" width="44" height="44" rx="8" />
                </clipPath>
              </defs>

              {/* Soft Sunrise Horizon Glow Behind Lens */}
              <circle cx="32" cy="27" r="17" fill={`url(#${coreGlowId})`} />

              {/* Breathing Camera Viewfinder Corner Brackets */}
              <g className="animate-logo-focus">
                <path
                  d="M11 20V13.5C11 11.84 12.34 10.5 14 10.5H20.5"
                  stroke={`url(#${goldGradId})`}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M43.5 10.5H50C51.66 10.5 53 11.84 53 13.5V20"
                  stroke={`url(#${goldGradId})`}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M53 44V50.5C53 52.16 51.66 53.5 50 53.5H43.5"
                  stroke="#5eead4"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M20.5 53.5H14C12.34 53.5 11 52.16 11 50.5V44"
                  stroke="#5eead4"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </g>

              {/* Continuously Rotating Golden Shutter Aperture Ring */}
              <g className="animate-logo-spin">
                <circle
                  cx="32"
                  cy="27"
                  r="11.5"
                  stroke={`url(#${goldGradId})`}
                  strokeWidth="2.2"
                  strokeDasharray="11 5 4 5"
                />
                <circle
                  cx="32"
                  cy="27"
                  r="7.8"
                  stroke="#99f6e4"
                  strokeWidth="1.2"
                  strokeDasharray="6 4"
                  opacity="0.85"
                />
              </g>

              {/* Golden Sun / Lens Core */}
              <circle cx="32" cy="27" r="4.3" fill={`url(#${goldGradId})`} />
              <circle cx="30.6" cy="25.6" r="1.2" fill="#ffffff" opacity="0.85" />

              {/* Twinkling Star / Confluence Sparkle */}
              <path
                d="M45.5 16L46.3 18.2L48.5 19L46.3 19.8L45.5 22L44.7 19.8L42.5 19L44.7 18.2L45.5 16Z"
                fill="#fef08a"
                className="animate-logo-sparkle"
              />

              {/* Flowing Padma-Meghna-Dakatia Confluence Waves */}
              <g clipPath={`url(#${clipId})`}>
                <g className="animate-logo-wave">
                  <path
                    d="M6 42.5C12 38.5 18 38.5 24 42.5C30 46.5 36 46.5 42 42.5C48 38.5 54 38.5 60 42.5"
                    stroke={`url(#${riverGrad1Id})`}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8 48.5C14 45 20 45 26 48.5C32 52 38 52 44 48.5C50 45 56 45 62 48.5"
                    stroke={`url(#${riverGrad2Id})`}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Animated Brand Wordmark */}
      <div className="flex flex-col">
        <span
          className={`font-serif font-extrabold tracking-tight leading-tight transition-colors ${
            isFooter
              ? 'text-2xl text-white group-hover:text-amber-300'
              : 'text-xl sm:text-2xl xl:text-[31px] bg-gradient-to-r from-stone-950 via-emerald-950 to-teal-900 bg-clip-text text-transparent group-hover:from-emerald-900 group-hover:to-amber-700'
          }`}
        >
          ফ্রেম অব চাঁদপুর
        </span>
        <span
          className={`text-xs sm:text-sm xl:text-[15px] tracking-[0.14em] font-bold mt-0.5 flex items-center gap-2 ${
            isFooter ? 'text-emerald-300' : 'text-teal-800'
          }`}
        >
          <span>Frame Of Chandpur</span>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 shadow-xs" />
          </span>
        </span>
      </div>
    </div>
  );
};
