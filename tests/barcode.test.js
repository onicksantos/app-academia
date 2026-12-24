import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDigitOk, cleanCode, decodeImage, isStoreCode } from '../js/barcode.js';

// Desenho das barras pela norma, separado do leitor: 1 = barra.
const LEFT = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const flip = (s) => [...s].map((c) => (c === '1' ? '0' : '1')).join('');
const back = (s) => [...s].reverse().join('');
const MIX = ['000000', '001011', '001101', '001110', '010011', '011001', '011100', '010101', '010110', '011010'];
function bars(code) {
  const n = code.length === 13 ? 6 : 4;
  const d = [...code].slice(-n * 2).map(Number);
  const mix = n === 6 ? MIX[code[0]] : '0000';
  const left = d.slice(0, n).map((x, i) => (mix[i] === '1' ? back(flip(LEFT[x])) : LEFT[x])).join('');
  return `101${left}01010${d.slice(n).map((x) => flip(LEFT[x])).join('')}101`;
}
// Foto simulada: fundo cinza, etiqueta branca, giro, desfoque, sombra de um lado e ruído.
function photo(code, { angle = 0, mod = 4, blur = 0, noise = 0, shade = 0, size = 640, ink = 0 } = {}) {
  const b = bars(code);
  const t = (angle * Math.PI) / 180;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const data = new Uint8ClampedArray(size * size * 4);
  const at = (x, y) => {
    const u = ((x - size / 2) * Math.cos(t) + (y - size / 2) * Math.sin(t)) / mod + b.length / 2;
    const v = (-(x - size / 2) * Math.sin(t) + (y - size / 2) * Math.cos(t)) / mod;
    if (Math.abs(v) > 38 || u < -9 || u > b.length + 9) return 130;
    if (Math.abs(v) > 30) return 235;
    const dark = [u - ink, u, u + ink].some((k) => b[Math.floor(k)] === '1');
    return dark ? 35 : 235;
  };
  const steps = blur ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [-0.3, 0.3];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const s of steps) v += at(x + s * (blur || 1) * Math.cos(t), y + s * (blur || 1) * Math.sin(t)) / steps.length;
      v = v * (1 - (shade * x) / size) + random() * noise;
      data.set([v, v, v, 255], (y * size + x) * 4);
    }
  }
  return { data, width: size, height: size };
}
const CODES = ['7894900011517', '7891000100103', '3017624010701', '0012345678905', '4006381333931', '9780201379624'];

test('código: dígito verificador, UPC-A e etiqueta de balança', () => {
  assert.ok(checkDigitOk('7894900011517'));
  assert.equal(cleanCode('7894900011518'), null);
  assert.equal(cleanCode(' 7894 9000 11517 '), '7894900011517');
  assert.equal(cleanCode('012345678905'), '0012345678905');
  assert.equal(cleanCode('96385074'), '96385074');
  for (const bad of ['', '123', 'abc', '0000000000000', '78949000115170']) assert.equal(cleanCode(bad), null);
  assert.ok(isStoreCode('2001234005006'));
  assert.ok(!isStoreCode('7894900011517'));
});

test('leitura: EAN-13, UPC-A e EAN-8, em pé, deitado e de cabeça para baixo', () => {
  for (const code of [...CODES, '96385074', '73513537']) {
    for (const angle of [0, 90, 180, 270]) assert.equal(decodeImage(photo(code, { angle })), code, `${code} a ${angle}°`);
  }
});

test('leitura: torta, desfocada, com sombra, ruído e barra engordada', () => {
  for (const code of CODES) {
    for (const angle of [-18, -7, 5, 15]) assert.equal(decodeImage(photo(code, { angle })), code, `${code} a ${angle}°`);
    assert.equal(decodeImage(photo(code, { angle: 40 }), [0, 45, 135]), code, `${code} a 40°`);
    // Com 3° cada linha corta as barras num ponto diferente, como na mão de alguém.
    assert.equal(decodeImage(photo(code, { blur: 2, angle: 3 })), code, `${code} desfocado`);
    assert.equal(decodeImage(photo(code, { shade: 0.7 })), code, `${code} com sombra`);
    assert.equal(decodeImage(photo(code, { noise: 25 })), code, `${code} com ruído`);
    assert.equal(decodeImage(photo(code, { ink: 0.15 })), code, `${code} com tinta espalhada`);
    assert.equal(decodeImage(photo(code, { mod: 2 })), code, `${code} pequeno`);
    assert.equal(decodeImage(photo(code, { angle: 6, blur: 2, noise: 12, shade: 0.4 })), code, `${code} com tudo junto`);
  }
});

test('leitura: imagem sem código não inventa número', () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const size = 480;
  for (let round = 0; round < 60; round++) {
    // Listras de larguras sorteadas, o pior caso para um leitor de barras.
    const row = [];
    while (row.length < size) row.push(...Array(1 + Math.floor(random() * 14)).fill(random() < 0.5 ? 30 : 230));
    const data = new Uint8ClampedArray(size * size * 4);
    for (let i = 0; i < size * size; i++) data.fill(row[i % size], i * 4, i * 4 + 3);
    assert.equal(decodeImage({ data, width: size, height: size }), null);
  }
});
