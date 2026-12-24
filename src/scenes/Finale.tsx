import { useEffect, useRef } from 'react';
import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { LetterCard } from '@/ui/LetterCard';
import { IconReplay, IconSpark } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function Finale() {
  const lang = useAppStore((s) => s.lang);
  const letterVisible = useAppStore((s) => s.letterVisible);
  const fireworkTrigger = useAppStore((s) => s.fireworkTrigger);
  const setLetterVisible = useAppStore((s) => s.setLetterVisible);
  const triggerFireworksShow = useAppStore((s) => s.triggerFireworksShow);
  const replay = useAppStore((s) => s.replay);
  const copy = STRINGS[lang].finale;

  const timerRef = useRef<number>(0);

  useEffect(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setLetterVisible(true);
    }, 12600);
    return () => window.clearTimeout(timerRef.current);
  }, [fireworkTrigger, setLetterVisible]);

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <JourneyTrail scene="finale" lang={lang} />
      </header>

      <footer className="scene-footer interactive">
        <div
          className="lacquer-bar"
          style={{
            display: 'flex',
            gap: '10px',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn-primary"
            onClick={() => setLetterVisible(true)}
            data-testid="open-letter-btn"
          >
            {copy.letterHeading}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={triggerFireworksShow}
          >
            <IconSpark />
            <span>{copy.watchAgain}</span>
          </button>
          <button type="button" className="btn-secondary" onClick={replay}>
            <IconReplay />
            <span>{copy.replay}</span>
          </button>
        </div>
      </footer>

      {letterVisible && (
        <LetterCard
          lang={lang}
          onClose={() => setLetterVisible(false)}
          onWatchAgain={triggerFireworksShow}
          onReplay={replay}
        />
      )}
    </main>
  );
}
