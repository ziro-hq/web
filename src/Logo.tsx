/** Bridge mark: parallel request and settlement bars linked by a diagonal x402 slash. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M11 11 H34.4 L27.75 20.5 H11 Z" fill="currentColor" />
      <path d="M40.4 11 H53 L23.6 53 H11 Z" fill="var(--orange)" />
      <path d="M36.25 43.5 H53 V53 H29.6 Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      <span className="wordmark">ziro</span>
    </span>
  );
}
