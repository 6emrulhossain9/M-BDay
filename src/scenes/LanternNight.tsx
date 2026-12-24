import { useMemo } from 'react';
import { computeLanternLayout } from '@/logic/layout';
import { useViewport } from '@/hooks/useViewport';
import { STRINGS, WISHES, type WishId } from '@/strings';
import {
  MIN_LANTERNS_TO_CONTINUE,
  TOTAL_LANTERNS,
  useAppStore,
} from '@/store';
import { playChime } from '@/audio/sfx';
import { ProgressDots } from '@/ui/ProgressDots';
import { WishCard } from '@/ui/WishCard';
import { IconArrowRight } from '@/ui/Icons';
import { JourneyTrail } from '@/ui/JourneyTrail';

export function LanternNight() {
  const lang = useAppStore((s) => s.lang);
  const openedWishIds = useAppStore((s) => s.openedWishIds);
  const activeWishId = useAppStore((s) => s.activeWishId);
  const skyShimmerActive = useAppStore((s) => s.skyShimmerActive);
  const openWish = useAppStore((s) => s.openWish);
  const closeWish = useAppStore((s) => s.closeWish);
  const goToScene = useAppStore((s) => s.goToScene);
  const announce = useAppStore((s) => s.announce);
  const viewport = useViewport();
  const copy = STRINGS[lang].lanterns;

  const layout = useMemo(
    () =>
      computeLanternLayout({
        width: viewport.width,
        height: viewport.height,
        safeTop: viewport.safeTop,
        safeBottom: viewport.safeBottom,
        safeLeft: viewport.safeLeft,
        safeRight: viewport.safeRight,
      }),
    [
      viewport.width,
      viewport.height,
      viewport.safeTop,
      viewport.safeBottom,
      viewport.safeLeft,
      viewport.safeRight,
    ],
  );

  const activeWish = useMemo(
    () => WISHES.find((w) => w.id === activeWishId) ?? null,
    [activeWishId],
  );

  const handleOpen = (id: WishId, idx: number) => {
    playChime(0.88 + idx * 0.06);
    openWish(id);
    const wish = WISHES[idx];
    if (wish) {
      announce(`${wish.titleZh}: ${lang === 'zh' ? wish.zh : wish.en}`);
    }
  };

  const count = openedWishIds.length;
  const canContinue = count >= MIN_LANTERNS_TO_CONTINUE;

  return (
    <main className="scene-layer">
      <header className="scene-header">
        <h1 className="zh-heading">{copy.headingZh}</h1>
        <p className="scene-subtitle">
          {skyShimmerActive ? copy.allShimmer : copy.hint}
        </p>
        <JourneyTrail scene="lanterns" lang={lang} />
      </header>

      {/* Accessible HTML hit targets aligned only with lanterns still floating in reach */}
      {!activeWish && (
        <div className="lantern-hit-layer" role="group" aria-label={copy.headingZh}>
          {WISHES.map((wish, idx) => {
            const isOpened = openedWishIds.includes(wish.id);
            if (isOpened) return null;
            const pos = layout[idx];
            return (
              <button
                key={wish.id}
                type="button"
                className="lantern-hit"
                style={{
                  left: `${pos.screenX}px`,
                  top: `${pos.screenY}px`,
                  width: `${pos.tapSizePx}px`,
                  height: `${pos.tapSizePx}px`,
                }}
                aria-label={`${copy.openLanternSr}: ${wish.titleZh}`}
                onClick={() => handleOpen(wish.id, idx)}
                data-testid={`lantern-btn-${wish.id}`}
              >
                <span className="lantern-whisper" aria-hidden="true">
                  {wish.titleZh}
                </span>
                <span className="sr-only">{wish.titleZh}</span>
              </button>
            );
          })}
        </div>
      )}

      <footer className="scene-footer interactive">
        <div
          className="lacquer-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <ProgressDots
            total={TOTAL_LANTERNS}
            litCount={count}
            label={copy.progressLabel}
            wishes={WISHES}
            openedWishIds={openedWishIds}
            revisitLabel={copy.revisitWishSr}
            onSelectWish={handleOpen}
          />
          {canContinue && (
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: '42px', padding: '8px 18px', fontSize: '0.95rem' }}
              onClick={() => goToScene('noodles')}
              data-testid="lanterns-continue-btn"
            >
              <span>{copy.cta}</span>
              <IconArrowRight />
            </button>
          )}
        </div>
      </footer>

      {activeWish && (
        <WishCard wish={activeWish} lang={lang} onClose={closeWish} />
      )}
    </main>
  );
}
