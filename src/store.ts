import { create } from 'zustand';
import { config } from '@/config';
import { getUnlockStatus } from '@/logic/countdown';
import {
  createFortuneDeck,
  drawNextFortune,
  type FortuneDeckState,
} from '@/logic/fortunes';
import { FORTUNES, type Lang, WISHES, type WishId } from '@/strings';

export type SceneId =
  | 'loading'
  | 'countdown'
  | 'envelope'
  | 'scroll'
  | 'lanterns'
  | 'noodles'
  | 'fortune'
  | 'cake'
  | 'finale';

export const TOTAL_CANDLES = 6;
export const TOTAL_LANTERNS = WISHES.length;
export const MIN_LANTERNS_TO_CONTINUE = 3;

export interface SceneStoreState {
  scene: SceneId;
  transitionLocked: boolean;
  lang: Lang;
  muted: boolean;
  announcement: string;
  envelopeOpened: boolean;
  openedWishIds: WishId[];
  activeWishId: WishId | null;
  skyShimmerActive: boolean;
  noodleProgress: number;
  noodleComplete: boolean;
  fortuneDeck: FortuneDeckState;
  currentFortuneId: number | null;
  fortuneShaking: boolean;
  fortuneTapNonce: number;
  wishMade: boolean;
  candlesLit: boolean[];
  blowIntensity: number;
  cakeAllOut: boolean;
  fireworkTrigger: number;
  fireworkBurstCount: number;
  letterVisible: boolean;
  finishLoading: (nowMs?: number, search?: string) => void;
  unlockCountdown: () => void;
  goToScene: (target: SceneId) => boolean;
  setTransitionLocked: (locked: boolean) => void;
  setLang: (lang: Lang) => void;
  toggleMute: () => void;
  announce: (text: string) => void;
  setEnvelopeOpened: (opened: boolean) => void;
  openWish: (id: WishId) => void;
  closeWish: () => void;
  setNoodleProgress: (value: number) => void;
  startFortuneShake: () => void;
  requestFortuneTap: () => void;
  completeFortuneDraw: (rng?: () => number) => number;
  makeWish: () => void;
  extinguishNextCandle: () => boolean;
  extinguishCandle: (index: number) => boolean;
  setBlowIntensity: (value: number) => void;
  triggerFireworksShow: () => void;
  incrementFireworkBurst: () => void;
  setLetterVisible: (visible: boolean) => void;
  replay: () => void;
}

const ALLOWED_TRANSITIONS: Record<SceneId, readonly SceneId[]> = {
  loading: ['countdown', 'envelope'],
  countdown: ['envelope'],
  envelope: ['scroll'],
  scroll: ['lanterns'],
  lanterns: ['noodles'],
  noodles: ['fortune'],
  fortune: ['cake'],
  cake: ['finale'],
  finale: ['envelope'],
};

export function isTransitionAllowed(from: SceneId, to: SceneId): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

function initialCandles(): boolean[] {
  return Array.from({ length: TOTAL_CANDLES }, () => true);
}

function buildResetFields() {
  return {
    scene: 'envelope' as SceneId,
    transitionLocked: false,
    announcement: '',
    envelopeOpened: false,
    openedWishIds: [] as WishId[],
    activeWishId: null as WishId | null,
    skyShimmerActive: false,
    noodleProgress: 0,
    noodleComplete: false,
    fortuneDeck: createFortuneDeck(FORTUNES.length),
    currentFortuneId: null as number | null,
    fortuneShaking: false,
    fortuneTapNonce: 0,
    wishMade: false,
    candlesLit: initialCandles(),
    blowIntensity: 0,
    cakeAllOut: false,
    fireworkTrigger: 0,
    fireworkBurstCount: 0,
    letterVisible: false,
  };
}

export const useAppStore = create<SceneStoreState>((set, get) => ({
  scene: 'loading',
  transitionLocked: false,
  lang: 'en',
  muted: false,
  announcement: '',
  envelopeOpened: false,
  openedWishIds: [],
  activeWishId: null,
  skyShimmerActive: false,
  noodleProgress: 0,
  noodleComplete: false,
  fortuneDeck: createFortuneDeck(FORTUNES.length),
  currentFortuneId: null,
  fortuneShaking: false,
  fortuneTapNonce: 0,
  wishMade: false,
  candlesLit: initialCandles(),
  blowIntensity: 0,
  cakeAllOut: false,
  fireworkTrigger: 0,
  fireworkBurstCount: 0,
  letterVisible: false,

  finishLoading: (nowMs = Date.now(), search?: string) => {
    const state = get();
    if (state.scene !== 'loading') return;
    const query =
      search ?? (typeof window !== 'undefined' ? window.location.search : '');
    const status = getUnlockStatus(config.unlockAt, nowMs, query);
    set({
      scene: status.locked ? 'countdown' : 'envelope',
      transitionLocked: false,
    });
  },

  unlockCountdown: () => {
    const state = get();
    if (state.scene !== 'countdown') return;
    set({ scene: 'envelope', transitionLocked: false });
  },

  goToScene: (target: SceneId) => {
    const state = get();
    if (state.transitionLocked) return false;
    if (!isTransitionAllowed(state.scene, target)) return false;
    set({
      scene: target,
      transitionLocked: false,
      activeWishId: null,
      blowIntensity: 0,
    });
    return true;
  },

  setTransitionLocked: (locked: boolean) => set({ transitionLocked: locked }),

  setLang: (lang: Lang) => set({ lang }),

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  announce: (text: string) => set({ announcement: text }),

  setEnvelopeOpened: (opened: boolean) => set({ envelopeOpened: opened }),

  openWish: (id: WishId) => {
    const state = get();
    if (state.scene !== 'lanterns' || state.transitionLocked) return;
    if (state.activeWishId !== null) return;
    const already = state.openedWishIds.includes(id);
    const nextOpened = already
      ? state.openedWishIds
      : [...state.openedWishIds, id];
    set({
      activeWishId: id,
      openedWishIds: nextOpened,
      skyShimmerActive: nextOpened.length === TOTAL_LANTERNS,
    });
  },

  closeWish: () => set({ activeWishId: null }),

  setNoodleProgress: (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    const current = get().noodleProgress;
    // Progress never drops back so the noodle can never break or fail
    const next = Math.max(current, clamped);
    set({
      noodleProgress: next,
      noodleComplete: next >= 1,
    });
  },

  startFortuneShake: () => {
    const state = get();
    if (state.fortuneShaking) return;
    set({ fortuneShaking: true });
  },

  requestFortuneTap: () =>
    set((s) =>
      s.scene === 'fortune' && !s.fortuneShaking
        ? { fortuneTapNonce: s.fortuneTapNonce + 1 }
        : s,
    ),

  completeFortuneDraw: (rng = Math.random) => {
    const state = get();
    const { item, nextState } = drawNextFortune(
      FORTUNES.length,
      state.fortuneDeck,
      rng,
    );
    set({
      fortuneDeck: nextState,
      currentFortuneId: item,
      fortuneShaking: false,
    });
    return item;
  },

  makeWish: () => set({ wishMade: true }),

  extinguishNextCandle: () => {
    const state = get();
    const idx = state.candlesLit.findIndex(Boolean);
    if (idx === -1) return false;
    return state.extinguishCandle(idx);
  },

  extinguishCandle: (index: number) => {
    const state = get();
    if (index < 0 || index >= state.candlesLit.length) return false;
    if (!state.candlesLit[index]) return false;
    const next = state.candlesLit.slice();
    next[index] = false;
    const allOut = next.every((lit) => !lit);
    set({
      candlesLit: next,
      cakeAllOut: allOut,
      blowIntensity: allOut ? 0 : state.blowIntensity,
    });
    return allOut;
  },

  setBlowIntensity: (value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    set({ blowIntensity: clamped });
  },

  triggerFireworksShow: () =>
    set((s) => ({
      fireworkTrigger: s.fireworkTrigger + 1,
      letterVisible: false,
    })),

  incrementFireworkBurst: () =>
    set((s) => ({ fireworkBurstCount: s.fireworkBurstCount + 1 })),

  setLetterVisible: (visible: boolean) => set({ letterVisible: visible }),

  replay: () => set(buildResetFields()),
}));
