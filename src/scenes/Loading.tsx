import { useEffect, useState } from 'react';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';

export function Loading({ ready }: { ready: boolean }) {
  const lang = useAppStore((s) => s.lang);
  const copy = STRINGS[lang].loading;
  const [fill, setFill] = useState(18);

  useEffect(() => {
    const t = window.setInterval(() => {
      setFill((prev) => (ready ? 100 : Math.min(92, prev + 12)));
    }, 200);
    return () => window.clearInterval(t);
  }, [ready]);

  return (
    <div
      className={`loading-screen ${ready ? 'fade-out' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={copy.srLabel}
    >
      <div className="loading-seal-wrap">
        <svg width="100" height="100" viewBox="0 0 96 96" aria-hidden="true">
          <defs>
            <clipPath id="seal-fill-clip">
              <rect
                x="0"
                y={96 - (fill / 100) * 96}
                width="96"
                height="96"
              />
            </clipPath>
          </defs>
          <rect
            x="8"
            y="8"
            width="80"
            height="80"
            rx="8"
            fill="rgba(168, 24, 43, 0.14)"
            stroke="#E4B861"
            strokeWidth="2.4"
          />
          <rect
            x="15"
            y="15"
            width="66"
            height="66"
            rx="4"
            fill="none"
            stroke="rgba(228, 184, 97, 0.52)"
            strokeWidth="1.2"
          />
          <text
            x="48"
            y="63"
            textAnchor="middle"
            fontSize="50"
            fontFamily='"Ma Shan Zheng", "Noto Serif SC", serif'
            fill="rgba(228, 184, 97, 0.28)"
          >
            寿
          </text>
          <g clipPath="url(#seal-fill-clip)">
            <rect x="8" y="8" width="80" height="80" rx="8" fill="#A8182B" opacity="0.94" />
            <rect
              x="15"
              y="15"
              width="66"
              height="66"
              rx="4"
              fill="none"
              stroke="rgba(245, 219, 158, 0.6)"
              strokeWidth="1.2"
            />
            <text
              x="48"
              y="63"
              textAnchor="middle"
              fontSize="50"
              fontFamily='"Ma Shan Zheng", "Noto Serif SC", serif'
              fill="#FBF5E8"
            >
              寿
            </text>
          </g>
        </svg>
      </div>
      <p className="loading-caption">{copy.subtitle}</p>
    </div>
  );
}
