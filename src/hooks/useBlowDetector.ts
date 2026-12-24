import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createBlowDetectorState,
  stepBlowDetector,
  type BlowPhase,
} from '@/logic/blowDetector';
import { audioEngine } from '@/audio/engine';
import { useAppStore } from '@/store';

export type MicErrorKey =
  | 'denied'
  | 'noMic'
  | 'inAppBrowser'
  | 'slow'
  | 'interrupted'
  | 'unsupported'
  | null;

export interface UseBlowDetectorResult {
  active: boolean;
  phase: BlowPhase | 'idle' | 'requesting';
  breathLevel: number;
  errorKey: MicErrorKey;
  start: () => Promise<void>;
  stop: () => void;
}

function isLikelyInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|QQ\/|Weibo|DingTalk|ByteLocale/i.test(
    navigator.userAgent,
  );
}

export function useBlowDetector(
  onCandleExtinguish: () => boolean,
  onIntensity: (intensity: number) => void,
  enabled: boolean,
): UseBlowDetectorResult {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<BlowPhase | 'idle' | 'requesting'>('idle');
  const [breathLevel, setBreathLevel] = useState(0);
  const [errorKey, setErrorKey] = useState<MicErrorKey>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const slowTimerRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const sessionIdRef = useRef(0);
  const onCandleRef = useRef(onCandleExtinguish);
  const onIntensityRef = useRef(onIntensity);

  onCandleRef.current = onCandleExtinguish;
  onIntensityRef.current = onIntensity;

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    window.clearTimeout(slowTimerRef.current);
    slowTimerRef.current = 0;

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      sourceRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore already disconnected node
      }
      analyserRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    if (micCtxRef.current) {
      const ctx = micCtxRef.current;
      micCtxRef.current = null;
      ctx.close().catch(() => {
        // Ignore close errors
      });
    }

    onIntensityRef.current(0);
    if (mountedRef.current) {
      setActive(false);
      setPhase('idle');
      setBreathLevel(0);
    }

    // Resume music cleanly after iOS changes audio routing
    const muted = useAppStore.getState().muted;
    if (!muted) {
      audioEngine.resumeMusicAfterMic();
    }
  }, []);

  const start = useCallback(async () => {
    stop();
    const mySession = sessionIdRef.current;
    setErrorKey(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setErrorKey(isLikelyInAppBrowser() ? 'inAppBrowser' : 'unsupported');
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      setErrorKey('unsupported');
      return;
    }

    setPhase('requesting');
    audioEngine.pauseMusicForMic();

    slowTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current && sessionIdRef.current === mySession) {
        setErrorKey('slow');
      }
    }, 5500);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch (err) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = 0;
      if (!mountedRef.current || sessionIdRef.current !== mySession) {
        return;
      }
      audioEngine.resumeMusicAfterMic();
      setPhase('idle');
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setErrorKey(isLikelyInAppBrowser() ? 'inAppBrowser' : 'denied');
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        setErrorKey('noMic');
      } else if (isLikelyInAppBrowser()) {
        setErrorKey('inAppBrowser');
      } else {
        setErrorKey('unsupported');
      }
      return;
    }

    window.clearTimeout(slowTimerRef.current);
    slowTimerRef.current = 0;

    // Permission resolved after the user left the scene or cancelled
    if (!mountedRef.current || sessionIdRef.current !== mySession) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      audioEngine.resumeMusicAfterMic();
      return;
    }

    try {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      ctx.addEventListener('statechange', () => {
        if (
          ctx.state === 'suspended' &&
          sessionIdRef.current === mySession &&
          mountedRef.current
        ) {
          setErrorKey('interrupted');
        }
      });

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;
      // Connect strictly to analyser (never to destination speakers)
      source.connect(analyser);

      micCtxRef.current = ctx;
      streamRef.current = stream;
      sourceRef.current = source;
      analyserRef.current = analyser;

      const timeDomain = new Float32Array(analyser.fftSize);
      const freqDb = new Float32Array(analyser.frequencyBinCount);
      let detector = createBlowDetectorState();
      let lastTime = performance.now();
      let lastUiEmit = 0;

      setErrorKey(null);
      setActive(true);
      setPhase('calibrating');

      const tick = (now: number) => {
        if (sessionIdRef.current !== mySession || !mountedRef.current) return;
        const dtMs = Math.min(100, Math.max(1, now - lastTime));
        lastTime = now;

        analyser.getFloatTimeDomainData(timeDomain);
        analyser.getFloatFrequencyData(freqDb);

        const result = stepBlowDetector(detector, {
          timeDomain,
          frequencyDb: freqDb,
          sampleRate: ctx.sampleRate,
          fftSize: analyser.fftSize,
          dtMs,
        });
        detector = result.state;
        onIntensityRef.current(result.intensity);

        if (now - lastUiEmit > 60) {
          lastUiEmit = now;
          setPhase(result.phase);
          setBreathLevel(result.intensity);
        }

        if (result.candlesToExtinguish > 0) {
          for (let i = 0; i < result.candlesToExtinguish; i += 1) {
            const allOut = onCandleRef.current();
            if (allOut) {
              stop();
              return;
            }
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stop();
      if (mountedRef.current) {
        setErrorKey('unsupported');
      }
    }
  }, [stop]);

  useEffect(() => {
    mountedRef.current = true;
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      mountedRef.current = false;
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [stop]);

  useEffect(() => {
    if (!enabled) {
      stop();
    }
  }, [enabled, stop]);

  return { active, phase, breathLevel, errorKey, start, stop };
}
