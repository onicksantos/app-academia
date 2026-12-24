// Fotos de progresso. Ficam no IndexedDB do aparelho: não cabem no localStorage e não entram no backup.
import { parseDateKey } from './stats.js';

export const PHOTO_EVERY_DAYS = 15;
const MAX_SIDE = 1600;

// Da mais nova para a mais antiga; no mesmo dia, a última adicionada vem antes.
export const sortPhotos = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.addedAt - a.addedAt);

// Lembrete: { days: dias desde a última foto (null sem foto), left: quantos faltam, due: está na hora }.
export function photoReminder(list, today) {
  if (!list.length) return { days: null, left: 0, due: true };
  const last = sortPhotos(list)[0].date;
  const days = Math.round((parseDateKey(today) - parseDateKey(last)) / 864e5);
  const left = Math.max(0, PHOTO_EVERY_DAYS - days);
  return { days, left, due: left === 0 };
}

// Quando a notificação deve sair: às 9h do dia em que a próxima foto vence.
export function reminderAt(list) {
  const d = parseDateKey(sortPhotos(list)[0].date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + PHOTO_EVERY_DAYS, 9).getTime();
}

// Peso registrado no dia da foto ou até 7 dias antes; mais velho que isso não representa a foto.
export function weightNear(bodyweights, date) {
  const near = bodyweights
    .map((e) => ({ kg: e.kg, days: Math.round((parseDateKey(date) - parseDateKey(e.date)) / 864e5) }))
    .filter((e) => e.days >= 0 && e.days <= 7)
    .sort((a, b) => a.days - b.days);
  return near.length ? near[0].kg : null;
}

// ---------- armazenamento ----------
let db = null;
const open = () =>
  (db ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('academia-fotos', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fotos', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    db = null;
    throw err;
  }));

// Só termina quando a transação grava de verdade (falta de espaço aparece aqui, não no pedido).
async function run(mode, fn) {
  const tx = (await open()).transaction('fotos', mode);
  const req = fn(tx.objectStore('fotos'));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

const withUrl = (p) => ({ ...p, url: URL.createObjectURL(p.blob) });
export const loadPhotos = async () => sortPhotos((await run('readonly', (s) => s.getAll())).map(withUrl));
export async function addPhoto(photo) {
  await run('readwrite', (s) => s.put(photo));
  return withUrl(photo);
}
export const deletePhoto = (id) => run('readwrite', (s) => s.delete(id));
export const clearPhotos = () => run('readwrite', (s) => s.clear());

// Abre um arquivo de imagem e passa para `use`; o endereço temporário é liberado no fim.
export async function withImage(file, use) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    // onload em vez de decode(): decode() fica parado enquanto o app volta da galeria em segundo plano.
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    return await use(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Reduz a foto e regrava em JPEG, o que também tira a localização que a câmera guarda no arquivo.
export const shrinkPhoto = (file) =>
  withImage(file, async (img) => {
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('sem imagem');
    return blob;
  });
