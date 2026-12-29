// Procedural Web Audio API Stadium Soundscape, Music & SFX Engine

let ctx: AudioContext | null = null;
let sfxMuted = false;
let musicMuted = false;

let noiseBuffer: AudioBuffer | null = null;
let crowdSource: AudioBufferSourceNode | null = null;
let crowdGain: GainNode | null = null;
let crowdFilter: BiquadFilterNode | null = null;

let musicInterval: number | null = null;
let musicActive = false;
let musicStep = 0;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(c: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  // Pink-ish noise for realistic stadium crowd warmth
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
  }
  noiseBuffer = buf;
  return buf;
}

// ---------- MUTE CONTROLS ----------

export function setMuted(value: boolean) {
  sfxMuted = value;
  if (value) {
    stopCrowdAmbience();
  }
}

export function isMuted() {
  return sfxMuted;
}

export function setMusicMuted(value: boolean) {
  musicMuted = value;
  if (value) {
    stopBackgroundMusic();
  } else {
    startBackgroundMusic();
  }
}

export function isMusicMuted() {
  return musicMuted;
}

// ---------- BACKGROUND FOOTBALL ANTHEM MUSIC ----------

// Uplifting stadium-cinema chord progression (D minor -> Bb -> F -> C)
const CHORDS = [
  [146.83, 220.0, 293.66, 349.23], // Dm
  [116.54, 174.61, 233.08, 293.66], // Bb
  [174.61, 220.0, 261.63, 349.23], // F
  [130.81, 196.0, 261.63, 329.63], // C
];

const MELODY = [587.33, 523.25, 440.0, 523.25, 466.16, 440.0, 392.0, 440.0, 523.25, 587.33, 698.46, 659.25, 523.25, 440.0, 392.0, 349.23];

function playMusicTick() {
  if (musicMuted) return;
  const c = ensureCtx();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime;

  const chordIdx = Math.floor(musicStep / 4) % CHORDS.length;
  const beatInBar = musicStep % 4;

  // Warm pad chord on beat 0
  if (beatInBar === 0) {
    CHORDS[chordIdx].forEach((freq) => {
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 2.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.014, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 2.45);
    });
  }

  // Soft stadium pulse bass
  if (beatInBar === 0 || beatInBar === 2) {
    const bass = c.createOscillator();
    const bg = c.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(CHORDS[chordIdx][0] * 0.5, now);
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(0.032, now + 0.03);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    bass.connect(bg);
    bg.connect(c.destination);
    bass.start(now);
    bass.stop(now + 0.44);
  }

  // Crisp pluck arpeggio melody
  const mNote = MELODY[musicStep % MELODY.length];
  const osc = c.createOscillator();
  const mg = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(mNote, now);
  mg.gain.setValueAtTime(0.0001, now);
  mg.gain.linearRampToValueAtTime(0.012, now + 0.02);
  mg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  osc.connect(mg);
  mg.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.5);

  musicStep++;
}

export function startBackgroundMusic() {
  if (musicMuted || musicActive) return;
  const c = ensureCtx();
  if (!c) return;
  musicActive = true;
  musicInterval = window.setInterval(playMusicTick, 620);
}

export function stopBackgroundMusic() {
  musicActive = false;
  if (musicInterval !== null) {
    window.clearInterval(musicInterval);
    musicInterval = null;
  }
}

export function unlockAudioOnFirstGesture() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') {
    c.resume().catch(() => {});
  }
  if (!musicMuted && !musicActive) {
    startBackgroundMusic();
  }
}

// ---------- STADIUM CROWD AMBIENCE ----------

export function startCrowdAmbience(intensity: 'normal' | 'tense' = 'normal') {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  if (crowdSource && crowdGain && crowdFilter) {
    const targetGain = intensity === 'tense' ? 0.14 : 0.075;
    const targetFreq = intensity === 'tense' ? 980 : 640;
    crowdGain.gain.setTargetAtTime(targetGain, c.currentTime, 0.35);
    crowdFilter.frequency.setTargetAtTime(targetFreq, c.currentTime, 0.35);
    return;
  }

  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(c);
  src.loop = true;

  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(intensity === 'tense' ? 980 : 640, c.currentTime);
  filter.Q.setValueAtTime(0.65, c.currentTime);

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.001, c.currentTime);
  gain.gain.linearRampToValueAtTime(intensity === 'tense' ? 0.14 : 0.075, c.currentTime + 0.6);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start();

  crowdSource = src;
  crowdFilter = filter;
  crowdGain = gain;
}

export function stopCrowdAmbience() {
  if (crowdSource && crowdGain && ctx) {
    try {
      const now = ctx.currentTime;
      crowdGain.gain.setTargetAtTime(0.0001, now, 0.2);
      const old = crowdSource;
      window.setTimeout(() => {
        try {
          old.stop();
          old.disconnect();
        } catch {
          // ignore
        }
      }, 650);
    } catch {
      // ignore
    }
  }
  crowdSource = null;
  crowdGain = null;
  crowdFilter = null;
}

// ---------- MATCH SFX ----------

export function playClick() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(280, c.currentTime + 0.045);
  gain.gain.setValueAtTime(0.04, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.05);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.055);
}

export function playBallKick() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
  gain.gain.setValueAtTime(0.28, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

export function playNetSwish() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.setValueAtTime(1800, now);
  const g = c.createGain();
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  src.connect(f);
  f.connect(g);
  g.connect(c.destination);
  src.start(now);
  src.stop(now + 0.28);
}

export function playWhistle() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const mod = c.createOscillator();
  const modGain = c.createGain();
  const gain = c.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2650, now);
  mod.frequency.setValueAtTime(28, now);
  modGain.gain.setValueAtTime(140, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

  mod.connect(modGain);
  modGain.connect(osc.frequency);
  osc.connect(gain);
  gain.connect(c.destination);

  osc.start(now);
  mod.start(now);
  osc.stop(now + 0.45);
  mod.stop(now + 0.45);
}

export function playGoalCheer() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;

  // Massive erupting crowd roar
  const roar = c.createBufferSource();
  roar.buffer = getNoiseBuffer(c);
  const rf = c.createBiquadFilter();
  rf.type = 'bandpass';
  rf.frequency.setValueAtTime(750, now);
  rf.frequency.exponentialRampToValueAtTime(1650, now + 0.4);
  rf.frequency.exponentialRampToValueAtTime(920, now + 2.8);
  rf.Q.setValueAtTime(0.55, now);

  const rg = c.createGain();
  rg.gain.setValueAtTime(0.001, now);
  rg.gain.linearRampToValueAtTime(0.55, now + 0.14);
  rg.gain.setValueAtTime(0.48, now + 1.2);
  rg.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

  roar.connect(rf);
  rf.connect(rg);
  rg.connect(c.destination);
  roar.start(now);
  roar.stop(now + 3.3);

  // Subtle flare sizzle hiss
  const flare = c.createBufferSource();
  flare.buffer = getNoiseBuffer(c);
  const ff = c.createBiquadFilter();
  ff.type = 'highpass';
  ff.frequency.setValueAtTime(3400, now);
  const fg = c.createGain();
  fg.gain.setValueAtTime(0.001, now + 0.25);
  fg.gain.linearRampToValueAtTime(0.08, now + 0.55);
  fg.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
  flare.connect(ff);
  ff.connect(fg);
  fg.connect(c.destination);
  flare.start(now + 0.25);
  flare.stop(now + 2.7);

  // Celebratory stadium brass horn chord
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.055);
    gain.gain.setValueAtTime(0.001, now + i * 0.055);
    gain.gain.linearRampToValueAtTime(0.06, now + i * 0.055 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.72);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now + i * 0.055);
    osc.stop(now + i * 0.055 + 0.75);
  });
}

export function playMiss() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;

  // Crowd groan / sigh
  const groan = c.createBufferSource();
  groan.buffer = getNoiseBuffer(c);
  const gf = c.createBiquadFilter();
  gf.type = 'bandpass';
  gf.frequency.setValueAtTime(720, now);
  gf.frequency.exponentialRampToValueAtTime(260, now + 0.9);
  gf.Q.setValueAtTime(0.8, now);
  const gg = c.createGain();
  gg.gain.setValueAtTime(0.001, now);
  gg.gain.linearRampToValueAtTime(0.28, now + 0.12);
  gg.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
  groan.connect(gf);
  gf.connect(gg);
  gg.connect(c.destination);
  groan.start(now);
  groan.stop(now + 1.1);

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
  gain.gain.setValueAtTime(0.03, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

export function playSuccessChime() {
  if (sfxMuted) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  [587.33, 880].forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    gain.gain.setValueAtTime(0.04, now + i * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.25);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 0.27);
  });
}
