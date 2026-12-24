export type SoundName =
  | 'brush'
  | 'seal'
  | 'gong'
  | 'guzheng'
  | 'sword'
  | 'dice'
  | 'coin'
  | 'alert'
  | 'undo'
  | 'bowl_shake'
  | 'bowl_lift'
  | 'tile_flip'
  | 'qi_cheat'
  | 'prison_clang'
  | 'travel_chime'
  | 'heirloom_chime';

let sharedAudioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;
let soundEnabledFlag = true;

export function setAudioEnabled(enabled: boolean): void {
  soundEnabledFlag = enabled;
}

export function isAudioEnabled(): boolean {
  return soundEnabledFlag;
}

/** Lazy shared AudioContext singleton shared across SFX and ambient music. */
export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

/** Unlock/resume the shared AudioContext in response to a user gesture. */
export function unlockAudio(): AudioContext | null {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore autoplay blocks gracefully
    });
  }
  return ctx;
}

function getAudioContext(): AudioContext | null {
  return unlockAudio();
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 0.6);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache = buffer;
  return buffer;
}

function playBrush(ctx: AudioContext, now: number): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + 0.14);
  filter.Q.value = 1.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.18);
}

function playSeal(ctx: AudioContext, now: number): void {
  // Low stamp thump
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(155, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.26, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);

  // Parchment pop
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.14, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  src.connect(filter).connect(ng).connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.08);
}

function playGong(ctx: AudioContext, now: number): void {
  const partials = [98, 146.8, 220, 293.7, 369.9];
  partials.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 1.4);
    const gain = ctx.createGain();
    const peak = 0.11 / (idx + 1);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45 - idx * 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.5);
  });
}

function playGuzheng(ctx: AudioContext, now: number, reverse = false): void {
  // D pentatonic scale (D4, E4, F#4, A4, B4, D5)
  const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33];
  const notes = reverse ? [...scale].reverse().slice(0, 4) : scale.slice(0, 4);
  notes.forEach((freq, i) => {
    const t = now + i * 0.065;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 5, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.3, t + 0.45);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.58);
  });
}

function playSword(ctx: AudioContext, now: number): void {
  // Metallic FM slash
  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  carrier.type = 'triangle';
  carrier.frequency.setValueAtTime(1850, now);
  carrier.frequency.exponentialRampToValueAtTime(620, now + 0.24);
  mod.frequency.setValueAtTime(420, now);
  modGain.gain.setValueAtTime(750, now);
  modGain.gain.exponentialRampToValueAtTime(20, now + 0.22);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  mod.connect(modGain).connect(carrier.frequency);
  carrier.connect(gain).connect(ctx.destination);
  mod.start(now);
  carrier.start(now);
  mod.stop(now + 0.3);
  carrier.stop(now + 0.3);

  // Air whoosh
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(2200, now);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.07, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  src.connect(filter).connect(ng).connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.16);
}

function playDice(ctx: AudioContext, now: number): void {
  const hits = [0, 0.055, 0.115, 0.19, 0.27];
  hits.forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    const baseFreq = 340 + (idx % 3) * 110;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.032);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 2.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 - idx * 0.015, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  });
}

function playCoin(ctx: AudioContext, now: number): void {
  const freqs = [1568, 2093];
  freqs.forEach((freq, i) => {
    const t = now + i * 0.055;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  });
}

function playAlert(ctx: AudioContext, now: number): void {
  [0, 0.14].forEach((offset, i) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(i === 0 ? 311 : 277, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  });
}

function playBowlShake(ctx: AudioContext, now: number): void {
  const hits = [0, 0.06, 0.12, 0.18, 0.25, 0.32];
  hits.forEach((offset, idx) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + (idx % 3) * 140, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.045);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085 - idx * 0.008, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  });
}

function playBowlLift(ctx: AudioContext, now: number): void {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

function playTileFlip(ctx: AudioContext, now: number): void {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2100, now);
  filter.Q.value = 3.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.065);

  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(690, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.05);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.09, now);
  og.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(og).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

function playQiCheat(ctx: AudioContext, now: number): void {
  [523.25, 783.99, 1046.5].forEach((freq, idx) => {
    const t = now + idx * 0.04;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.34);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.065 / (idx + 1), t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

function playPrisonClang(ctx: AudioContext, now: number): void {
  [185, 293, 466].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 0 ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.9, now + 0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq * 1.8;
    filter.Q.value = 4.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 / (idx + 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  });
}

function playTravelChime(ctx: AudioContext, now: number): void {
  [392.0, 493.88, 587.33].forEach((freq, i) => {
    const t = now + i * 0.075;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.48);
  });
}

function playHeirloomChime(ctx: AudioContext, now: number): void {
  [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
    const t = now + i * 0.06;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.68);
  });
}

export function playSound(name: SoundName, forceEnabled?: boolean): void {
  const enabled = forceEnabled ?? soundEnabledFlag;
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  try {
    switch (name) {
      case 'brush':
        playBrush(ctx, now);
        break;
      case 'seal':
        playSeal(ctx, now);
        break;
      case 'gong':
        playGong(ctx, now);
        break;
      case 'guzheng':
        playGuzheng(ctx, now, false);
        break;
      case 'undo':
        playGuzheng(ctx, now, true);
        break;
      case 'sword':
        playSword(ctx, now);
        break;
      case 'dice':
        playDice(ctx, now);
        break;
      case 'coin':
        playCoin(ctx, now);
        break;
      case 'alert':
        playAlert(ctx, now);
        break;
      case 'bowl_shake':
        playBowlShake(ctx, now);
        break;
      case 'bowl_lift':
        playBowlLift(ctx, now);
        break;
      case 'tile_flip':
        playTileFlip(ctx, now);
        break;
      case 'qi_cheat':
        playQiCheat(ctx, now);
        break;
      case 'prison_clang':
        playPrisonClang(ctx, now);
        break;
      case 'travel_chime':
        playTravelChime(ctx, now);
        break;
      case 'heirloom_chime':
        playHeirloomChime(ctx, now);
        break;
    }
  } catch {
    // Ignore synth errors cleanly on restricted WebViews
  }
}
