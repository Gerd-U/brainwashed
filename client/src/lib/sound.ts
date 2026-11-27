/** Tiny synthesized sounds (no audio files needed). */
let ctx: AudioContext | null = null;

function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = 'sine',
  gain = 0.18,
) {
  const a = audio();
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, a.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(a.currentTime + start);
  osc.stop(a.currentTime + start + dur + 0.05);
}

export const sounds = {
  /** Notification ping, used by The Algorithm. */
  notification() {
    tone(880, 0, 0.18, 'triangle');
    tone(1320, 0.12, 0.3, 'triangle');
  },
  match() {
    tone(660, 0, 0.12);
    tone(880, 0.1, 0.12);
    tone(1175, 0.2, 0.25);
  },
  miss() {
    tone(330, 0, 0.2, 'sawtooth', 0.08);
    tone(247, 0.15, 0.3, 'sawtooth', 0.08);
  },
  tick() {
    tone(1200, 0, 0.05, 'square', 0.05);
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle'));
  },
};

export function safePlay(fn: () => void) {
  try {
    fn();
  } catch {
    /* audio is optional */
  }
}
