import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/diet.js';
import { BASE_COUNT, baseFood, searchFoods } from '../js/foods.js';

const man = { sex: 'm', born: 1996, height: 180, activity: 'medio', goal: 'manter' };
const top = (q, n = 1) => searchFoods(q).slice(0, n).map((f) => f.name);

test('meta: Mifflin-St Jeor com fator de atividade', () => {
  const t = D.suggestTargets(man, 80, 2026);
  assert.equal(t.basal, 1780); // 800 + 1125 - 150 + 5
  assert.equal(t.spend, 2759);
  assert.equal(t.kcal, 2760);
  assert.equal(t.p, 144);
  assert.ok(Math.abs(t.p * 4 + t.c * 4 + t.f * 9 - t.kcal) <= 5);
  assert.equal(D.suggestTargets({ ...man, sex: 'f' }, 80, 2026).basal, 1614);
  assert.equal(D.suggestTargets({ ...man, goal: 'perder' }, 80, 2026).kcal, 2210);
  assert.equal(D.suggestTargets({ ...man, goal: 'ganhar' }, 80, 2026).kcal, 3030);
});

test('meta nunca abaixo do basal, sem carboidrato negativo e sem perda para menor de idade', () => {
  const low = D.suggestTargets({ sex: 'f', born: 1966, height: 155, activity: 'leve', goal: 'perder' }, 150, 2026);
  assert.ok(low.kcal >= low.basal - 5);
  assert.ok(low.c > 0);
  assert.equal(D.suggestTargets({ ...man, born: 2010, goal: 'perder' }, 70, 2026).kcal, D.suggestTargets({ ...man, born: 2010 }, 70, 2026).kcal);
  assert.equal(D.suggestTargets(man, 0, 2026), null);
  assert.equal(D.suggestTargets(null, 80, 2026), null);
});

test('meta digitada à mão vale no lugar da estimativa', () => {
  const manual = { kcal: 2000, p: 150, c: 200, f: 60 };
  assert.deepEqual(D.targetsOf({ profile: man, manual }, 80, 2026), manual);
  assert.equal(D.targetsOf({ profile: man, manual: null }, 80, 2026).kcal, 2760);
});

test('registro usa a medida caseira e guarda os valores do momento', () => {
  const rice = baseFood('t3');
  const it = D.makeItem(rice, 'almoco', 4, rice.measures[0]);
  assert.equal(it.g, 120);
  assert.equal(it.kcal, 154);
  assert.equal(it.measure, 'colher de sopa');
  const again = D.makeItem(D.foodFromItem(it), 'almoco', 4, D.foodFromItem(it).measures[0]);
  assert.deepEqual([again.g, again.kcal, again.c], [it.g, it.kcal, it.c]);
  assert.equal(D.makeItem(rice, 'almoco', 50, null).g, 50);
});

test('busca acha pelo nome do dia a dia e põe o comum na frente', () => {
  assert.equal(BASE_COUNT, 761);
  assert.deepEqual(top('arroz branco'), ['Arroz, tipo 1, cozido']);
  assert.deepEqual(top('ovos cozidos'), ['Ovo, de galinha, inteiro, cozido']);
  assert.deepEqual(top('peito de frango grelhado'), ['Frango, peito, sem pele, grelhado']);
  assert.deepEqual(top('feijões', 1), ['Feijão, carioca, cozido']);
  assert.deepEqual(top('MUSSARELA'), ['Queijo, mozarela']);
  assert.match(top('macarrao')[0], /^Macarrão/);
  assert.match(top('banana')[0], /^Banana, (nanica|prata|maçã|ouro)/);
  assert.match(top('leite')[0], /^Leite, (integral|semi|desn)/);
  assert.match(top('pão francês')[0], /^Pão, trigo, francês/);
  for (const q of ['whey', 'miojo', 'aipim', 'pasta de amendoim', 'coca', 'requeijão', 'carne moída', 'batata doce', 'café', 'azeite', 'tapioca', 'maçã']) assert.ok(top(q).length, q);
  assert.deepEqual(searchFoods('  '), []);
  assert.deepEqual(searchFoods('xyzabc'), []);
  assert.equal(searchFoods('arroz', [{ id: 'm1', name: 'Arroz da mãe', custom: true, measures: [] }])[0].id, 'm1');
});

test('busca acha os alimentos do dia a dia que faltavam na tabela', () => {
  for (const q of ['coxinha da asa', 'asa de frango', 'drumet', 'tulipa', 'meio da asa']) assert.match(top(q)[0], /^Frango, asa ou coxinha da asa/, q);
  const expected = {
    coxinha: /^Coxinha de frango/, 'frango à passarinho': /^Frango, frito/, moela: /moela/, nuggets: /^Nuggets/, bacon: /^Bacon/, salsicha: /^Salsicha/,
    calabresa: /^Linguiça, calabresa/, pernil: /^Porco, pernil/, salmão: /^Salmão, sem pele, fresco, grelhado/, crepioca: /^Crepioca/, 'uva passa': /^Uva passa/,
    'hot dog': /^Cachorro-quente/, 'coca zero': /zero$/, 'leite sem lactose': /^Leite, integral/, 'pães': /^Pão/, kibe: /^Quibe/, strogonoff: /^Estrogonofe/,
  };
  for (const [q, name] of Object.entries(expected)) assert.match(top(q)[0], name, q);
});

test('busca prefere a palavra inteira à palavra que só começa igual', () => {
  const expected = { maçã: /^Maçã/, pera: /^Pêra/, limão: /^Limão/, laranja: /^Laranja, pêra, crua/, mostarda: /^Mostarda, molho/, quibe: /^Quibe,/, coca: /^Refrigerante, tipo cola/ };
  for (const [q, name] of Object.entries(expected)) assert.match(top(q)[0], name, q);
  assert.ok(top('maç').length);
});

test('prato calculado pelos ingredientes vem marcado como estimativa', () => {
  assert.match(baseFood('rcrepioca').name, /\(estimativa\)$/);
  assert.equal(D.makeItem(baseFood('rcrepioca'), 'cafe', 1, baseFood('rcrepioca').measures[0]).kcal, 143); // 1 ovo (71,5) + 21,6 g de fécula (71,5)
});

test('base inteira tem valores plausíveis', () => {
  for (const f of searchFoods('a').concat(searchFoods('c'))) {
    assert.ok(f.kcal >= 0 && f.kcal <= 900 && f.p + f.c + f.f <= 101, f.name);
    assert.ok(f.measures.every((m) => m.g > 0 && m.g <= 600), f.name);
  }
});

test('plano: marcado some da lista e item novo não vale para dias antigos', () => {
  const item = { ...D.makeItem(baseFood('t3'), 'almoco', 100, null), id: 'p1', since: '2026-12-20' };
  const diet = { ...D.emptyDiet(), plan: [item], log: { '2026-12-21': [{ ...item, id: 'e1', plan: 'p1' }] } };
  assert.equal(D.pendingPlan(diet, '2026-12-22').length, 1);
  assert.equal(D.pendingPlan(diet, '2026-12-21').length, 0);
  assert.equal(D.pendingPlan(diet, '2026-12-19').length, 0);
});

test('recentes sem repetir, do mais novo para o mais antigo', () => {
  const e = (food, qty) => ({ food, qty });
  const r = D.recentItems({ '2026-12-20': [e('a', 1), e('b', 1)], '2026-12-21': [e('a', 2), e('c', 1)] });
  assert.deepEqual(r.map((x) => [x.food, x.qty]), [['c', 1], ['a', 2], ['b', 1]]);
});

test('evolução ignora hoje, dias vazios e fora do período', () => {
  const e = (kcal) => ({ kcal, p: 10, c: 0, f: 0 });
  const log = { '2026-12-01': [e(9000)], '2026-12-20': [e(2000), e(100)], '2026-12-21': [], '2026-12-22': [e(1900)], '2026-12-23': [e(300)] };
  const s = D.dailySeries({ ...D.emptyDiet(), log }, '2026-12-23', 7);
  assert.deepEqual(s.map((x) => [x.day, x.kcal]), [['2026-12-20', 2100], ['2026-12-22', 1900]]);
  assert.deepEqual(D.averages(s), { kcal: 2000, p: 15, c: 0, f: 0 });
  assert.equal(D.averages([]), null);
  assert.equal(D.shiftDay('2026-03-01', -1), '2026-02-28');
});

test('rótulo: converte a porção e barra número impossível', () => {
  const label = { id: 'x', name: 'Whey', portion: 30, label: 'dosador', kcal: 120, p: 24, c: 3, f: 1.5 };
  const { food } = D.foodFromLabel(label);
  assert.equal(food.kcal, 400);
  assert.equal(D.makeItem(food, 'lanche', 1, food.measures[0]).kcal, 120);
  assert.equal(D.makeItem(food, 'lanche', 1, food.measures[0]).p, 24);
  assert.ok(D.foodFromLabel({ ...label, name: '' }).error);
  assert.ok(D.foodFromLabel({ ...label, portion: 0 }).error);
  assert.ok(D.foodFromLabel({ ...label, p: 80 }).error);
  assert.ok(D.foodFromLabel({ ...label, kcal: 1200 }).error);
  assert.equal(D.labelLooksOff(label), false);
  assert.equal(D.labelLooksOff({ ...label, kcal: 20 }), true);
  assert.equal(D.labelLooksOff({ kcal: 85, p: 0, c: 0, f: 0 }), false);
});

test('dados salvos: antigo ou estragado não derruba o app', () => {
  assert.deepEqual(D.normalizeDiet(undefined), D.emptyDiet());
  const good = { ...D.makeItem(baseFood('t3'), 'almoco', 100, null), id: 'e1' };
  const d = D.normalizeDiet({ log: { '2026-12-20': [good, { name: 'x' }, null], lixo: [good], '2026-12-21': 'x' }, plan: [good, { ...good, since: '2026-12-20' }], foods: [{ id: 1 }], manual: { kcal: 'a' }, profile: { sex: 'z' }, meals: [{ name: 'a', items: [] }] });
  assert.deepEqual(Object.keys(d.log), ['2026-12-20']);
  assert.equal(d.log['2026-12-20'].length, 1);
  assert.equal(d.plan.length, 1);
  assert.deepEqual([d.foods, d.meals, d.manual, d.profile], [[], [], null, null]);
  assert.deepEqual(D.normalizeDiet(JSON.parse(JSON.stringify(d))), d);
});

test('água: meta pelo peso, meta à mão e soma do dia', () => {
  assert.equal(D.suggestWater(80), 2800);
  assert.equal(D.suggestWater(0), 2000);
  const diet = { ...D.emptyDiet(), water: { '2026-12-23': [200, 500, 300] } };
  assert.equal(D.waterOf(diet, '2026-12-23'), 1000);
  assert.equal(D.waterOf(diet, '2026-12-22'), 0);
  assert.equal(D.waterGoalOf(diet, 80), 2800);
  assert.equal(D.waterGoalOf({ ...diet, waterGoal: 3500 }, 80), 3500);
});

test('água salva: dado da versão anterior ou estragado não derruba o app', () => {
  const { water, waterGoal, ...old } = D.emptyDiet();
  assert.deepEqual(D.normalizeDiet(old), D.emptyDiet());
  const d = D.normalizeDiet({ water: { '2026-12-23': [200, 'x', -5, 99999], '2026-12-22': [], lixo: [200] }, waterGoal: 'a' });
  assert.deepEqual([d.water, d.waterGoal], [{ '2026-12-23': [200] }, null]);
  assert.equal(D.normalizeDiet({ waterGoal: 3000 }).waterGoal, 3000);
});

test('recompor: 10% abaixo do gasto, com mais proteína que os outros objetivos', () => {
  const t = D.suggestTargets({ ...man, goal: 'recompor' }, 80, 2026);
  assert.equal(t.kcal, 2480); // 2759 x 0,9
  assert.equal(t.p, 176); // 2,2 g por kg
  assert.ok(Math.abs(t.p * 4 + t.c * 4 + t.f * 9 - t.kcal) <= 5);
  assert.ok(t.kcal > D.suggestTargets({ ...man, goal: 'perder' }, 80, 2026).kcal);
  const teen = { ...man, born: 2010 };
  assert.equal(D.suggestTargets({ ...teen, goal: 'recompor' }, 70, 2026).kcal, D.suggestTargets(teen, 70, 2026).kcal);
  assert.equal(D.normalizeDiet({ profile: { ...man, goal: 'recompor' } }).profile.goal, 'recompor');
});

test('dia atípico: sai das médias e não cobra o plano, mas o diário continua', () => {
  const item = { ...D.makeItem(baseFood(searchFoods('arroz branco')[0].id), 'almoco', 100, null), id: 'p1', since: '2026-12-01' };
  const log = { '2026-12-20': [item], '2026-12-21': [item, item, item], '2026-12-22': [item] };
  const diet = { ...D.emptyDiet(), plan: [item], log, free: ['2026-12-21'] };
  assert.deepEqual(D.dailySeries(diet, '2026-12-23', 7).map((x) => x.day), ['2026-12-20', '2026-12-22']);
  assert.equal(D.averages(D.dailySeries(diet, '2026-12-23', 7)).kcal, item.kcal);
  assert.equal(D.pendingPlan(diet, '2026-12-21').length, 0);
  assert.equal(D.pendingPlan(diet, '2026-12-22').length, 1);
  const back = D.normalizeDiet(JSON.parse(JSON.stringify(diet)));
  assert.equal(back.log['2026-12-21'].length, 3);
  assert.deepEqual(back.free, ['2026-12-21']);
  assert.deepEqual(D.normalizeDiet({ free: ['2026-12-21', '2026-12-21', 'x', 3, null] }).free, ['2026-12-21']);
  const { free, ...old } = D.emptyDiet();
  assert.deepEqual(D.normalizeDiet(old), D.emptyDiet());
});
