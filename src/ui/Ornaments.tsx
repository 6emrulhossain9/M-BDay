export function CornerLattice({ className }: { className: string }) {
  return (
    <svg
      className={`ornament-corner ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M1 23V1h22" />
      <path d="M5 17V5h12" />
      <path d="M5 11h6V5" />
    </svg>
  );
}

export function PanelOrnaments() {
  return (
    <>
      <CornerLattice className="ornament-tl" />
      <CornerLattice className="ornament-tr" />
      <CornerLattice className="ornament-bl" />
      <CornerLattice className="ornament-br" />
    </>
  );
}

export function SealStamp({ char }: { char: string }) {
  return (
    <span className="seal-stamp" aria-hidden="true">
      {char}
    </span>
  );
}
