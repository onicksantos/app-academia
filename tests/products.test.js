import test from 'node:test';
import assert from 'node:assert/strict';
import { readProduct } from '../js/products.js';
import { foodFromLabel, normalizeDiet } from '../js/diet.js';

const full = { 'energy-kcal_100g': 325, proteins_100g: 7, carbohydrates_100g: 55, fat_100g: 8 };

test('produto: nome com marca, valores por 100 g e porção do rótulo', () => {
  const r = readProduct({ product_name: 'Leite  condensado', brands: 'Moça, Nestlé', serving_size: '20 g (1 colher de sopa)', serving_quantity: '20', nutriments: full });
  assert.equal(r.name, 'Leite condensado (Moça)');
  assert.deepEqual(r.food, { kcal: 325, p: 7, c: 55, f: 8, measures: [{ label: 'colher de sopa', g: 20 }] });
  assert.equal(readProduct({ product_name: 'Nutella Ferrero', brands: 'Ferrero' }).name, 'Nutella Ferrero');
  assert.equal(readProduct({ product_name: 'Milk', product_name_pt: 'Leite' }).name, 'Leite');
  const label = (serving_size, serving_quantity = 30) => readProduct({ serving_size, serving_quantity, nutriments: full }).food.measures[0];
  assert.deepEqual(label('30 g (4 biscoitos)'), { label: '4 biscoitos', g: 30 });
  assert.deepEqual(label('30g'), { label: 'porção', g: 30 });
  assert.deepEqual(label('1 bar (30 g)'), { label: 'porção', g: 30 });
  assert.deepEqual(label('1 (algo)', undefined), { label: 'algo', g: 30 });
  assert.deepEqual(label('x (2 fatias)', 0), { label: 'porção', g: 100 });
});

test('produto: sem tabela, com número impossível ou só em kJ', () => {
  assert.equal(readProduct({ product_name: 'X', nutriments: {} }).food, null);
  assert.equal(readProduct({ product_name: 'X', nutriments: { ...full, fat_100g: '' } }).food, null);
  assert.equal(readProduct({ product_name: 'X', nutriments: { ...full, 'energy-kcal_100g': 1365 } }).food, null);
  assert.equal(readProduct({ product_name: 'X', nutriments: { ...full, carbohydrates_100g: 95 } }).food, null);
  const { 'energy-kcal_100g': _, ...kj } = full;
  assert.equal(Math.round(readProduct({ nutriments: { ...kj, 'energy-kj_100g': 1360 } }).food.kcal), 325);
  assert.deepEqual(readProduct(undefined), { name: '', food: null });
});

test('alimento lido guarda o código e ele volta do backup', () => {
  const label = { id: 'm-1', name: 'Leite', portion: 200, label: '', kcal: 120, p: 6, c: 10, f: 6 };
  const { food } = foodFromLabel({ ...label, code: '7891025101604' });
  assert.equal(food.code, '7891025101604');
  assert.equal(normalizeDiet({ foods: [food] }).foods[0].code, '7891025101604');
  assert.ok(!('code' in foodFromLabel({ ...label, code: '' }).food));
});
