import { useEffect } from 'react';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { playScrollUnroll } from '@/audio/sfx';
import { IconArrowRight } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function Scroll() {
  const lang = useAppStore((s) => s.lang);
  const goToScene = useAppStore((s) => s.goToScene);
  const copy = STRINGS[lang].scroll;

  useEffect(() => {
    playScrollUnroll();
  }, []);

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="sr-only">
          {copy.greetingZh} — {copy.greetingEn}
        </h1>
        <p className="sr-only">{copy.subtitle}</p>
        <JourneyTrail scene="scroll" lang={lang} />
      </header>

      {/* The unrolled 3D handscroll remains live in center frame — no duplicate modal */}
      <footer className="scene-footer interactive">
        <button
          type="button"
          className="btn-primary"
          onClick={() => goToScene('lanterns')}
          data-testid="begin-night-btn"
        >
          <span>{copy.cta}</span>
          {lang === 'en' && (
            <span className="zh-body" style={{ fontSize: '0.92rem', opacity: 0.92 }}>
              / 开启灯会
            </span>
          )}
          <IconArrowRight />
        </button>
      </footer>
    </main>
  );
}
