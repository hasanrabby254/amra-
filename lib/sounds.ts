/**
 * Lightweight Web Audio API sound synthesizer so notifications and call rings
 * work offline with zero external audio asset dependencies.
 */

let audioCtx: AudioContext | null = null;
let ringInterval: ReturnType<typeof setInterval> | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  gainPeak = 0.08,
  delaySec = 0,
  type: OscillatorType = 'sine'
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playIncomingMessageSound() {
  try {
    playTone(587.33, 0.16, 0.07, 0, 'sine'); // D5
    playTone(880.0, 0.24, 0.07, 0.09, 'sine'); // A5
  } catch {
    // Ignore autoplay blocks
  }
}

export function playSentMessageSound() {
  try {
    playTone(523.25, 0.09, 0.035, 0, 'triangle');
  } catch {
    // Ignore autoplay blocks
  }
}

export function startIncomingRingtone() {
  stopRingtone();
  const ringOnce = () => {
    try {
      playTone(659.25, 0.22, 0.1, 0, 'sine');
      playTone(783.99, 0.24, 0.1, 0.18, 'sine');
      playTone(987.77, 0.36, 0.09, 0.36, 'sine');
    } catch {
      // Ignore autoplay restrictions
    }
  };
  ringOnce();
  ringInterval = setInterval(ringOnce, 2200);
}

export function startOutgoingRingback() {
  stopRingtone();
  const pulse = () => {
    try {
      playTone(440, 0.35, 0.04, 0, 'sine');
      playTone(480, 0.35, 0.04, 0, 'sine');
    } catch {
      // Ignore autoplay restrictions
    }
  };
  pulse();
  ringInterval = setInterval(pulse, 3000);
}

export function stopRingtone() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
}
