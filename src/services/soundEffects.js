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

export function playWalkoutSfx(rarity = "Icon", enabled = true) {
  if (!enabled) return;
  // Dramatic bass impact + rising chord fanfare
  playTone({ freq: 95, endFreq: 48, type: "sawtooth", duration: 0.55, gain: 0.11, delay: 0 });
  const notes = rarity === "Mythic" ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
  notes.forEach((note, index) => {
    playTone({
      freq: note,
      endFreq: note * 1.02,
      type: "triangle",
      duration: 0.36,
      gain: 0.085,
      delay: 0.12 + index * 0.09
    });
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

