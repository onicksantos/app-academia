// Copia só os arquivos do app para www/, que o Capacitor empacota no APK.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const ENTRIES = ['index.html', 'manifest.webmanifest', 'sw.js', 'update.txt', 'css', 'js', 'icons', 'videos'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const e of ENTRIES) cpSync(join(root, e), join(out, e), { recursive: true });
console.log(`www/ pronto: ${ENTRIES.join(', ')}`);
