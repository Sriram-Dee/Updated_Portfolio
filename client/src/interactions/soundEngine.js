/**
 * Zero-dependency Web Audio API procedural SFX engine.
 * Synthesizes tactile UI micro-sounds cleanly without external audio assets
 * or autoplay console noise.
 */

const SFX_STORAGE_KEY = "portfolio-v3-sfx";

let audioCtx = null;
let noiseBuffer = null;
let unlocked = false;
let soundEnabled = (() => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(SFX_STORAGE_KEY) !== "off";
    }
  } catch {
    // Ignore storage read errors
  }
  return true;
})();

const listeners = new Set();
let lastTickAt = 0;

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn(soundEnabled);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function getAudioContextClass() {
  if (typeof window === "undefined") return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function ensureContext() {
  if (!soundEnabled || typeof window === "undefined") return null;
  const Ctor = getAudioContextClass();
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

function unlockOnGesture() {
  unlocked = true;
  ensureContext();
}

if (typeof window !== "undefined") {
  const opts = { passive: true, once: true, capture: true };
  window.addEventListener("pointerdown", unlockOnGesture, opts);
  window.addEventListener("keydown", unlockOnGesture, opts);
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    channel[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(next) {
  soundEnabled = Boolean(next);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(SFX_STORAGE_KEY, soundEnabled ? "on" : "off");
    }
  } catch {
    // Ignore storage write errors
  }
  if (soundEnabled) {
    unlocked = true;
    ensureContext();
  }
  notifyListeners();
  return soundEnabled;
}

export function toggleSound() {
  const next = setSoundEnabled(!soundEnabled);
  if (next) {
    playChime(2);
  }
  return next;
}

export function subscribeSound(listener) {
  if (typeof listener !== "function") return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Crisp mechanical UI hover/tap tick (rate-limited so fast hovering never clips).
 */
export function playTick(pitch = 1040) {
  if (!soundEnabled || !unlocked) return;
  const nowPerf = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (nowPerf - lastTickAt < 45) return;
  lastTickAt = nowPerf;

  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, t + 0.025);

  gain.gain.setValueAtTime(0.038, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.032);
}

/**
 * Elastic cable pluck sound for PhoneOnCable interactions.
 */
export function playPluck(intensity = 1) {
  unlocked = true;
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const t = ctx.currentTime;
  const clamped = Math.max(0.5, Math.min(1.6, intensity));
  const baseFreq = 220 * clamped;

  [baseFreq, baseFreq * 1.498].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq * 1.12, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.09);

    gain.gain.setValueAtTime(idx === 0 ? 0.075 : 0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  });
}

/**
 * Soft airy whoosh for modal transitions and theme flips.
 */
export function playWhoosh(direction = "open") {
  unlocked = true;
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(2.4, t);
  const startFreq = direction === "close" ? 1300 : 420;
  const endFreq = direction === "close" ? 360 : 1450;
  filter.frequency.setValueAtTime(startFreq, t);
  filter.frequency.exponentialRampToValueAtTime(endFreq, t + 0.16);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(0.055, t + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(t);
  source.stop(t + 0.19);
}

const PENTATONIC = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

/**
 * Crystalline chime for section stratum arrival or theme switches.
 */
export function playChime(step = 0) {
  if (!soundEnabled || !unlocked) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;

  const t = ctx.currentTime;
  const freq = PENTATONIC[Math.abs(step) % PENTATONIC.length];

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.045, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.3);
}

/**
 * Retro arcade thrust blip for Flappy Rocket.
 */
export function playThrust() {
  unlocked = true;
  if (!soundEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(210, t);
  osc.frequency.exponentialRampToValueAtTime(520, t + 0.08);

  gain.gain.setValueAtTime(0.028, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.095);
}

/**
 * Retro coin/gate score dyad for Flappy Rocket.
 */
export function playScore() {
  if (!soundEnabled || !unlocked) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;

  const t = ctx.currentTime;
  [587.33, 880.0].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t + i * 0.055);
    gain.gain.setValueAtTime(0.05, t + i * 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t + i * 0.055);
    osc.stop(t + i * 0.055 + 0.15);
  });
}

/**
 * Retro thud on Flappy Rocket collision.
 */
export function playCrash() {
  if (!soundEnabled || !unlocked) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;

  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.25);
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.28);
}

export const soundEngine = {
  isSoundEnabled,
  setSoundEnabled,
  toggleSound,
  subscribeSound,
  playTick,
  playPluck,
  playWhoosh,
  playChime,
  playThrust,
  playScore,
  playCrash,
};

export default soundEngine;
