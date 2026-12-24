import { describe, expect, it } from 'vitest';
import { createFortuneDeck, drawNextFortune } from '@/logic/fortunes';
import { FORTUNES } from '@/strings';

function makeSeededRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('fortunes deck', () => {
  it('provides a title and localized message for every fortune', () => {
    expect(FORTUNES).toHaveLength(8);
    for (const fortune of FORTUNES) {
      expect(fortune.titleZh.trim().length).toBeGreaterThan(0);
      expect(fortune.zh.trim().length).toBeGreaterThan(0);
      expect(fortune.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('draws all 8 fortunes before repeating any', () => {
    const rng = makeSeededRng(123);
    let deck = createFortuneDeck(8);
    const seen = new Set<number>();
    for (let i = 0; i < 8; i += 1) {
      const { item, nextState } = drawNextFortune(8, deck, rng);
      seen.add(item);
      deck = nextState;
    }
    expect(seen.size).toBe(8);
    expect(deck.seenCount).toBe(8);
  });

  it('never shows the same fortune twice in a row across reshuffles', () => {
    const rng = makeSeededRng(7);
    let deck = createFortuneDeck(8);
    let prev: number | null = null;
    for (let i = 0; i < 64; i += 1) {
      const { item, nextState } = drawNextFortune(8, deck, rng);
      if (prev !== null) {
        expect(item).not.toBe(prev);
      }
      prev = item;
      deck = nextState;
    }
  });
});
