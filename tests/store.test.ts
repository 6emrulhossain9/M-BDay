import { describe, expect, it } from 'vitest';
import { isTransitionAllowed, TOTAL_CANDLES, useAppStore } from '@/store';
import { getUnlockStatus } from '@/logic/countdown';

describe('state machine store', () => {
  it('allows only forward scene transitions and supports full replay reset', () => {
    const store = useAppStore.getState();
    store.replay();
    expect(useAppStore.getState().scene).toBe('envelope');

    expect(isTransitionAllowed('envelope', 'scroll')).toBe(true);
    expect(isTransitionAllowed('envelope', 'finale')).toBe(false);
    expect(store.goToScene('finale')).toBe(false);

    expect(store.goToScene('scroll')).toBe(true);
    expect(store.goToScene('lanterns')).toBe(true);
    store.openWish('moon');
    store.closeWish();
    expect(useAppStore.getState().openedWishIds).toContain('moon');

    expect(store.goToScene('noodles')).toBe(true);
    store.setNoodleProgress(0.6);
    store.setNoodleProgress(0.2);
    // Progress never drops
    expect(useAppStore.getState().noodleProgress).toBe(0.6);
    store.setNoodleProgress(1);
    expect(useAppStore.getState().noodleComplete).toBe(true);

    expect(store.goToScene('fortune')).toBe(true);
    store.completeFortuneDraw();
    expect(store.goToScene('cake')).toBe(true);
    for (let i = 0; i < TOTAL_CANDLES; i += 1) {
      store.extinguishNextCandle();
    }
    expect(useAppStore.getState().cakeAllOut).toBe(true);
    expect(store.goToScene('finale')).toBe(true);

    store.replay();
    const after = useAppStore.getState();
    expect(after.scene).toBe('envelope');
    expect(after.openedWishIds).toHaveLength(0);
    expect(after.noodleProgress).toBe(0);
    expect(after.candlesLit.every(Boolean)).toBe(true);
    expect(after.cakeAllOut).toBe(false);
  });

  it('locks transitions while animating', () => {
    const store = useAppStore.getState();
    store.replay();
    store.setTransitionLocked(true);
    expect(store.goToScene('scroll')).toBe(false);
    store.setTransitionLocked(false);
    expect(store.goToScene('scroll')).toBe(true);
  });

  it('parses unlockAt countdown and preview bypass safely', () => {
    const future = '2030-12-29T00:00:00+08:00';
    expect(getUnlockStatus(future, Date.parse('2026-12-23T00:00:00Z')).locked).toBe(true);
    expect(
      getUnlockStatus(future, Date.parse('2026-12-23T00:00:00Z'), '?preview=1')
        .locked,
    ).toBe(false);
    expect(getUnlockStatus('not-a-date', Date.now()).locked).toBe(false);
    expect(getUnlockStatus(null, Date.now()).locked).toBe(false);
  });
});
