import type { WishId, WishItem } from '@/strings';

interface ProgressDotsProps {
  total: number;
  litCount: number;
  label: string;
  wishes?: readonly WishItem[];
  openedWishIds?: readonly WishId[];
  revisitLabel?: string;
  onSelectWish?: (id: WishId, index: number) => void;
}

export function ProgressDots({
  total,
  litCount,
  label,
  wishes,
  openedWishIds,
  revisitLabel = 'Revisit wish',
  onSelectWish,
}: ProgressDotsProps) {
  const interactive = Boolean(wishes && openedWishIds && onSelectWish);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        flexWrap: 'wrap',
      }}
      aria-label={`${litCount} / ${total} ${label}`}
    >
      <div className="progress-dots" aria-hidden={!interactive}>
        {interactive && wishes && openedWishIds && onSelectWish
          ? wishes.map((wish, i) => {
              const isLit = openedWishIds.includes(wish.id);
              return (
                <button
                  key={wish.id}
                  type="button"
                  className="progress-dot-btn"
                  disabled={!isLit}
                  title={isLit ? wish.titleZh : undefined}
                  aria-label={isLit ? `${revisitLabel}: ${wish.titleZh}` : wish.titleZh}
                  onClick={() => onSelectWish(wish.id, i)}
                >
                  <span className={`progress-dot ${isLit ? 'lit' : ''}`} />
                </button>
              );
            })
          : Array.from({ length: total }).map((_, i) => (
              <span
                key={i}
                className={`progress-dot ${i < litCount ? 'lit' : ''}`}
              />
            ))}
      </div>
      <span className="progress-text">
        {litCount} / {total}
      </span>
    </div>
  );
}
