/**
 * Minimal offline sound effects synthesized with the Web Audio API.
 * Zero external audio files, zero network requests, and safe on Android 8.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

interface ToneOptions {
  freq: number;
  endFreq?: number;
  duration: number;
  volume?: number;
  type?: OscillatorType;
  delay?: number;
}

function playTone(ctx: AudioContext, opts: ToneOptions): void {
  const { freq, endFreq, duration, volume = 0.08, type = 'sine', delay = 0 } = opts;
  const now = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (typeof endFreq === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  // Smooth attack and gentle exponential decay so there are zero harsh clicks
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp two-note glassy chime when completing a habit. */
export function playCheckSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 587.33, endFreq: 592, duration: 0.14, volume: 0.075, type: 'triangle' }); // D5
    playTone(ctx, { freq: 880, endFreq: 884, duration: 0.22, volume: 0.065, type: 'sine', delay: 0.06 }); // A5
  } catch {
    // Ignore audio synthesis errors on restricted browsers
  }
}

/** Quiet soft downward tick when unchecking a habit. */
export function playUncheckSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 440, endFreq: 290, duration: 0.11, volume: 0.045, type: 'sine' });
  } catch {
    // Ignore
  }
}

/** Subtle rising wood/glass pop for + increments on measurable habits. */
export function playStepUpSound(enabled: boolean, progressRatio = 0): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const base = 420 + Math.min(1, Math.max(0, progressRatio)) * 280;
    playTone(ctx, { freq: base, endFreq: base * 1.12, duration: 0.085, volume: 0.055, type: 'triangle' });
  } catch {
    // Ignore
  }
}

/** Subtle soft low tick for - decrements. */
export function playStepDownSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 340, endFreq: 260, duration: 0.07, volume: 0.038, type: 'sine' });
  } catch {
    // Ignore
  }
}

/** Warm three-note major chord arpeggio when all habits for the day are complete. */
export function playAllDoneSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 523.25, duration: 0.28, volume: 0.07, type: 'triangle', delay: 0 }); // C5
    playTone(ctx, { freq: 659.25, duration: 0.30, volume: 0.065, type: 'sine', delay: 0.08 }); // E5
    playTone(ctx, { freq: 783.99, duration: 0.34, volume: 0.065, type: 'sine', delay: 0.16 }); // G5
    playTone(ctx, { freq: 1046.5, duration: 0.45, volume: 0.055, type: 'sine', delay: 0.24 }); // C6
  } catch {
    // Ignore
  }
}

/** Ultra-light soft tap for tab switching and buttons. */
export function playTapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 520, endFreq: 380, duration: 0.045, volume: 0.028, type: 'sine' });
  } catch {
    // Ignore
  }
}

/** Soft confirmation chime when saving a new habit or enabling sounds. */
export function playSaveSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, { freq: 523.25, duration: 0.14, volume: 0.06, type: 'sine', delay: 0 });
    playTone(ctx, { freq: 659.25, duration: 0.22, volume: 0.06, type: 'sine', delay: 0.07 });
  } catch {
    // Ignore
  }
}
