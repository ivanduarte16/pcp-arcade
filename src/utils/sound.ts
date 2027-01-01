// Synthesized 8-bit chiptune sound effects using Web Audio API (no external audio assets)

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;

export function setSoundEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
}

function getCtx(): AudioContext | null {
  if (!sfxEnabled || typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  gainPeak = 0.08,
  delay = 0,
  freqEnd?: number
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClick(): void {
  playTone(620, 0.055, 'square', 0.045, 0, 880);
}

export function playCoinStart(): void {
  playTone(988, 0.08, 'square', 0.08, 0);
  playTone(1319, 0.24, 'square', 0.08, 0.08);
  playTone(1568, 0.16, 'triangle', 0.06, 0.18);
}

export function playSelectMode(): void {
  playTone(392, 0.07, 'square', 0.06, 0);
  playTone(523, 0.07, 'square', 0.06, 0.06);
  playTone(784, 0.14, 'square', 0.07, 0.12);
}

export function playCorrect(streak: number): void {
  const boost = Math.min(streak, 8) * 28;
  playTone(523 + boost, 0.08, 'square', 0.07, 0);
  playTone(659 + boost, 0.09, 'square', 0.07, 0.07);
  playTone(784 + boost, 0.14, 'square', 0.075, 0.14);
}

export function playComboUp(): void {
  playTone(523, 0.07, 'square', 0.07, 0);
  playTone(659, 0.07, 'square', 0.07, 0.06);
  playTone(784, 0.07, 'square', 0.07, 0.12);
  playTone(1047, 0.22, 'square', 0.08, 0.18);
}

export function playWrong(): void {
  playTone(220, 0.16, 'sawtooth', 0.085, 0, 110);
  playTone(140, 0.26, 'sawtooth', 0.09, 0.12, 60);
}

export function playBlank(): void {
  playTone(440, 0.09, 'triangle', 0.06, 0);
  playTone(370, 0.14, 'triangle', 0.055, 0.08);
}

export function playStageClear(): void {
  const notes = [523, 659, 784, 1047, 784, 1047];
  const delays = [0, 0.09, 0.18, 0.27, 0.42, 0.52];
  const durs = [0.08, 0.08, 0.08, 0.14, 0.08, 0.32];
  notes.forEach((n, i) => playTone(n, durs[i], 'square', 0.075, delays[i]));
}

export function playGameOver(): void {
  const notes = [392, 349, 311, 262];
  notes.forEach((n, i) => playTone(n, 0.2, 'sawtooth', 0.075, i * 0.16, n * 0.85));
}

export function playTickUrgent(): void {
  playTone(880, 0.04, 'square', 0.04, 0);
}
