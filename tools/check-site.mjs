// Depois de publicar: confere se o site entrega exatamente os arquivos do manifesto local, como o app vai baixar.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const SITE = 'https://onicksantos.github.io/app-academia/';
const local = readFileSync(new URL('../update.txt', import.meta.url), 'utf8');
const get = async (path) => {
  const res = await fetch(SITE + path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
};
const until = Date.now() + 100_000;
while ((await get(`update.txt?t=${Date.now()}`).catch(() => '')).toString() !== local) {
  if (Date.now() > until) throw new Error('O site ainda não entrega o manifesto novo');
  await new Promise((r) => setTimeout(r, 5000));
}
const files = local.split('\n').filter((l) => l.startsWith('file ')).map((l) => l.split(' '));
const bad = [];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let f; (f = files.pop()); ) {
      const [, hash, , path] = f;
      const ok = await get(`${path}?v=${hash}`).then((b) => createHash('sha256').update(b).digest('hex') === hash, () => false);
      if (!ok) bad.push(path);
    }
  }),
);
console.log(bad.length ? `NÃO CONFEREM: ${bad.join(', ')}` : 'site confere com o manifesto');
process.exit(bad.length ? 1 : 0);
