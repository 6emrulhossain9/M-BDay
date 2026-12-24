import { STRINGS, type Lang } from '@/strings';
import type { SceneId } from '@/store';

const CHAPTER_ORDER = [
  'envelope',
  'scroll',
  'lanterns',
  'noodles',
  'fortune',
  'cake',
  'finale',
] as const;

type ChapterScene = (typeof CHAPTER_ORDER)[number];

interface JourneyTrailProps {
  scene: SceneId;
  lang: Lang;
}

export function JourneyTrail({ scene, lang }: JourneyTrailProps) {
  const idx = CHAPTER_ORDER.indexOf(scene as ChapterScene);
  if (idx === -1) return null;
  const chapters = STRINGS[lang].chapters;
  const currentLabel = chapters[CHAPTER_ORDER[idx]];

  return (
    <div
      className="journey-trail"
      role="status"
      aria-label={`${chapters.ariaLabel}: ${idx + 1} / ${CHAPTER_ORDER.length} ${currentLabel}`}
    >
      {CHAPTER_ORDER.map((step, i) => (
        <span key={step} className="journey-step" aria-hidden="true">
          <span
            className={`journey-pip ${i < idx ? 'done' : i === idx ? 'active' : ''}`}
          />
        </span>
      ))}
      <span className="journey-label">{currentLabel}</span>
    </div>
  );
}
