export function Emblem({ className = 'w-10 h-10', inverted = false }: { className?: string; inverted?: boolean }) {
  const outer = inverted ? '#FFFFFF' : '#0F2D52';
  const accent = '#EA6B20';
  const wave = inverted ? '#93C5FD' : '#0E7490';
  const innerBg = inverted ? '#0B1F3A' : '#FFFFFF';
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" stroke={outer} strokeWidth="2.5" fill={inverted ? 'rgba(255,255,255,0.08)' : '#EEF3F8'} />
      <circle cx="24" cy="24" r="18" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M24 10L34 15V24C34 30.2 29.7 35.6 24 37.5C18.3 35.6 14 30.2 14 24V15L24 10Z" fill={outer} />
      <path d="M18.5 23.5H29.5V19.2L24 16L18.5 19.2V23.5Z" fill={innerBg} />
      <rect x="20.5" y="20" width="2" height="3.5" fill={outer} />
      <rect x="23" y="19" width="2" height="4.5" fill={accent} />
      <rect x="25.5" y="20" width="2" height="3.5" fill={outer} />
      <path d="M17.5 27C19.2 25.8 21.1 25.8 22.8 27C24.5 28.2 26.4 28.2 28.1 27C29 26.4 29.8 26.2 30.5 26.3" stroke={wave} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M19 30.5C20.5 29.5 22.1 29.5 23.6 30.5C25.1 31.5 26.7 31.5 28.2 30.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}
