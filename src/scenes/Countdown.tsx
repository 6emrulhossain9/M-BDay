import { useEffect, useState } from 'react';
import { config } from '@/config';
import { getRemainingTime, parseUnlockAt } from '@/logic/countdown';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { PanelOrnaments } from '@/ui/Ornaments';

export function Countdown() {
  const lang = useAppStore((s) => s.lang);
  const unlockCountdown = useAppStore((s) => s.unlockCountdown);
  const copy = STRINGS[lang].countdown;
  const targetMs = parseUnlockAt(config.unlockAt);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (targetMs === null) {
      unlockCountdown();
      return undefined;
    }
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs) {
        unlockCountdown();
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [targetMs, unlockCountdown]);

  if (targetMs === null) return null;
  const rem = getRemainingTime(targetMs, nowMs);
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <main className="scene-layer" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        className="lacquer-bar interactive"
        style={{ position: 'relative', maxWidth: '420px', width: '92vw', textAlign: 'center', padding: '32px 22px' }}
      >
        <PanelOrnaments />
        <p className="zh-heading" style={{ fontSize: '1.25rem', marginBottom: '6px' }}>
          {copy.kicker}
        </p>
        <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', fontWeight: 600 }}>
          {copy.title}
        </h1>
        <p className="scene-subtitle">{copy.subtitle}</p>
        <div className="countdown-grid" role="timer" aria-live="off">
          <div className="countdown-cell">
            <span className="countdown-num">{rem.days}</span>
            <span className="countdown-unit">{copy.days}</span>
          </div>
          <div className="countdown-cell">
            <span className="countdown-num">{pad(rem.hours)}</span>
            <span className="countdown-unit">{copy.hours}</span>
          </div>
          <div className="countdown-cell">
            <span className="countdown-num">{pad(rem.minutes)}</span>
            <span className="countdown-unit">{copy.minutes}</span>
          </div>
          <div className="countdown-cell">
            <span className="countdown-num">{pad(rem.seconds)}</span>
            <span className="countdown-unit">{copy.seconds}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
