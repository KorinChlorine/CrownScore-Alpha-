export function BrandLogo({ size = 34, showWordmark = true, subtitle = '' }) {
  return (
    <div className="brand-lockup">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="brand-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="csLogoBg" x1="8" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#26174A" />
            <stop offset="55%" stopColor="#0D0918" />
            <stop offset="100%" stopColor="#1B0F36" />
          </linearGradient>
          <linearGradient id="csLogoGrad" x1="14" y1="14" x2="50" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5D0FE" />
            <stop offset="48%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
          <linearGradient id="csLogoRim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(245,208,254,0.65)" />
            <stop offset="50%" stopColor="rgba(168,85,247,0.22)" />
            <stop offset="100%" stopColor="rgba(139,92,246,0.55)" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill="url(#csLogoBg)"
          stroke="url(#csLogoRim)"
          strokeWidth="1.6"
        />
        <path
          d="M16 41.5L13 23L24 31L32 17L40 31L51 23L48 41.5H16Z"
          stroke="url(#csLogoGrad)"
          strokeWidth="2.6"
          strokeLinejoin="round"
          fill="rgba(168,85,247,0.16)"
        />
        <path
          d="M18 47.5H46"
          stroke="url(#csLogoGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="13.5" r="2.2" fill="#F5D0FE" />
        <circle cx="13" cy="19.5" r="1.7" fill="#C084FC" />
        <circle cx="51" cy="19.5" r="1.7" fill="#C084FC" />
      </svg>
      {showWordmark && (
        <div className="brand-text-wrap">
          <div className="brand-wordmark">
            Crown<span>Score</span>
          </div>
          {subtitle && <div className="brand-sub">{subtitle}</div>}
        </div>
      )}
    </div>
  );
}
