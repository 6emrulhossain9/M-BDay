export interface FortuneDeckState {
  queue: number[];
  seenCount: number;
  lastDrawn: number | null;
}

export function shuffleIndices(
  count: number,
  rng: () => number = Math.random,
  avoidFirst: number | null = null,
): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (count > 1 && avoidFirst !== null && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(rng() * (count - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

export function createFortuneDeck(_count?: number): FortuneDeckState {
  return {
    queue: [],
    seenCount: 0,
    lastDrawn: null,
  };
}

export function drawNextFortune(
  count: number,
  state: FortuneDeckState,
  rng: () => number = Math.random,
): { item: number; nextState: FortuneDeckState } {
  if (count <= 0) {
    throw new Error('Fortune count must be positive');
  }
  let queue = state.queue.slice();
  if (queue.length === 0) {
    queue = shuffleIndices(count, rng, state.lastDrawn);
  }
  const item = queue.shift() as number;
  const seenCount = state.seenCount >= count ? 1 : state.seenCount + 1;
  return {
    item,
    nextState: {
      queue,
      seenCount,
      lastDrawn: item,
    },
  };
}
