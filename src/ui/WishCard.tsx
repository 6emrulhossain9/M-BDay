import { useState, type CSSProperties, type PointerEvent } from 'react';
import { STRINGS, type Lang, type WishItem } from '@/strings';
import { Modal } from '@/ui/Modal';
import { WishArt } from '@/ui/WishArt';
import { SealStamp } from '@/ui/Ornaments';

interface WishCardProps {
  wish: WishItem;
  lang: Lang;
  onClose: () => void;
}

function WishFloralDivider() {
  return (
    <div className="wish-floral-divider" aria-hidden="true">
      <span className="wish-floral-line" />
      <svg viewBox="0 0 48 18" width="44" height="16">
        <path
          d="M2 9 C8 9 11 4 16 6 C18 7 18 9 20 9 M46 9 C40 9 37 4 32 6 C30 7 30 9 28 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <g transform="translate(24 9)">
          <circle cx="0" cy="-3.6" r="2.2" fill="#e894ae" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="3.4" cy="-1.1" r="2.2" fill="#e894ae" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="2.1" cy="3.0" r="2.2" fill="#e894ae" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="-2.1" cy="3.0" r="2.2" fill="#e894ae" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="-3.4" cy="-1.1" r="2.2" fill="#e894ae" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="0" cy="0" r="1.45" fill="#c98b32" />
        </g>
      </svg>
      <span className="wish-floral-line" />
    </div>
  );
}

export function WishCard({ wish, lang, onClose }: WishCardProps) {
  const copy = STRINGS[lang];
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - ny) * 11,
      ry: (nx - 0.5) * 13,
      sx: nx * 100,
      sy: ny * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  const frameStyle = {
    '--tilt-rx': `${tilt.rx.toFixed(2)}deg`,
    '--tilt-ry': `${tilt.ry.toFixed(2)}deg`,
    '--sheen-x': `${tilt.sx.toFixed(1)}%`,
    '--sheen-y': `${tilt.sy.toFixed(1)}%`,
  } as CSSProperties;

  return (
    <Modal
      titleId="wish-card-title"
      closeLabel={copy.close}
      onClose={onClose}
      className={`wish-note wish-theme-${wish.id}`}
    >

      <div className="wish-note-content">
        <div
          className={`wish-art-frame wish-art-parallax${tilt.active ? ' is-tilted' : ''}`}
          style={frameStyle}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div className="wish-art-viewport">
            {!imgFailed ? (
              <img
                src={`/art/wish-${wish.id}.jpg`}
                alt={`${wish.titleZh} illustration`}
                className="wish-art wish-art-img"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <WishArt id={wish.id} />
            )}
            <div className="wish-art-sheen" aria-hidden="true" />
          </div>
        </div>

        <WishFloralDivider />

        <div className="wish-note-heading">
          <h2 id="wish-card-title">{wish.titleZh}</h2>
          <SealStamp char="愿" />
        </div>
        <p className="wish-note-copy antique-script">
          {lang === 'zh' ? wish.zh : wish.en}
        </p>
        {lang === 'en' && <p className="wish-note-echo zh-body">{wish.zh}</p>}
        <button type="button" className="btn-primary" onClick={onClose}>
          {copy.lanterns.nextWish}
        </button>
      </div>
    </Modal>
  );
}
