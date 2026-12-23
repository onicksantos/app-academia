// Prepara a versão descrita em tools/version.json: js/version.js, cache do sw.js e o manifesto update.txt.
// version   = o que aparece para o usuário
// build     = sobe a cada publicação, com ou sem APK (é também o versionCode do APK)
// minNative = menor APK que consegue rodar esta versão; só sobe quando a parte Android muda
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version, build, minNative } = JSON.parse(readFileSync(join(root, 'tools/version.json'), 'utf8'));

writeFileSync(join(root, 'js/version.js'), `// Gerado por tools/make-update.mjs.\nexport const APP_VERSION = '${version}';\n`);
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
writeFileSync(join(root, 'sw.js'), sw.replace(/const VERSION = '.*';/, `const VERSION = 'academia-b${build}';`));

const list = (p) => (statSync(join(root, p)).isDirectory() ? readdirSync(join(root, p)).sort().flatMap((f) => list(`${p}/${f}`)) : [p]);
const lines = ['index.html', 'css', 'js', 'icons', 'videos'].flatMap(list).map((path) => {
  if (!/^[A-Za-z0-9_\-./]+$/.test(path)) throw new Error(`Nome de arquivo não aceito pelo atualizador: ${path}`);
  const data = readFileSync(join(root, path));
  if (/\.(html|css|js)$/.test(path) && data.includes('\r')) throw new Error(`${path} está com CRLF; o site entrega LF e o hash não bateria`);
  return `file ${createHash('sha256').update(data).digest('hex')} ${data.length} ${path}`;
});
writeFileSync(join(root, 'update.txt'), `version ${version}\nbuild ${build}\nminNative ${minNative}\n${lines.join('\n')}\n`);
console.log(`update.txt: ${version} (build ${build}), ${lines.length} arquivos`);
