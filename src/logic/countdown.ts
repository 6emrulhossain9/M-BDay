export interface UnlockStatus {
  targetMs: number | null;
  locked: boolean;
}

export interface RemainingTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export function parseUnlockAt(
  unlockAt: string | null | undefined,
): number | null {
  if (!unlockAt || typeof unlockAt !== 'string') return null;
  const trimmed = unlockAt.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getUnlockStatus(
  unlockAt: string | null | undefined,
  nowMs: number,
  search = '',
): UnlockStatus {
  const targetMs = parseUnlockAt(unlockAt);
  if (targetMs === null) {
    return { targetMs: null, locked: false };
  }
  const params = new URLSearchParams(search);
  const bypass = params.get('preview') === '1';
  if (bypass || nowMs >= targetMs) {
    return { targetMs, locked: false };
  }
  return { targetMs, locked: true };
}

export function getRemainingTime(
  targetMs: number,
  nowMs: number,
): RemainingTime {
  const totalMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.ceil(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs };
}
