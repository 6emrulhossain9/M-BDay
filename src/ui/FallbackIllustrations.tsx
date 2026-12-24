const FIREWORKS = [
  { x: 300, y: 290, color: '#f2cf84', phase: '0ms' },
  { x: 660, y: 210, color: '#f4a6b8', phase: '220ms' },
  { x: 950, y: 325, color: '#ff9a50', phase: '440ms' },
] as const;

export function NoodleIllustration() {
  return (
    <svg
      className="fallback-hero"
      viewBox="0 0 360 280"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="noodle-halo">
          <stop stopColor="#f2cf84" stopOpacity=".28" />
          <stop offset="1" stopColor="#f2cf84" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="porcelain" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#fff6df" />
          <stop offset="1" stopColor="#d9bc86" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="150" r="128" fill="url(#noodle-halo)" />
      <g fill="none" stroke="#f4d9a1" strokeLinecap="round" opacity=".66">
        <path d="M128 104c-12-14 13-20 2-38" strokeWidth="3" />
        <path d="M175 97c-10-15 14-22 3-42" strokeWidth="2.5" />
        <path d="M218 105c-10-14 12-19 4-34" strokeWidth="2.5" />
      </g>
      <path d="M136 45 216 195M160 39 237 185" stroke="#b77a37" strokeWidth="7" strokeLinecap="round" />
      <path d="M136 45 216 195M160 39 237 185" stroke="#f1cd7b" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      <path
        d="M115 151c11-31 45-26 56-3 8 17-18 25-27 10-8-14 17-25 34-12 23 18-13 43-36 24-17-14-4-38 17-38 24 0 48 25 67 10"
        fill="none"
        stroke="#f8db96"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M69 153c5 58 47 93 111 93s106-35 111-93Z" fill="url(#porcelain)" stroke="#d8ae5e" strokeWidth="4" />
      <ellipse cx="180" cy="153" rx="111" ry="25" fill="#741326" stroke="#e8b44c" strokeWidth="5" />
      <ellipse cx="180" cy="150" rx="95" ry="17" fill="#4f2b24" />
      <path d="M94 184c31 29 141 31 172 0" fill="none" stroke="#b3122b" strokeWidth="5" opacity=".88" />
      <path d="M125 219c30 14 80 14 110 0" fill="none" stroke="#e8b44c" strokeWidth="3" opacity=".8" />
    </svg>
  );
}

export function FortuneIllustration() {
  return (
    <svg
      className="fallback-hero"
      viewBox="0 0 360 280"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="fortune-halo">
          <stop stopColor="#e8b44c" stopOpacity=".3" />
          <stop offset="1" stopColor="#e8b44c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bamboo" x1="0" x2="1">
          <stop stopColor="#81532f" />
          <stop offset=".4" stopColor="#d3a457" />
          <stop offset="1" stopColor="#714323" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="151" r="128" fill="url(#fortune-halo)" />
      <g stroke="#d5ac67" strokeWidth="8" strokeLinecap="round" opacity=".92">
        <path d="M115 127V69" />
        <path d="M136 124V51" />
        <path d="M157 122V75" />
        <path d="M178 120V34" stroke="#f4d38a" strokeWidth="10" />
        <path d="M199 122V63" />
        <path d="M220 124V48" />
        <path d="M241 127V75" />
      </g>
      <g fill="#8f5d35" opacity=".9">
        <circle cx="115" cy="69" r="4" />
        <circle cx="136" cy="51" r="4" />
        <circle cx="157" cy="75" r="4" />
        <circle cx="199" cy="63" r="4" />
        <circle cx="220" cy="48" r="4" />
        <circle cx="241" cy="75" r="4" />
      </g>
      <rect x="111" y="115" width="138" height="128" rx="42" fill="url(#bamboo)" stroke="#edc66d" strokeWidth="4" />
      <path d="M118 151h124M118 206h124" stroke="#f0cf7d" strokeWidth="3" opacity=".78" />
      <path d="M128 125v108M232 125v108" stroke="#59351f" strokeWidth="2" opacity=".55" />
      <ellipse cx="180" cy="117" rx="72" ry="18" fill="#a5753e" stroke="#f2d28b" strokeWidth="4" />
      <ellipse cx="180" cy="116" rx="57" ry="11" fill="#422a20" />
      <rect x="168" y="29" width="20" height="107" rx="8" fill="#f6e7c8" stroke="#b3122b" strokeWidth="3" />
      <path d="M171 58h14M171 105h14" stroke="#b3122b" strokeWidth="2" />
    </svg>
  );
}

export function FireworksIllustration({ trigger }: { trigger: number }) {
  return (
    <svg
      className="fallback-fireworks"
      viewBox="0 0 1200 760"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {FIREWORKS.map((burst) => (
        <g
          key={`${trigger}-${burst.x}`}
          className="fallback-firework-burst"
          style={{ animationDelay: burst.phase }}
          transform={`translate(${burst.x} ${burst.y})`}
        >
          <circle r="18" fill={burst.color} opacity=".45" />
          {Array.from({ length: 16 }, (_, ray) => {
            const angle = (ray / 16) * Math.PI * 2;
            const inner = 24;
            const outer = ray % 2 === 0 ? 94 : 72;
            const x1 = Math.cos(angle) * inner;
            const y1 = Math.sin(angle) * inner;
            const x2 = Math.cos(angle) * outer;
            const y2 = Math.sin(angle) * outer;
            return (
              <g key={ray}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={burst.color} strokeWidth="3" strokeLinecap="round" />
                <circle cx={x2} cy={y2} r={ray % 3 === 0 ? 5 : 3.5} fill="#fff0c9" />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
