export interface BlowDetectorConfig {
  calibrationMs: number;
  sustainMs: number;
  candleIntervalMs: number;
  relaxAfterMs: number;
  relaxStepMs: number;
  relaxFactor: number;
  baseMinRms: number;
  floorMultiplier: number;
  relaxedMinRms: number;
  relaxedFloorMultiplier: number;
  minLowFreqRatio: number;
}

export const DEFAULT_BLOW_CONFIG: BlowDetectorConfig = {
  calibrationMs: 1000,
  sustainMs: 120,
  candleIntervalMs: 180,
  relaxAfterMs: 5000,
  relaxStepMs: 2000,
  relaxFactor: 0.8,
  baseMinRms: 0.06,
  floorMultiplier: 3,
  relaxedMinRms: 0.025,
  relaxedFloorMultiplier: 1.8,
  minLowFreqRatio: 0.5,
};

export type BlowPhase = 'calibrating' | 'listening';

export interface BlowDetectorState {
  phase: BlowPhase;
  elapsedCalibrationMs: number;
  calibrationSamples: number[];
  noiseFloor: number;
  sustainedMs: number;
  blowAccumMs: number;
  msSinceLastBlow: number;
  thresholdScale: number;
  currentThreshold: number;
}

export interface BlowStepInput {
  timeDomain: Float32Array;
  frequencyDb: Float32Array;
  sampleRate: number;
  fftSize: number;
  dtMs: number;
}

export interface BlowStepResult {
  state: BlowDetectorState;
  phase: BlowPhase;
  rms: number;
  lowFreqRatio: number;
  threshold: number;
  isBlowing: boolean;
  intensity: number;
  candlesToExtinguish: number;
}

export function createBlowDetectorState(): BlowDetectorState {
  return {
    phase: 'calibrating',
    elapsedCalibrationMs: 0,
    calibrationSamples: [],
    noiseFloor: 0.01,
    sustainedMs: 0,
    blowAccumMs: 0,
    msSinceLastBlow: 0,
    thresholdScale: 1,
    currentThreshold: DEFAULT_BLOW_CONFIG.baseMinRms,
  };
}

export function computeRms(timeDomain: Float32Array): number {
  if (timeDomain.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < timeDomain.length; i += 1) {
    const v = timeDomain[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / timeDomain.length);
}

/**
 * Energy below 500 Hz divided by energy below 8000 Hz using linear power
 * converted from dB frequency bins (binWidth = sampleRate / fftSize).
 */
export function computeLowFreqRatio(
  frequencyDb: Float32Array,
  sampleRate: number,
  fftSize: number,
): number {
  if (frequencyDb.length === 0 || sampleRate <= 0 || fftSize <= 0) return 0;
  const binWidth = sampleRate / fftSize;
  const maxLowBin = Math.min(frequencyDb.length, Math.floor(500 / binWidth) + 1);
  const maxTotalBin = Math.min(
    frequencyDb.length,
    Math.floor(8000 / binWidth) + 1,
  );
  if (maxTotalBin <= 0) return 0;

  let lowEnergy = 0;
  let totalEnergy = 0;
  for (let i = 0; i < maxTotalBin; i += 1) {
    const db = Number.isFinite(frequencyDb[i]) ? frequencyDb[i] : -120;
    const clampedDb = Math.max(-140, Math.min(0, db));
    const power = Math.pow(10, clampedDb / 10);
    totalEnergy += power;
    if (i < maxLowBin) {
      lowEnergy += power;
    }
  }
  if (totalEnergy <= 1e-12) return 0;
  return lowEnergy / totalEnergy;
}

export function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) * 0.5;
  }
  return sorted[mid];
}

export function computeThreshold(
  noiseFloor: number,
  thresholdScale: number,
  cfg: BlowDetectorConfig = DEFAULT_BLOW_CONFIG,
): number {
  const base = Math.max(noiseFloor * cfg.floorMultiplier, cfg.baseMinRms);
  const minFloor = Math.max(
    noiseFloor * cfg.relaxedFloorMultiplier,
    cfg.relaxedMinRms,
  );
  return Math.max(minFloor, base * thresholdScale);
}

export function stepBlowDetector(
  prev: BlowDetectorState,
  input: BlowStepInput,
  cfg: BlowDetectorConfig = DEFAULT_BLOW_CONFIG,
): BlowStepResult {
  const dtMs = Math.max(0, Math.min(250, input.dtMs));
  const rms = computeRms(input.timeDomain);
  const lowFreqRatio = computeLowFreqRatio(
    input.frequencyDb,
    input.sampleRate,
    input.fftSize,
  );

  if (prev.phase === 'calibrating') {
    const nextSamples = [...prev.calibrationSamples, rms];
    const nextElapsed = prev.elapsedCalibrationMs + dtMs;
    if (nextElapsed >= cfg.calibrationMs) {
      const floor = computeMedian(nextSamples);
      const threshold = computeThreshold(floor, 1, cfg);
      const nextState: BlowDetectorState = {
        phase: 'listening',
        elapsedCalibrationMs: cfg.calibrationMs,
        calibrationSamples: [],
        noiseFloor: floor,
        sustainedMs: 0,
        blowAccumMs: 0,
        msSinceLastBlow: 0,
        thresholdScale: 1,
        currentThreshold: threshold,
      };
      return {
        state: nextState,
        phase: 'listening',
        rms,
        lowFreqRatio,
        threshold,
        isBlowing: false,
        intensity: 0,
        candlesToExtinguish: 0,
      };
    }

    const nextState: BlowDetectorState = {
      ...prev,
      elapsedCalibrationMs: nextElapsed,
      calibrationSamples: nextSamples,
    };
    return {
      state: nextState,
      phase: 'calibrating',
      rms,
      lowFreqRatio,
      threshold: prev.currentThreshold,
      isBlowing: false,
      intensity: 0,
      candlesToExtinguish: 0,
    };
  }

  const threshold = computeThreshold(prev.noiseFloor, prev.thresholdScale, cfg);
  const overThreshold =
    rms > threshold && lowFreqRatio >= cfg.minLowFreqRatio;

  let sustainedMs = overThreshold ? prev.sustainedMs + dtMs : 0;
  let blowAccumMs = overThreshold ? prev.blowAccumMs : 0;
  let msSinceLastBlow = prev.msSinceLastBlow;
  let thresholdScale = prev.thresholdScale;
  let candlesToExtinguish = 0;

  const isBlowing = overThreshold && sustainedMs >= cfg.sustainMs;

  if (isBlowing) {
    // Accumulate only the portion beyond the initial sustain gate
    const prevOver = Math.max(0, prev.sustainedMs - cfg.sustainMs);
    const curOver = sustainedMs - cfg.sustainMs;
    blowAccumMs += curOver - prevOver;
    msSinceLastBlow = 0;
    while (blowAccumMs >= cfg.candleIntervalMs) {
      blowAccumMs -= cfg.candleIntervalMs;
      candlesToExtinguish += 1;
    }
  } else {
    msSinceLastBlow += dtMs;
    if (msSinceLastBlow >= cfg.relaxAfterMs) {
      const stepsAfterWait = Math.floor(
        (msSinceLastBlow - cfg.relaxAfterMs) / cfg.relaxStepMs,
      );
      const nextScale = Math.pow(cfg.relaxFactor, stepsAfterWait + 1);
      thresholdScale = Math.min(thresholdScale, nextScale);
    }
  }

  const nextThreshold = computeThreshold(
    prev.noiseFloor,
    thresholdScale,
    cfg,
  );
  const rawIntensity =
    threshold > 0 ? Math.max(0, (rms - prev.noiseFloor) / (threshold * 1.4)) : 0;
  const weightedIntensity =
    lowFreqRatio >= cfg.minLowFreqRatio * 0.85
      ? Math.min(1, rawIntensity)
      : Math.min(0.2, rawIntensity * 0.3);

  const nextState: BlowDetectorState = {
    ...prev,
    sustainedMs,
    blowAccumMs,
    msSinceLastBlow,
    thresholdScale,
    currentThreshold: nextThreshold,
  };

  return {
    state: nextState,
    phase: 'listening',
    rms,
    lowFreqRatio,
    threshold: nextThreshold,
    isBlowing,
    intensity: overThreshold ? Math.max(weightedIntensity, 0.35) : weightedIntensity,
    candlesToExtinguish,
  };
}
