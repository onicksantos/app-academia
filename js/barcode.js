// Leitura de código de barras de produto (EAN-13, UPC-A e EAN-8) a partir dos pontos de uma imagem.
// Sem tela e sem câmera, para dar para testar. O BarcodeDetector do navegador não existe em todo aparelho.

// Larguras (em módulos) de cada dígito: espaço, barra, espaço, barra. O lado direito usa as mesmas, com as cores trocadas.
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((s) => [...s].map(Number));
const G = L.map((w) => [...w].reverse());
// O primeiro dígito do EAN-13 não tem barras: sai da mistura de L e G nos seis da esquerda.
const FIRST = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const KINDS = [
  { side: 6, runs: 59, modules: 95 },
  { side: 4, runs: 43, modules: 67 },
];

export function checkDigitOk(code) {
  const d = [...code].map(Number).reverse();
  return d.reduce((sum, n, i) => sum + n * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

// Aceita o que foi lido ou digitado e devolve o código limpo (UPC-A ganha o zero da frente), ou null.
export function cleanCode(text) {
  const s = String(text).replace(/[\s.-]/g, '');
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(s) || /^0+$/.test(s) || !checkDigitOk(s)) return null;
  return s.length === 12 ? `0${s}` : s;
}

// Etiqueta impressa na balança do mercado: o número traz peso ou preço e muda a cada compra.
export const isStoreCode = (code) => code.length === 13 && code[0] === '2';

// Larguras das faixas claras e escuras de uma linha, com a borda achada entre dois pontos. A primeira é sempre clara.
function runsOf(line) {
  const n = line.length;
  const half = Math.max(8, Math.round(n / 24));
  const sum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + line[i];
  // Limiar pela média em volta: aguenta sombra e reflexo de um lado só.
  const cut = (i) => {
    const a = Math.max(0, i - half);
    const b = Math.min(n, i + half + 1);
    return (sum[b] - sum[a]) / (b - a);
  };
  const runs = [];
  let dark = false;
  let start = 0;
  let before = line[0] - cut(0);
  for (let i = 1; i < n; i++) {
    const now = line[i] - cut(i);
    // Folga de 4 tons: sem ela o ruído de uma área lisa viraria barra.
    if (dark ? now > 4 : now < -4) {
      let k = i;
      let a = before;
      let b = now;
      // Volta até onde a linha cruzou o limiar de verdade.
      while (k > 1 && (dark ? a > 0 : a < 0)) {
        k--;
        b = a;
        a = line[k - 1] - cut(k - 1);
      }
      const edge = Math.max(start, k - 1 + (a === b ? 0 : a / (a - b)));
      runs.push(edge - start);
      start = edge;
      dark = !dark;
    }
    before = now;
  }
  runs.push(n - start);
  return runs;
}

function matchDigit(w, tables) {
  const total = w[0] + w[1] + w[2] + w[3];
  let best = null;
  let second = Infinity;
  for (const [name, table] of tables) {
    for (let d = 0; d < 10; d++) {
      let err = 0;
      for (let i = 0; i < 4; i++) err += ((w[i] * 7) / total - table[d][i]) ** 2;
      if (!best || err < best.err) {
        second = best ? best.err : Infinity;
        best = { d, name, err };
      } else if (err < second) second = err;
    }
  }
  return best.err < 0.9 && second - best.err > 0.12 ? best : null;
}

function decodeAt(runs, at, { side, runs: count, modules }) {
  if (at + count > runs.length) return null;
  let total = 0;
  for (let i = 0; i < count; i++) total += runs[at + i];
  const mod = total / modules;
  if (mod < 0.9) return null;
  // Margem clara em volta, que todo código tem.
  if (runs[at - 1] < mod * 3 || (at + count < runs.length && runs[at + count] < mod * 3)) return null;
  const mid = 3 + side * 4;
  const guards = [0, 1, 2, mid, mid + 1, mid + 2, mid + 3, mid + 4, count - 3, count - 2, count - 1];
  let dark = 0;
  let light = 0;
  for (const g of guards) {
    const w = runs[at + g];
    if (w < mod * 0.3 || w > mod * 2) return null;
    if (g % 2) light += w / 5;
    else dark += w / 6;
  }
  // Tinta espalhada ou desfoque engordam todas as barras por igual; as guardas dizem quanto.
  const spread = (dark - light) / 2;
  let digits = '';
  let parity = '';
  for (let k = 0; k < side * 2; k++) {
    const right = k >= side;
    const from = at + 3 + k * 4 + (right ? 5 : 0);
    const w = [0, 1, 2, 3].map((i) => Math.max(0, runs[from + i] + ((from + i - at) % 2 ? spread : -spread)));
    const hit = matchDigit(w, right || side === 4 ? [['L', L]] : [['L', L], ['G', G]]);
    if (!hit) return null;
    digits += hit.d;
    if (!right) parity += hit.name;
  }
  if (side === 6) {
    const first = FIRST.indexOf(parity);
    if (first < 0) return null;
    digits = first + digits;
  }
  return cleanCode(digits);
}

// Realça as bordas de uma linha desfocada, em que as barras finas quase somem.
const sharpen = (line, reach) => line.map((v, i) => v * 4 - 1.5 * ((line[i - reach] ?? v) + (line[i + reach] ?? v)));

// line = tons de cinza (0 a 255) ao longo de um risco que atravessa o código, em qualquer sentido.
export function decodeLine(line) {
  for (const reach of [0, 1, 2, 3, 5]) {
    const runs = runsOf(reach ? sharpen(line, reach) : line);
    for (const list of [runs, (runs.length % 2 ? [...runs] : [...runs, 0]).reverse()]) {
      for (let at = 1; at < list.length; at += 2) {
        for (const kind of KINDS) {
          const code = decodeAt(list, at, kind);
          if (code) return code;
        }
      }
    }
  }
  return null;
}

// image = { data (RGBA), width, height }. Risca a imagem em vários ângulos e só aceita um código visto em duas linhas:
// o dígito verificador sozinho deixaria passar uma leitura errada em cada dez.
export function decodeImage({ data, width, height }, angles = [0, 90], lines = 24) {
  const seen = new Map();
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  for (const angle of angles) {
    const dx = Math.cos((angle * Math.PI) / 180);
    const dy = Math.sin((angle * Math.PI) / 180);
    const length = Math.floor(Math.abs(dx) * width + Math.abs(dy) * height);
    const across = Math.abs(dy) * width + Math.abs(dx) * height;
    for (let k = 0; k < lines; k++) {
      // Do meio para fora, onde a pessoa costuma mirar.
      const off = ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * across * 0.9) / lines;
      const line = [];
      for (let i = 0; i < length; i++) {
        let sum = 0;
        let count = 0;
        // Média de 3 linhas vizinhas para baixar o ruído.
        for (let r = -1; r <= 1; r++) {
          const x = Math.round(cx + dx * (i - length / 2) - dy * (off + r));
          const y = Math.round(cy + dy * (i - length / 2) + dx * (off + r));
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          const p = (y * width + x) * 4;
          sum += data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
          count++;
        }
        if (count) line.push(sum / count);
      }
      const code = line.length > 60 ? decodeLine(line) : null;
      if (!code) continue;
      seen.set(code, (seen.get(code) || 0) + 1);
      if (seen.get(code) === 2) return code;
    }
  }
  return null;
}
