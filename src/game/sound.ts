let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let currentVoiceSource: AudioBufferSourceNode | null = null;
let isMuted = false;

export function initAudio(muted: boolean): void {
  isMuted = muted;
  try {
    if (!audioCtx) {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioContextCtor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : 1;
      masterGain.connect(audioCtx.destination);
      noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

export function setAudioMuted(muted: boolean): void {
  isMuted = muted;
  if (masterGain) {
    masterGain.gain.value = muted ? 0 : 1;
  }
  if (muted) {
    stopActiveVoice();
  }
}

export function stopActiveVoice(): void {
  if (currentVoiceSource) {
    try {
      currentVoiceSource.stop();
      currentVoiceSource.disconnect();
    } catch {
      // Ignore already stopped source
    }
    currentVoiceSource = null;
  }
}

export async function playVoiceWav(wavBytes: ArrayBuffer): Promise<boolean> {
  if (isMuted) return true;
  if (!audioCtx || !masterGain) {
    return false;
  }
  try {
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    const decoded = await audioCtx.decodeAudioData(wavBytes.slice(0));
    if (isMuted || !audioCtx || !masterGain) return true;
    stopActiveVoice();
    const src = audioCtx.createBufferSource();
    const voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1.25;
    src.buffer = decoded;
    src.connect(voiceGain);
    voiceGain.connect(masterGain);
    src.onended = () => {
      if (currentVoiceSource === src) {
        currentVoiceSource = null;
      }
    };
    currentVoiceSource = src;
    src.start();
    return true;
  } catch {
    return false;
  }
}

export function suspendAudio(): void {
  if (audioCtx && audioCtx.state === 'running') {
    void audioCtx.suspend();
  }
}

export function resumeAudio(): void {
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
}

function applyEnvelope(
  src: AudioScheduledSourceNode,
  volume: number,
  startTime: number,
  duration: number,
  intermediateNode?: AudioNode,
): void {
  if (!audioCtx || !masterGain) return;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  src.connect(intermediateNode ?? gain);
  if (intermediateNode) {
    intermediateNode.connect(gain);
  }
  gain.connect(masterGain);
  src.start(startTime);
  src.stop(startTime + duration);
}

export function playNoise(freq: number, volume: number, duration: number, delay = 0): void {
  if (!audioCtx || !noiseBuffer) return;
  const src = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  src.buffer = noiseBuffer;
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  applyEnvelope(src, volume, audioCtx.currentTime + delay, duration, filter);
}

function playTone(
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  volume: number,
  duration: number,
  delay = 0,
): void {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const startTime = audioCtx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
  applyEnvelope(osc, volume, startTime, duration);
}

export const snd = {
  shot() {
    playNoise(2500, 0.35, 0.12);
    playTone('square', 180, 50, 0.2, 0.1);
  },
  hit() {
    playNoise(600, 0.2, 0.07);
  },
  clang() {
    playTone('square', 1400, 900, 0.18, 0.15);
    playTone('triangle', 2100, 1700, 0.15, 0.2);
  },
  fire() {
    playNoise(900, 0.4, 0.5);
    playTone('sawtooth', 200, 90, 0.1, 0.4);
  },
  die() {
    playTone('sawtooth', 220, 55, 0.18, 0.35);
    playNoise(500, 0.2, 0.2);
  },
  growl() {
    const pitch = 70 + Math.random() * 50;
    playTone('sawtooth', pitch, pitch * 1.5, 0.1, 0.3);
    playTone('sawtooth', pitch * 1.4, pitch * 0.6, 0.12, 0.45, 0.25);
  },
  boss() {
    playTone('sawtooth', 90, 30, 0.45, 1.4);
    playTone('square', 55, 40, 0.25, 1.4);
    playNoise(250, 0.5, 1.2);
  },
  reload() {
    playNoise(5000, 0.3, 0.04);
    playTone('square', 500, 300, 0.08, 0.05, 0.15);
  },
  ready() {
    playNoise(4000, 0.35, 0.05);
    playNoise(6000, 0.35, 0.05, 0.1);
  },
  bang() {
    playNoise(220, 0.9, 1.1);
    playTone('triangle', 90, 30, 0.5, 0.9);
  },
  buy() {
    playTone('triangle', 520, 540, 0.2, 0.1);
    playTone('triangle', 780, 800, 0.2, 0.18, 0.1);
  },
  wave() {
    [400, 500, 650].forEach((freq, idx) => {
      playTone('triangle', freq, freq, 0.2, 0.2, idx * 0.15);
    });
  },
  over() {
    [300, 230, 170, 100].forEach((freq, idx) => {
      playTone('sawtooth', freq, freq * 0.8, 0.2, 0.35, idx * 0.3);
    });
  },
  buildingHit() {
    playNoise(300, 0.25, 0.12);
  },
  throwGrenade() {
    playNoise(1400, 0.22, 0.14);
    playTone('triangle', 320, 170, 0.14, 0.14);
  },
  headshot() {
    playTone('triangle', 880, 1320, 0.2, 0.11);
    playTone('sine', 1320, 1760, 0.14, 0.14, 0.04);
  },
  shotgun() {
    playNoise(1400, 0.55, 0.22);
    playTone('sawtooth', 140, 38, 0.28, 0.18);
  },
  ak47() {
    playNoise(3200, 0.34, 0.09);
    playTone('square', 220, 70, 0.18, 0.07);
  },
  zap() {
    playTone('sawtooth', 950, 320, 0.16, 0.09);
    playNoise(4200, 0.18, 0.07);
  },
};
