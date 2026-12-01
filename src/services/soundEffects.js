const SOUND_STORAGE_KEY = "pack-sim-sfx-enabled";

let audioCtx = null;

function getAudioContext() {
  if (typeof window === "undefined") {
    return null;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function readSoundEnabled() {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

export function writeSoundEnabled(enabled) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Ignore storage errors
  }
}

function playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.12, gain = 0.08, delay = 0 }) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
  }

  amp.gain.setValueAtTime(0.0001, startTime);
  amp.gain.exponentialRampToValueAtTime(gain, startTime + Math.min(0.02, duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playClickSfx(enabled = true) {
  if (!enabled) return;
  playTone({ freq: 520, endFreq: 680, type: "triangle", duration: 0.055, gain: 0.045 });
}

export function playPackOpenSfx(enabled = true) {
  if (!enabled) return;
  playTone({ freq: 140, endFreq: 420, type: "sawtooth", duration: 0.28, gain: 0.06, delay: 0 });
  playTone({ freq: 330, endFreq: 660, type: "triangle", duration: 0.24, gain: 0.07, delay: 0.08 });
  playTone({ freq: 523.25, endFreq: 783.99, type: "sine", duration: 0.32, gain: 0.08, delay: 0.16 });
}

export function playCardFlipSfx(rarity = "Common", enabled = true) {
  if (!enabled) return;

  if (rarity === "Mythic") {
    playTone({ freq: 440, endFreq: 880, type: "triangle", duration: 0.22, gain: 0.09, delay: 0 });
    playTone({ freq: 659.25, endFreq: 1174.66, type: "sine", duration: 0.35, gain: 0.1, delay: 0.07 });
    playTone({ freq: 880, endFreq: 1318.5, type: "sine", duration: 0.45, gain: 0.1, delay: 0.15 });
    return;
  }

  if (rarity === "Icon") {
    playTone({ freq: 392, endFreq: 784, type: "triangle", duration: 0.22, gain: 0.085, delay: 0 });
    playTone({ freq: 587.33, endFreq: 987.77, type: "sine", duration: 0.32, gain: 0.09, delay: 0.08 });
    return;
  }

  if (rarity === "Elite") {
    playTone({ freq: 349.23, endFreq: 698.46, type: "triangle", duration: 0.2, gain: 0.075, delay: 0 });
    playTone({ freq: 523.25, endFreq: 659.25, type: "sine", duration: 0.22, gain: 0.07, delay: 0.06 });
    return;
  }

  if (rarity === "Rare") {
    playTone({ freq: 310, endFreq: 540, type: "triangle", duration: 0.14, gain: 0.06 });
    return;
  }

  playTone({ freq: 240, endFreq: 380, type: "triangle", duration: 0.1, gain: 0.05 });
}

// Các nhịp của màn ra mắt thẻ xịn
export function playWalkoutRumbleSfx(seconds, enabled = true) {
  if (!enabled) return;
  playTone({ freq: 38, endFreq: 74, type: "sawtooth", duration: seconds, gain: 0.09 });
  [0.05, 0.5].forEach((delay) => playTone({ freq: 72, endFreq: 40, duration: 0.28, gain: 0.2, delay: delay * seconds }));
}

export function playWalkoutBeatSfx(step, enabled = true) {
  if (!enabled) return;
  playTone({ freq: 110, endFreq: 36, type: "sine", duration: 0.6, gain: 0.24 });
  const root = [196, 233.08, 293.66][step];
  [1, 1.5, 2].forEach((m) => playTone({ freq: root * m, type: "triangle", duration: 1.1, gain: 0.045, delay: 0.04 }));
}

export function playWalkoutChargeSfx(seconds, enabled = true) {
  if (!enabled) return;
  playTone({ freq: 70, endFreq: 620, type: "sawtooth", duration: seconds, gain: 0.05 });
  playTone({ freq: 140, endFreq: 1240, type: "triangle", duration: seconds, gain: 0.05 });
  // Nhịp trống dồn dần
  for (let i = 0; i < 12; i += 1) {
    const at = 1 - Math.pow(1 - i / 12, 1.7);
    playTone({ freq: 160, endFreq: 70, type: "triangle", duration: 0.09, gain: 0.04 + i * 0.008, delay: seconds * at });
  }
}

export function playWalkoutRevealSfx(rarity, enabled = true) {
  if (!enabled) return;
  playTone({ freq: 120, endFreq: 28, type: "sine", duration: 1.3, gain: 0.3 });
  playTone({ freq: 900, endFreq: 60, type: "sawtooth", duration: 0.5, gain: 0.05 });
  const notes = rarity === "Mythic" ? [261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5] : [220, 329.63, 440, 554.37, 659.25, 880];
  notes.forEach((freq, i) => {
    playTone({ freq, type: "triangle", duration: 2.2 - i * 0.1, gain: 0.06, delay: 0.1 + i * 0.1 });
  });
}

export function playCashSfx(enabled = true) {
  if (!enabled) return;
  playTone({ freq: 987.77, endFreq: 1318.5, type: "sine", duration: 0.11, gain: 0.07, delay: 0 });
  playTone({ freq: 1318.5, endFreq: 1567.98, type: "sine", duration: 0.18, gain: 0.08, delay: 0.08 });
}

export function playForgeSfx(enabled = true) {
  if (!enabled) return;
  playTone({ freq: 196, endFreq: 392, type: "sawtooth", duration: 0.2, gain: 0.07, delay: 0 });
  playTone({ freq: 587.33, endFreq: 880, type: "triangle", duration: 0.28, gain: 0.09, delay: 0.1 });
  playTone({ freq: 880, endFreq: 1174.66, type: "sine", duration: 0.32, gain: 0.09, delay: 0.2 });
}

