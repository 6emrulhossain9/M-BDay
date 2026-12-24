import { describe, expect, it } from 'vitest';
import { computeLanternLayout } from '@/logic/layout';

const SIZES = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
  { width: 320, height: 568, safeTop: 47, safeBottom: 34 },
  { width: 844, height: 390, safeLeft: 44, safeRight: 44 },
];

describe('lantern layout', () => {
  for (const vp of SIZES) {
    it(`keeps all 8 lanterns visible, >=48px, and non-overlapping on ${vp.width}x${vp.height}`, () => {
      const items = computeLanternLayout(vp);
      expect(items).toHaveLength(8);

      for (const item of items) {
        expect(item.tapSizePx).toBeGreaterThanOrEqual(48);
        expect(item.screenX - item.tapSizePx * 0.25).toBeGreaterThanOrEqual(0);
        expect(item.screenX + item.tapSizePx * 0.25).toBeLessThanOrEqual(
          vp.width,
        );
        expect(item.screenY - item.tapSizePx * 0.25).toBeGreaterThanOrEqual(0);
        expect(item.screenY + item.tapSizePx * 0.25).toBeLessThanOrEqual(
          vp.height,
        );
        expect(item.screenY - item.tapSizePx * 0.5).toBeGreaterThanOrEqual(
          (vp.safeTop ?? 0) + 56,
        );
        expect(item.screenY + item.tapSizePx * 0.5).toBeLessThanOrEqual(
          vp.height - (vp.safeBottom ?? 0) - 56,
        );
      }

      for (let i = 0; i < items.length; i += 1) {
        for (let j = i + 1; j < items.length; j += 1) {
          const dx = items[i].screenX - items[j].screenX;
          const dy = items[i].screenY - items[j].screenY;
          const dist = Math.hypot(dx, dy);
          expect(dist).toBeGreaterThanOrEqual(
            Math.min(items[i].tapSizePx, items[j].tapSizePx) * 0.92,
          );
        }
      }
    });
  }
});
