// Câmera e foto para o leitor de código de barras. Quem entende as barras é o barcode.js; o leitor do próprio
// navegador, quando existe, entra como segunda tentativa.
import { cleanCode, decodeImage } from './barcode.js';
import { withImage } from './photos.js';

const EVERY_MS = 120;
const PHOTO_SIDES = [1600, 3000];

let detector; // undefined = ainda não procurei; null = o aparelho não tem
async function nativeDetector() {
  if (detector !== undefined) return detector;
  detector = null;
  try {
    const have = await window.BarcodeDetector.getSupportedFormats();
    const formats = ['ean_13', 'ean_8', 'upc_a'].filter((f) => have.includes(f));
    if (formats.length) detector = new window.BarcodeDetector({ formats });
  } catch {
    // navegador sem BarcodeDetector
  }
  return detector;
}

async function readCanvas(canvas, ctx, angles) {
  const own = decodeImage(ctx.getImageData(0, 0, canvas.width, canvas.height), angles);
  if (own) return own;
  try {
    const found = (await (await nativeDetector())?.detect(canvas)) || [];
    return found.map((b) => cleanCode(b.rawValue)).find(Boolean) || null;
  } catch {
    return null;
  }
}

// Liga a câmera no <video> e chama onCode uma vez, com o primeiro código lido.
// Devolve { stop, torch }; torch é null quando a câmera não tem luz. Dá erro se a câmera não abrir.
export async function startCamera(video, onCode) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  const [track] = stream.getVideoTracks();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let live = true;
  let timer = null;
  let turn = 0;

  const stop = () => {
    live = false;
    clearTimeout(timer);
    track.stop();
    video.srcObject = null;
  };
  async function tick() {
    const { videoWidth: vw, videoHeight: vh } = video;
    if (vw && vh) {
      // Só a parte que aparece na tela (4:3, como o quadro do CSS).
      const w = Math.min(vw, (vh * 4) / 3);
      const h = Math.min(vh, (vw * 3) / 4);
      const scale = Math.min(1, 1280 / w);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
      const code = await readCanvas(canvas, ctx, turn++ % 2 ? [0, 45, 135] : [0, 90]);
      if (!live) return;
      if (code) {
        stop();
        onCode(code);
        return;
      }
    }
    timer = setTimeout(tick, EVERY_MS);
  }

  video.srcObject = stream;
  await video.play().catch(() => {}); // fechar a janela no meio interrompe o play
  const can = track.getCapabilities?.() || {};
  if (can.focusMode?.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
  tick();
  return { stop, torch: can.torch ? (on) => track.applyConstraints({ advanced: [{ torch: on }] }) : null };
}

// Código em uma foto, ou null. Dá erro se o arquivo não for imagem.
export const readPhoto = (file) =>
  withImage(file, async (img) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    for (const side of PHOTO_SIDES) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const code = await readCanvas(canvas, ctx, [0, 90, 45, 135]);
      if (code || scale === 1) return code;
    }
    return null;
  });
