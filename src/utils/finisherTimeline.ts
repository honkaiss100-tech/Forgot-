import { useEffect, useRef, useState } from 'react';

export interface FinisherTimelineStep {
  id: string;
  durationMs: number;
  hitStopMs?: number;
  shake?: boolean;
  cue?: 'ultimate' | 'sparkle' | 'hit';
}

export interface FinisherTimelineState {
  frameIndex: number;
  step: FinisherTimelineStep;
  isHitStop: boolean;
  isShaking: boolean;
  progress: number;
  completed: boolean;
  cancel: () => void;
}

export function getTotalTimelineDurationMs(
  steps: FinisherTimelineStep[],
  speedMultiplier = 1
): number {
  const scale = speedMultiplier >= 2 ? 0.62 : 1;
  const raw = steps.reduce((acc, s) => acc + s.durationMs + (s.hitStopMs ?? 0), 0);
  return Math.round(raw * scale);
}

/**
 * Reusable additive frame-timeline playback controller for 18–24 frame Rider finishers.
 * Supports hit-stop, screen shake flags, audio cues, speedMultiplier, and safe cancellation on Skip/unmount.
 */
export function useFinisherTimeline(
  steps: FinisherTimelineStep[],
  options: {
    active: boolean;
    speedMultiplier?: number;
    onCue?: (cue: 'ultimate' | 'sparkle' | 'hit') => void;
    onComplete?: () => void;
  }
): FinisherTimelineState {
  const { active, speedMultiplier = 1, onCue, onComplete } = options;
  const [frameIndex, setFrameIndex] = useState(0);
  const [isHitStop, setIsHitStop] = useState(false);
  const [completed, setCompleted] = useState(false);

  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onCueRef = useRef(onCue);
  const onCompleteRef = useRef(onComplete);
  onCueRef.current = onCue;
  onCompleteRef.current = onComplete;

  const scale = speedMultiplier >= 2 ? 0.62 : 1;

  const cancel = () => {
    if (cancelledRef.current) return;
    cancelledRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsHitStop(false);
    setCompleted(true);
    onCompleteRef.current?.();
  };

  useEffect(() => {
    if (!active || steps.length === 0) return;
    cancelledRef.current = false;
    setFrameIndex(0);
    setIsHitStop(false);
    setCompleted(false);

    const advance = (idx: number) => {
      if (cancelledRef.current) return;
      if (idx >= steps.length) {
        setIsHitStop(false);
        setCompleted(true);
        onCompleteRef.current?.();
        return;
      }

      const step = steps[idx];
      setFrameIndex(idx);
      setIsHitStop(false);
      if (step.cue) onCueRef.current?.(step.cue);

      const dur = Math.max(40, Math.round(step.durationMs * scale));
      const hitStop = step.hitStopMs ? Math.round(step.hitStopMs * scale) : 0;

      if (hitStop > 0) {
        timerRef.current = window.setTimeout(() => {
          if (cancelledRef.current) return;
          setIsHitStop(true);
          timerRef.current = window.setTimeout(() => {
            if (cancelledRef.current) return;
            setIsHitStop(false);
            advance(idx + 1);
          }, hitStop);
        }, Math.max(24, Math.round(dur * 0.45)));
      } else {
        timerRef.current = window.setTimeout(() => advance(idx + 1), dur);
      }
    };

    advance(0);

    return () => {
      cancelledRef.current = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, scale, steps]);

  const safeIdx = Math.min(Math.max(0, frameIndex), Math.max(0, steps.length - 1));
  const step = steps[safeIdx] ?? { id: 'IDLE', durationMs: 100 };

  return {
    frameIndex: safeIdx,
    step,
    isHitStop,
    isShaking: Boolean(step.shake) || isHitStop,
    progress: steps.length > 1 ? safeIdx / (steps.length - 1) : 1,
    completed,
    cancel,
  };
}
