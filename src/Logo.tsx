/** Slashed zero: "ziro" ~ zero; the slash is the Z's diagonal, the oval is a coin. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="32" rx="14" ry="20" fill="none" stroke="currentColor" strokeWidth="6" />
      <line x1="21" y1="47" x2="43" y2="17" stroke="var(--orange)" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="wordmark">ziro</span>
    </span>
  );
}
