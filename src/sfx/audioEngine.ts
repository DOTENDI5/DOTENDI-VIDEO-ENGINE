type AudioContextConstructor = typeof AudioContext;

type NoiseOptions = {
  duration: number;
  gain: number;
  startFrequency: number;
  endFrequency: number;
};

let context: AudioContext | null = null;

const getAudioContext = () => {
  if (typeof window === "undefined") {
    return null;
  }
  const AudioContextClass = window.AudioContext ?? (window as Window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }
  context ??= new AudioContextClass();
  if (context.state === "suspended") {
    void context.resume();
  }
  return context;
};

const createNoise = (audioContext: AudioContext, duration: number) => {
  const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  return source;
};

const playNoise = ({ duration, gain, startFrequency, endFrequency }: NoiseOptions) => {
  const audioContext = getAudioContext();
  if (!audioContext) {
    return;
  }
  const source = createNoise(audioContext, duration);
  const filter = audioContext.createBiquadFilter();
  const output = audioContext.createGain();
  const now = audioContext.currentTime;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(startFrequency, now);
  filter.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
  output.gain.setValueAtTime(0.0001, now);
  output.gain.exponentialRampToValueAtTime(gain, now + 0.015);
  output.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(output).connect(audioContext.destination);
  source.start(now);
  source.stop(now + duration);
};

export const whoosh = () => playNoise({ duration: 0.25, gain: 0.16, startFrequency: 500, endFrequency: 2400 });

export const tick = () => {
  const audioContext = getAudioContext();
  if (!audioContext) {
    return;
  }
  const oscillator = audioContext.createOscillator();
  const output = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, now);
  output.gain.setValueAtTime(0.05, now);
  output.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  oscillator.connect(output).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.06);
};

export const chime = () => {
  const audioContext = getAudioContext();
  if (!audioContext) {
    return;
  }
  [880, 1320, 1760].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const output = audioContext.createGain();
    const start = audioContext.currentTime + index * 0.05;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    output.gain.setValueAtTime(0.0001, start);
    output.gain.exponentialRampToValueAtTime(0.07, start + 0.008);
    output.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
    oscillator.connect(output).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.42);
  });
};

export const impact = () => {
  const audioContext = getAudioContext();
  if (!audioContext) {
    return;
  }
  const oscillator = audioContext.createOscillator();
  const output = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(200, now);
  oscillator.frequency.exponentialRampToValueAtTime(40, now + 0.3);
  output.gain.setValueAtTime(0.2, now);
  output.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  oscillator.connect(output).connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.3);
};

export const riser = () => playNoise({ duration: 0.8, gain: 0.12, startFrequency: 200, endFrequency: 4000 });
