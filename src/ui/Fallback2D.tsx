import { STRINGS, WISHES } from '@/strings';
import { useAppStore } from '@/store';
import { getDisplayName } from '@/config';
import {
  FireworksIllustration,
  FortuneIllustration,
  NoodleIllustration,
} from '@/ui/FallbackIllustrations';

/**
 * Full, serene 2D CSS/SVG Lantern Festival backdrop rendered if WebGL is
 * unavailable or loses context, so the entire birthday journey always works.
 */
export function Fallback2D() {
  const scene = useAppStore((s) => s.scene);
  const lang = useAppStore((s) => s.lang);
  const openedWishIds = useAppStore((s) => s.openedWishIds);
  const candlesLit = useAppStore((s) => s.candlesLit);
  const fireworkTrigger = useAppStore((s) => s.fireworkTrigger);
  const triggerFireworksShow = useAppStore((s) => s.triggerFireworksShow);
  const copy = STRINGS[lang];

  return (
    <div
      className="canvas-host"
      style={{
        backgroundImage:
          'url("/art/festival-sky.jpg"), radial-gradient(circle at 72% 20%, rgba(228, 184, 97, 0.24) 0%, rgba(18, 45, 58, 0.78) 32%, #071520 68%, #040b12 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        overflow: 'hidden',
      }}
      data-testid="fallback-2d"
      onClick={(event) => {
        if (scene === 'finale' && event.target === event.currentTarget) {
          triggerFireworksShow();
        }
      }}
    >
      {/* Center illustration for active scene */}
      {scene === 'envelope' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -52%)',
            width: '240px',
            height: '66px',
            borderRadius: '33px',
            border: '2px solid #d8b266',
            background: 'linear-gradient(180deg, #efe0bd 0%, #d3ba8a 100%)',
            boxShadow: '0 22px 50px rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '68px',
              background: 'linear-gradient(180deg, #b81d32 0%, #7d1020 100%)',
              borderLeft: '2px solid #e4b861',
              borderRight: '2px solid #e4b861',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 35%, #8de0c6 0%, #3d8e77 100%)',
                border: '2px solid #e4b861',
              }}
            />
          </div>
        </div>
      )}

      {scene === 'scroll' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '48%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'min(86vw, 390px)',
            padding: '32px 24px',
            borderRadius: '4px',
            border: '2px solid #c99a4b',
            backgroundImage: 'url("/art/letter-paper.jpg")',
            backgroundSize: 'cover',
            color: '#2b1b12',
            textAlign: 'center',
            boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display-zh)',
              fontSize: '3.2rem',
              color: '#991929',
              letterSpacing: '0.14em',
            }}
          >
            {copy.scroll.greetingZh}
          </div>
          <div
            style={{
              marginTop: '10px',
              fontSize: '1.45rem',
              fontStyle: 'italic',
              fontWeight: 500,
            }}
          >
            {copy.scroll.greetingEn.replace('Feng Meng', getDisplayName())}
          </div>
          <div style={{ marginTop: '8px', fontSize: '0.92rem', color: '#6b4f3a' }}>
            {copy.scroll.subtitle}
          </div>
        </div>
      )}

      {scene === 'lanterns' &&
        WISHES.map((w, idx) => {
          const isOpened = openedWishIds.includes(w.id);
          const left = idx % 2 === 0 ? 28 + (idx % 4) * 14 : 72 - (idx % 4) * 10;
          const top = 26 + Math.floor(idx / 2) * 15 - (isOpened ? 16 : 0);
          return (
            <div
              key={w.id}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${left}%`,
                top: `${top}%`,
                transform: 'translate(-50%, -50%)',
                width: '44px',
                height: '56px',
                borderRadius: '20px',
                background:
                  'radial-gradient(circle at 50% 45%, #FFAA4C 0%, #CA263D 62%, #720D1C 100%)',
                border: '2px solid #E4B861',
                boxShadow: '0 0 24px rgba(242, 138, 62, 0.55)',
                opacity: isOpened ? 0.55 : 1,
                transition: 'top 900ms ease-out, opacity 600ms ease-out',
              }}
            />
          );
        })}

      {scene === 'noodles' && <NoodleIllustration />}
      {scene === 'fortune' && <FortuneIllustration />}
      {scene === 'finale' && <FireworksIllustration trigger={fireworkTrigger} />}

      {scene === 'cake' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '44%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: '12px', marginBottom: '2px' }}>
            {candlesLit.map((lit, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  style={{
                    width: '8px',
                    height: '14px',
                    borderRadius: '50% 50% 50% 50% / 70% 70% 30% 30%',
                    background: lit ? '#FFBC54' : 'transparent',
                    boxShadow: lit ? '0 0 12px #F28A3E' : 'none',
                  }}
                />
                <div style={{ width: '8px', height: '24px', background: '#F6EAD4', borderRadius: '2px' }} />
              </div>
            ))}
          </div>
          <div style={{ width: '112px', height: '26px', background: '#F6EAD4', borderRadius: '6px 6px 0 0', borderBottom: '4px solid #E4B861' }} />
          <div style={{ width: '152px', height: '36px', background: '#941729', borderBottom: '4px solid #E4B861' }} />
          <div style={{ width: '196px', height: '42px', background: '#F6EAD4', borderRadius: '0 0 6px 6px', borderBottom: '6px solid #E4B861' }} />
        </div>
      )}

      <span className="sr-only">{copy.fallbackNotice}</span>
    </div>
  );
}
