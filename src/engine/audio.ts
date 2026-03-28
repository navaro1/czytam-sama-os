// ---------------------------------------------------------------------------
// Web Audio API sound synthesis — zero files, fully local-first (F-020)
// ---------------------------------------------------------------------------

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioContext();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  startTime = 0,
  volume = 0.3,
): void {
  const ctx = getContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;

  const t = ctx.currentTime + startTime;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.02);
  gain.gain.linearRampToValueAtTime(0, t + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration);
}

/** @internal — only for testing */
export function resetAudioContext(): void {
  audioCtx = null;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function playCorrectSound(): void {
  if (!soundEnabled) return;
  playTone(523, 0.15, 'sine', 0, 0.25);
  playTone(659, 0.2, 'sine', 0.12, 0.25);
}

export function playIncorrectSound(): void {
  if (!soundEnabled) return;
  playTone(280, 0.35, 'sine', 0, 0.15);
}

export function playCelebrationSound(): void {
  if (!soundEnabled || prefersReducedMotion()) return;
  playTone(523, 0.15, 'sine', 0, 0.2);
  playTone(587, 0.15, 'sine', 0.15, 0.2);
  playTone(659, 0.15, 'sine', 0.3, 0.2);
  playTone(784, 0.3, 'sine', 0.45, 0.25);
}

export function playStickerSound(): void {
  if (!soundEnabled || prefersReducedMotion()) return;
  playTone(880, 0.1, 'sine', 0, 0.15);
  playTone(1047, 0.1, 'sine', 0.08, 0.15);
  playTone(1319, 0.2, 'sine', 0.16, 0.2);
}
