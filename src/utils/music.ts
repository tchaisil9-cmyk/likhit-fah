import type { EraMood } from '../types/game';
import { getSharedAudioContext, unlockAudio } from './audio';

/**
 * Ambient ancient Chinese pentatonic music synthesizer (Web Audio API).
 * Zero external audio files — works 100% offline.
 * Voices: plucked Guzheng-like string, breathy Dizi bamboo flute, soft wind drone.
 */

// Frequencies in Hz (Pentatonic scales)
const SCALES: Record<'bright' | 'melancholy' | 'tense', number[]> = {
  // C major pentatonic (D-centered gong-shang-jue-zhi-yu feel)
  bright: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
  // A minor pentatonic (mournful, autumnal, famine/declining)
  melancholy: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  // D minor/pentatonic low-heavy (border war / chaos)
  tense: [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 329.63, 392.0],
};

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let loopTimer: number | null = null;
let musicEnabled = true;
let currentMood: EraMood = 'prosperous';
let stepIndex = 0;
let isPlaying = false;
let pausedByVisibility = false;
let visibilityBound = false;
let droneOsc: OscillatorNode | null = null;
let droneGain: GainNode | null = null;

function getScaleKey(mood: EraMood): 'bright' | 'melancholy' | 'tense' {
  if (mood === 'prosperous') return 'bright';
  if (mood === 'declining' || mood === 'famine') return 'melancholy';
  return 'tense';
}

function bindVisibilityHandler(): void {
  if (visibilityBound || typeof document === 'undefined') return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (isPlaying) {
        pausedByVisibility = true;
        if (loopTimer !== null) {
          window.clearInterval(loopTimer);
          loopTimer = null;
        }
        stopDrone();
        if (audioCtx && audioCtx.state === 'running') {
          audioCtx.suspend().catch(() => {});
        }
      }
    } else if (pausedByVisibility) {
      pausedByVisibility = false;
      if (musicEnabled) {
        const ctx = unlockAudio();
        if (ctx && ctx.state === 'running') {
          beginLoop();
        } else if (ctx) {
          ctx.resume().then(() => {
            if (musicEnabled && isPlaying && !document.hidden) beginLoop();
          }).catch(() => {});
        }
      }
    }
  });
}

function ensureContext(): AudioContext | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  if (audioCtx !== ctx || !masterGain) {
    try {
      audioCtx = ctx;
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.22;
      masterGain.connect(ctx.destination);
      droneOsc = null;
      droneGain = null;
    } catch {
      return null;
    }
  }
  bindVisibilityHandler();
  return audioCtx;
}

function beginLoop(): void {
  if (typeof window === 'undefined' || !musicEnabled || !isPlaying) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  if (loopTimer !== null) return;
  tickMusic();
  const intervalMs = getScaleKey(currentMood) === 'tense' ? 1350 : 1650;
  loopTimer = window.setInterval(tickMusic, intervalMs);
}

function playGuzhengPluck(ctx: AudioContext, dest: AudioNode, freq: number, volume = 0.16, duration = 2.4) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(0.28, now);
  hGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.45);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq * 5.2, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.4), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(filter);
  harmonic.connect(hGain);
  hGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}

function playFluteNote(ctx: AudioContext, dest: AudioNode, freq: number, volume = 0.065, duration = 3.2) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const vib = ctx.createOscillator();
  const vibGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  vib.type = 'sine';
  vib.frequency.setValueAtTime(5.2, now);
  vibGain.gain.setValueAtTime(0.0, now);
  vibGain.gain.linearRampToValueAtTime(freq * 0.011, now + 0.55);
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq * 1.1, now);
  filter.Q.setValueAtTime(1.4, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.42);
  gain.gain.setValueAtTime(volume * 0.82, now + duration * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(now);
  vib.start(now);
  osc.stop(now + duration + 0.08);
  vib.stop(now + duration + 0.08);
}

function playWarDrum(ctx: AudioContext, dest: AudioNode, volume = 0.14) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(98, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.55);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + 0.9);
}

function ensureDrone(ctx: AudioContext, dest: AudioNode, key: 'bright' | 'melancholy' | 'tense') {
  const freq = key === 'bright' ? 130.81 : key === 'melancholy' ? 110.0 : 73.42;
  if (!droneOsc || !droneGain) {
    droneOsc = ctx.createOscillator();
    droneGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(freq, ctx.currentTime);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, ctx.currentTime);
    droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    droneGain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 1.8);
    droneOsc.connect(lp);
    lp.connect(droneGain);
    droneGain.connect(dest);
    droneOsc.start();
  } else {
    droneOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.8);
    droneGain.gain.setTargetAtTime(0.04, ctx.currentTime, 0.6);
  }
}

function stopDrone() {
  if (droneGain && audioCtx) {
    droneGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.25);
  }
}

const BRIGHT_PATTERN = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 6, 5, 4, 2, 1, 2];
const MELANCHOLY_PATTERN = [5, 4, 3, 1, 0, 1, 3, 2, 4, 3, 1, 0, 2, 1, 0, 0];
const TENSE_PATTERN = [0, 0, 2, 3, 0, 2, 4, 3, 1, 0, 3, 2, 0, 0, 1, 2];

function tickMusic() {
  if (!musicEnabled || !isPlaying) return;
  const ctx = ensureContext();
  if (!ctx || !masterGain || ctx.state !== 'running') return;

  const key = getScaleKey(currentMood);
  const scale = SCALES[key];
  const pattern =
    key === 'bright' ? BRIGHT_PATTERN : key === 'melancholy' ? MELANCHOLY_PATTERN : TENSE_PATTERN;

  const noteIdx = pattern[stepIndex % pattern.length];
  const freq = scale[Math.min(scale.length - 1, noteIdx)];
  ensureDrone(ctx, masterGain, key);

  // Guzheng gentle arpeggio / pluck
  playGuzhengPluck(ctx, masterGain, freq, key === 'tense' ? 0.13 : 0.14, key === 'bright' ? 2.6 : 3.0);

  // Occasional higher grace pluck
  if (stepIndex % 4 === 2 && key === 'bright') {
    const graceIdx = Math.min(scale.length - 1, noteIdx + 2);
    window.setTimeout(() => {
      if (musicEnabled && isPlaying && audioCtx && masterGain && audioCtx.state === 'running') {
        playGuzhengPluck(audioCtx, masterGain, scale[graceIdx], 0.085, 2.0);
      }
    }, 380);
  }

  // Soft bamboo flute melody every 4 beats
  if (stepIndex % 4 === 0) {
    const fluteFreq = scale[Math.min(scale.length - 1, (noteIdx + 3) % scale.length)];
    playFluteNote(ctx, masterGain, fluteFreq, key === 'bright' ? 0.055 : 0.048, 3.6);
  }

  // Subtle war drum pulse in tense/war eras
  if (key === 'tense' && stepIndex % 4 === 0) {
    playWarDrum(ctx, masterGain, 0.11);
  }

  stepIndex += 1;
}

export function startAmbientMusic(mood?: EraMood): void {
  if (mood) currentMood = mood;
  if (!musicEnabled) return;
  const ctx = ensureContext();
  if (!ctx || !masterGain) return;

  isPlaying = true;
  if (ctx.state === 'running') {
    beginLoop();
    return;
  }

  // Do NOT start an eager setInterval while suspended before first user gesture.
  ctx.resume().then(() => {
    if (musicEnabled && isPlaying && ctx.state === 'running') {
      beginLoop();
    }
  }).catch(() => {});
}

export function stopAmbientMusic(): void {
  isPlaying = false;
  pausedByVisibility = false;
  if (loopTimer !== null) {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
  stopDrone();
}

export function setMusicEnabled(enabled: boolean): void {
  musicEnabled = enabled;
  if (!enabled) {
    stopAmbientMusic();
  } else {
    startAmbientMusic(currentMood);
  }
}

export function isMusicEnabled(): boolean {
  return musicEnabled;
}

export function setMusicMood(mood: EraMood): void {
  if (currentMood === mood) return;
  currentMood = mood;
  if (isPlaying && loopTimer !== null) {
    window.clearInterval(loopTimer);
    const intervalMs = getScaleKey(mood) === 'tense' ? 1350 : 1650;
    loopTimer = window.setInterval(tickMusic, intervalMs);
  }
}

export function unlockMusicOnGesture(): void {
  if (!musicEnabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  isPlaying = true;
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (musicEnabled && isPlaying && ctx.state === 'running') beginLoop();
    }).catch(() => {});
  } else if (loopTimer === null) {
    beginLoop();
  }
}
