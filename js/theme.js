// Cores do app: a partir da cor de destaque e da cor de fundo, calcula todas as outras.
// Lógica pura; quem aplica na tela é o applyTheme do app.js.

export const DEFAULT_ACCENT = '#ff7a1a';
export const DEFAULT_BG = '#0f1115';

export const ACCENTS = [
  [DEFAULT_ACCENT, 'Laranja'],
  ['#ff4d4d', 'Vermelho'],
  ['#ff5fa2', 'Rosa'],
  ['#a970ff', 'Roxo'],
  ['#3d8bff', 'Azul'],
  ['#22c7e6', 'Ciano'],
  ['#2fd07f', 'Verde'],
  ['#b6e62e', 'Limão'],
  ['#ffc51a', 'Amarelo'],
  ['#e9ecef', 'Branco'],
];

export const BACKGROUNDS = [
  [DEFAULT_BG, 'Grafite'],
  ['#000000', 'Preto'],
  ['#0a1528', 'Azul-marinho'],
  ['#160f26', 'Roxo escuro'],
  ['#0b1a13', 'Verde escuro'],
  ['#200d13', 'Vinho'],
  ['#1e1712', 'Café'],
  ['#f2f4f7', 'Claro'],
];

export const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('')}`;

// t = 0 devolve `a`, t = 1 devolve `b`.
export function mix(a, b, t) {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((c, i) => c + (y[i] - c) * t));
}

function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Clareia ou escurece a cor só o necessário para ela ser legível sobre todos os fundos dados.
export function ensureContrast(color, backgrounds, min) {
  const worst = (c) => Math.min(...backgrounds.map((b) => contrast(c, b)));
  const target = worst('#ffffff') >= worst('#000000') ? '#ffffff' : '#000000';
  for (let t = 0; t < 1; t += 0.05) {
    const c = mix(color, target, t);
    if (worst(c) >= min) return c;
  }
  return target;
}

const LIGHT_TEXT = '#f1f3f5';
const DARK_TEXT = '#14171c';

export function buildTheme(accentIn, bgIn) {
  const bg = isHex(bgIn) ? bgIn.toLowerCase() : DEFAULT_BG;
  const light = contrast(DARK_TEXT, bg) > contrast(LIGHT_TEXT, bg);
  const text = light ? DARK_TEXT : LIGHT_TEXT;
  const base =
    bg === DEFAULT_BG
      ? { surface: '#181b22', 'surface-2': '#222631', line: '#2c313d', 'line-2': '#566076', muted: '#8b93a3' }
      : {
          surface: mix(bg, '#ffffff', light ? 0.65 : 0.055),
          'surface-2': mix(bg, text, light ? 0.06 : 0.105),
          line: mix(bg, text, light ? 0.18 : 0.16),
          'line-2': mix(bg, text, 0.38),
          muted: mix(bg, text, 0.55),
        };
  const panels = [bg, base.surface, base['surface-2']];
  const ink = (c) => ensureContrast(c, panels, 4.5);

  // A cor escolhida só muda se fosse sumir no fundo (preto no preto, por exemplo).
  const accent = ensureContrast(isHex(accentIn) ? accentIn.toLowerCase() : DEFAULT_ACCENT, panels, 1.5);
  const darkOn = '#1a0d00';
  const onAccent = contrast(darkOn, accent) >= contrast('#ffffff', accent) ? darkOn : '#ffffff';

  return {
    light,
    vars: {
      bg,
      'bg-rgb': toRgb(bg).join(', '),
      ...base,
      muted: ink(base.muted),
      text,
      accent,
      'accent-rgb': toRgb(accent).join(', '),
      'accent-2': onAccent === darkOn ? mix(accent, '#ffffff', 0.22) : mix(accent, '#000000', 0.18),
      'on-accent': onAccent,
      // versões para texto e borda fina: sempre legíveis no fundo escolhido
      'accent-ink': ink(accent),
      'gold-ink': ink('#ffd43b'),
      'green-ink': ink('#38d9a9'),
      'red-ink': ink('#ff6b6b'),
      'blue-ink': ink('#4dabf7'),
      'muscle-1-ink': ink('#ff8a70'),
      'muscle-2-ink': ink('#ffc3b2'),
      scheme: light ? 'light' : 'dark',
    },
  };
}

export function hexToHsl(hex) {
  const [r, g, b] = toRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round(h * 60) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToHex({ h, s, l }) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return toHex([f(0), f(8), f(4)]);
}
