/** The clap: a short burst of filtered noise with a fast decay, synthesised so the skin ships no audio file. */
const CLAP = { frequency: 1800, peak: 0.5, q: 0.9, seconds: 0.09 } as const;
const DECAY_POWER = 4;

let audioContext: AudioContext | null = null;

export const playClap = (volume: number): void => {
  if (typeof AudioContext === "undefined" || volume <= 0) {
    return;
  }
  audioContext ??= new AudioContext();
  const context = audioContext;
  if (context.state === "suspended") {
    context.resume().catch(() => {
      // Autoplay policy: the clap is decoration, playback goes on without it.
    });
  }

  const length = Math.floor(context.sampleRate * CLAP.seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    samples[index] = (Math.random() * 2 - 1) * (1 - index / length) ** DECAY_POWER;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = CLAP.frequency;
  filter.Q.value = CLAP.q;
  gain.gain.value = CLAP.peak * volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
};
