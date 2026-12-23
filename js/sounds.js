// Sons do app, gerados na hora (sem arquivos): avisos de fim de descanso e a música do PR.

// Uma nota. `ring` = som que bate e vai sumindo (sino); sem ele a nota fica firme até o fim.
function tone(out, t, { type = 'square', f, to = f, dur, g = 0.6, ring = false }) {
  const ctx = out.context;
  const o = ctx.createOscillator();
  const env = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.linearRampToValueAtTime(to, t + dur);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(g, t + 0.006);
  if (!ring) env.gain.setValueAtTime(g, t + dur - 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(env).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}

function bell(out, t, f, dur, g) {
  // parciais fora da escala harmônica dão o timbre de metal
  for (const [ratio, amp, len] of [[1, 1, 1], [2, 0.6, 0.8], [2.76, 0.5, 0.55], [5.4, 0.25, 0.3]]) {
    tone(out, t, { type: 'sine', f: f * ratio, dur: dur * len, g: g * amp, ring: true });
  }
}

function whistle(out, t, dur) {
  // a bolinha do apito faz a nota tremer
  for (const [f, g] of [[2850, 0.8], [3150, 0.5]]) {
    const o = tone(out, t, { type: 'triangle', f, dur, g });
    const lfo = out.context.createOscillator();
    const depth = out.context.createGain();
    lfo.frequency.value = 38;
    depth.gain.value = 170;
    lfo.connect(depth).connect(o.frequency);
    lfo.start(t);
    lfo.stop(t + dur);
  }
}

const REST_SOUNDS = {
  bipe: ['Bipe duplo', (out, t) => [0, 0.2, 0.65, 0.85].forEach((d) => tone(out, t + d, { f: 1320, dur: 0.14, g: 0.9 }))],
  despertador: [
    'Despertador',
    (out, t) => [0, 0.62, 1.24].forEach((d) => [0, 1, 2, 3].forEach((i) => tone(out, t + d + i * 0.11, { f: 2093, dur: 0.07, g: 0.9 }))),
  ],
  ringue: ['Gongo de ringue', (out, t) => [0, 0.32, 0.64].forEach((d) => bell(out, t + d, 1050, 1.5, 1.1))],
  apito: [
    'Apito',
    (out, t) => {
      whistle(out, t, 0.22);
      whistle(out, t + 0.34, 0.75);
    },
  ],
  buzina: [
    'Buzina',
    (out, t) =>
      [[0, 0.22], [0.32, 0.22], [0.64, 0.8]].forEach(([d, dur]) => [466, 587, 932].forEach((f) => tone(out, t + d, { type: 'sawtooth', f, dur, g: 0.7 }))),
  ],
  sirene: [
    'Sirene',
    (out, t) =>
      [0, 1, 2].forEach((i) => {
        tone(out, t + i * 0.6, { type: 'sawtooth', f: 850, to: 1700, dur: 0.3, g: 0.9 });
        tone(out, t + i * 0.6 + 0.3, { type: 'sawtooth', f: 1700, to: 850, dur: 0.3, g: 0.9 });
      }),
  ],
  fanfarra: [
    'Fanfarra',
    (out, t) => [[0, 784, 0.13], [0.15, 988, 0.13], [0.3, 1175, 0.13], [0.45, 1568, 0.6]].forEach(([d, f, dur]) => tone(out, t + d, { f, dur, g: 0.85 })),
  ],
  suave: [
    'Sino suave',
    (out, t) => {
      bell(out, t, 1319, 1.1, 0.45);
      bell(out, t + 0.4, 1047, 1.6, 0.45);
    },
  ],
};
export const DEFAULT_SOUND = 'bipe';
export const SOUND_LIST = Object.entries(REST_SOUNDS).map(([id, [name]]) => ({ id, name }));
export const isSound = (id) => SOUND_LIST.some((s) => s.id === id);

const prSong = (out, t) => [523, 659, 784, 1047].forEach((f, i) => tone(out, t + i * 0.11, { type: 'triangle', f, dur: i === 3 ? 0.5 : 0.18, g: 0.9, ring: true }));

// Curva suave que segura os picos em 1: dá para tocar no máximo sem estalar.
const LIMIT = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3));

// Monta o som em qualquer contexto de áudio e devolve o controle final de volume (0 a 100).
export function buildSound(ctx, id, volume, t) {
  const input = ctx.createGain();
  const limiter = ctx.createWaveShaper();
  const master = ctx.createGain();
  input.gain.value = 0.5;
  limiter.curve = LIMIT;
  master.gain.value = (volume / 100) ** 2;
  input.connect(limiter).connect(master).connect(ctx.destination);
  (id === 'pr' ? prSong : REST_SOUNDS[isSound(id) ? id : DEFAULT_SOUND][1])(input, t);
  return master;
}

// O mesmo som pronto para o Android tocar sozinho: WAV mono de 16 bits em base64.
export async function renderWav(id, volume) {
  const rate = 44100;
  const ctx = new OfflineAudioContext(1, rate * 3, rate);
  buildSound(ctx, id, volume, 0.02);
  const samples = (await ctx.startRendering()).getChannelData(0);
  let n = samples.length;
  while (n > 1 && Math.abs(samples[n - 1]) < 0.0005) n--; // sem o silêncio do fim
  const wav = new DataView(new ArrayBuffer(44 + n * 2));
  const text = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  wav.setUint32(4, 36 + n * 2, true);
  text(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true); // PCM
  wav.setUint16(22, 1, true); // canais
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  text(36, 'data');
  wav.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  const bytes = new Uint8Array(wav.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

let audio = null;
let current = null;

// Chamar num toque do usuário: o navegador só libera som depois disso.
export function wakeAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    return audio;
  } catch {
    return null; // som é opcional
  }
}

// Um som por vez: tocar outro corta o anterior.
export function playSound(id, volume) {
  const ctx = wakeAudio();
  if (current) current.disconnect();
  current = ctx && volume > 0 ? buildSound(ctx, id, volume, ctx.currentTime + 0.03) : null;
}
