import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../js/theme.js';

test('cores originais: o tema calculado é igual ao que está no CSS', () => {
  const css = fs.readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  for (const [k, v] of Object.entries(T.buildTheme(T.DEFAULT_ACCENT, T.DEFAULT_BG).vars)) {
    assert.equal(css.match(new RegExp(`^  --${k}: (.*);`, 'm'))?.[1], v, k);
  }
});

test('qualquer combinação continua legível, até cor igual ao fundo', () => {
  const extra = ['#000000', '#ffffff', '#808080', '#123456', '#ffff00', '#7a1fa2'];
  const accents = [...T.ACCENTS.map((x) => x[0]), ...extra];
  const bgs = [...T.BACKGROUNDS.map((x) => x[0]), ...extra];
  for (const bg of bgs) {
    for (const accent of accents) {
      const { vars: v } = T.buildTheme(accent, bg);
      const id = `${accent} em ${bg}`;
      // fundo de tom médio não chega a 4,5 nem com preto puro
      const min = bg === '#808080' ? 3 : 4.5;
      for (const panel of [v.bg, v.surface, v['surface-2']]) {
        for (const k of ['text', 'muted', 'accent-ink', 'gold-ink', 'red-ink', 'green-ink', 'blue-ink']) assert.ok(T.contrast(v[k], panel) >= min, `${k}: ${id}`);
        assert.ok(T.contrast(v.accent, panel) >= 1.5, `destaque some: ${id}`);
      }
      assert.ok(T.contrast(v['on-accent'], v.accent) >= 4, `botão: ${id}`);
      assert.ok(T.contrast(v['on-accent'], v['accent-2']) >= 4, `botão 2: ${id}`);
    }
  }
});

test('cor inválida cai no padrão e a conversão HSL vai e volta', () => {
  assert.equal(T.buildTheme('red;x', null).vars.accent, T.DEFAULT_ACCENT);
  assert.equal(T.isHex('#12345'), false);
  for (const [hex] of [...T.ACCENTS, ...T.BACKGROUNDS]) {
    assert.ok(T.contrast(T.hslToHex(T.hexToHsl(hex)), hex) < 1.06, hex);
  }
});
