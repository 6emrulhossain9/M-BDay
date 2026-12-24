import { describe, expect, it } from 'vitest';
import {
  createBlowDetectorState,
  DEFAULT_BLOW_CONFIG,
  stepBlowDetector,
} from '@/logic/blowDetector';

const SAMPLE_RATE = 48000;
const FFT_SIZE = 2048;

function makeToneSignal(rmsTarget: number, length = FFT_SIZE): Float32Array {
  const buf = new Float32Array(length);
  const amp = rmsTarget * Math.SQRT2;
  for (let i = 0; i < length; i += 1) {
    buf[i] = Math.sin((i / length) * Math.PI * 16) * amp;
  }
  return buf;
}

function makeSpectrum(lowDb: number, highDb: number): Float32Array {
  const bins = FFT_SIZE / 2;
  const spec = new Float32Array(bins);
  const binWidth = SAMPLE_RATE / FFT_SIZE;
  for (let i = 0; i < bins; i += 1) {
    const hz = i * binWidth;
    spec[i] = hz < 500 ? lowDb : highDb;
  }
  return spec;
}

function calibrate(rms = 0.01) {
  let state = createBlowDetectorState();
  const quiet = makeToneSignal(rms);
  const spec = makeSpectrum(-90, -90);
  for (let i = 0; i < 20; i += 1) {
    state = stepBlowDetector(state, {
      timeDomain: quiet,
      frequencyDb: spec,
      sampleRate: SAMPLE_RATE,
      fftSize: FFT_SIZE,
      dtMs: 60,
    }).state;
  }
  return state;
}

describe('blowDetector', () => {
  it('stays calm on silence after calibration', () => {
    let state = calibrate(0.01);
    expect(state.phase).toBe('listening');
    const quiet = makeToneSignal(0.008);
    const spec = makeSpectrum(-85, -85);
    let extinguished = 0;
    for (let i = 0; i < 15; i += 1) {
      const res = stepBlowDetector(state, {
        timeDomain: quiet,
        frequencyDb: spec,
        sampleRate: SAMPLE_RATE,
        fftSize: FFT_SIZE,
        dtMs: 50,
      });
      state = res.state;
      expect(res.isBlowing).toBe(false);
      extinguished += res.candlesToExtinguish;
    }
    expect(extinguished).toBe(0);
  });

  it('rejects speech-like / high-frequency loud noise', () => {
    let state = calibrate(0.01);
    const loud = makeToneSignal(0.14);
    const highFreqSpec = makeSpectrum(-60, -20);
    let extinguished = 0;
    for (let i = 0; i < 12; i += 1) {
      const res = stepBlowDetector(state, {
        timeDomain: loud,
        frequencyDb: highFreqSpec,
        sampleRate: SAMPLE_RATE,
        fftSize: FFT_SIZE,
        dtMs: 50,
      });
      state = res.state;
      expect(res.isBlowing).toBe(false);
      extinguished += res.candlesToExtinguish;
    }
    expect(extinguished).toBe(0);
  });

  it('ignores a short low-frequency bump under 120 ms', () => {
    let state = calibrate(0.01);
    const bump = makeToneSignal(0.12);
    const lowSpec = makeSpectrum(-18, -70);
    const res1 = stepBlowDetector(state, {
      timeDomain: bump,
      frequencyDb: lowSpec,
      sampleRate: SAMPLE_RATE,
      fftSize: FFT_SIZE,
      dtMs: 60,
    });
    expect(res1.isBlowing).toBe(false);
    expect(res1.candlesToExtinguish).toBe(0);

    const res2 = stepBlowDetector(res1.state, {
      timeDomain: makeToneSignal(0.01),
      frequencyDb: makeSpectrum(-80, -80),
      sampleRate: SAMPLE_RATE,
      fftSize: FFT_SIZE,
      dtMs: 60,
    });
    expect(res2.isBlowing).toBe(false);
    expect(res2.state.sustainedMs).toBe(0);
  });

  it('detects a sustained blow and extinguishes candles every ~180 ms', () => {
    let state = calibrate(0.01);
    const blow = makeToneSignal(0.14);
    const lowSpec = makeSpectrum(-16, -65);
    let extinguished = 0;
    let everBlowing = false;
    for (let i = 0; i < 18; i += 1) {
      const res = stepBlowDetector(state, {
        timeDomain: blow,
        frequencyDb: lowSpec,
        sampleRate: SAMPLE_RATE,
        fftSize: FFT_SIZE,
        dtMs: 50,
      });
      state = res.state;
      if (res.isBlowing) everBlowing = true;
      extinguished += res.candlesToExtinguish;
    }
    expect(everBlowing).toBe(true);
    expect(extinguished).toBeGreaterThanOrEqual(3);
  });

  it('relaxes threshold after 5 seconds without dropping below floor minimum', () => {
    let state = calibrate(0.01);
    const initial = state.currentThreshold;
    const quiet = makeToneSignal(0.01);
    const spec = makeSpectrum(-80, -80);
    for (let i = 0; i < 60; i += 1) {
      state = stepBlowDetector(state, {
        timeDomain: quiet,
        frequencyDb: spec,
        sampleRate: SAMPLE_RATE,
        fftSize: FFT_SIZE,
        dtMs: 200,
      }).state;
    }
    expect(state.currentThreshold).toBeLessThan(initial);
    expect(state.currentThreshold).toBeGreaterThanOrEqual(
      DEFAULT_BLOW_CONFIG.relaxedMinRms,
    );
  });
});
