import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/progression.js';
import { CATALOG } from '../js/catalog.js';
import { exerciseById } from '../js/store.js';

const ex = (id) => {
  const found = CATALOG.find((e) => e.id === id);
  assert.ok(found, id);
  return found;
};
const supino = ex('supino-reto-barra'); // 6 a 8
const rosca = ex('rosca-direta-barra'); // 8 a 10
const set = (weight, reps, extra = {}) => ({ weight, reps, done: true, ...extra });
const fail = (weight, reps) => ({ weight, reps, done: false, failed: true });
const skip = (weight, reps) => ({ weight, reps, done: false, failed: false });
const three = (weight, reps) => [set(weight, reps), set(weight, reps), set(weight, reps)];
const pick = (t) => t && [t.weight, t.reps, t.kind];

test('faixa pelo tipo de exercício, e os contados por tempo ficam de fora', () => {
  assert.deepEqual(P.defaultRange(supino), [6, 8]);
  assert.deepEqual(P.defaultRange(ex('agachamento-livre')), [6, 8]);
  assert.deepEqual(P.defaultRange(rosca), [8, 10]);
  assert.deepEqual(P.defaultRange(ex('remada-corda-rosto')), [8, 10]);
  assert.deepEqual(P.defaultRange({ id: 'custom-1', custom: true, name: 'Remada do João', group: 'costas' }), [6, 8]);
  assert.equal(P.defaultRange(ex('esteira')), null);
  for (const id of ['prancha', 'prancha-lateral', 'hollow-hold', 'cadeirinha-parede', 'suspensao-barra', 'pinca-anilha', 'farmer-walk']) assert.equal(P.defaultRange(ex(id)), null);
});

test('fechou tudo: sobe 2 reps; no teto sobe a carga e volta ao começo da faixa', () => {
  let item = { weight: 40, reps: 6 };
  const path = [];
  for (let i = 0; i < 4; i++) {
    const t = P.nextTarget(three(item.weight, item.reps), supino, item);
    path.push(pick(t));
    item = { ...item, weight: t.weight, reps: t.reps };
  }
  assert.deepEqual(path, [[40, 8, 'reps'], [42, 6, 'weight'], [42, 8, 'reps'], [44, 6, 'weight']]);
  assert.deepEqual(pick(P.nextTarget(three(20, 8), rosca, { weight: 20, reps: 8 })), [20, 10, 'reps']);
  assert.deepEqual(pick(P.nextTarget(three(20, 10), rosca, { weight: 20, reps: 10 })), [22, 8, 'weight']);
});

test('falha ou série pulada segura a meta', () => {
  const item = { weight: 40, reps: 8 };
  assert.deepEqual(pick(P.nextTarget([set(40, 8), set(40, 8), fail(40, 6)], supino, item)), [40, 8, 'hold']);
  assert.deepEqual(pick(P.nextTarget([set(40, 8), set(40, 8), skip(40, 8)], supino, item)), [40, 8, 'hold']);
  assert.deepEqual(pick(P.nextTarget([fail(40, 5), fail(40, 4)], supino, item)), [40, 8, 'hold']);
  assert.equal(P.nextTarget([skip(40, 8)], supino, item), null);
  assert.equal(P.nextTarget([], supino, item), null);
});

test('usa a média do que foi feito e a carga realmente usada', () => {
  const item = { weight: 40, reps: 6 };
  assert.deepEqual(pick(P.nextTarget([set(40, 9), set(40, 8), set(40, 7)], supino, item)), [42, 6, 'weight']); // média 8
  assert.deepEqual(pick(P.nextTarget([set(40, 8), set(40, 8), set(40, 7)], supino, item)), [40, 8, 'reps']); // média 7
  assert.deepEqual(pick(P.nextTarget([set(40, 12), set(40, 9), set(40, 5)], supino, item)), [40, 8, 'reps']); // uma abaixo do mínimo
  assert.deepEqual(pick(P.nextTarget(three(50, 6), supino, item)), [50, 8, 'reps']);
  assert.deepEqual(pick(P.nextTarget(three(35, 6), supino, item)), [35, 8, 'reps']);
  assert.deepEqual(pick(P.nextTarget([set(40, 8), set(40, 8), set(30, 12)], supino, item)), [40, 6, 'hold']); // baixou o peso numa
  // fez menos que a meta sem marcar falha: não desce nem sobe
  assert.deepEqual(pick(P.nextTarget(three(40, 6), supino, { weight: 40, reps: 8 })), [40, 8, 'hold']);
});

test('aquecimento não entra na conta', () => {
  assert.deepEqual(pick(P.nextTarget([set(20, 15, { warmup: true }), skip(20, 5), ...three(40, 8)].filter((s) => s.done), supino, { weight: 40, reps: 8 })), [42, 6, 'weight']);
  assert.deepEqual(pick(P.nextTarget([{ ...skip(20, 5), warmup: true }, ...three(40, 8)], supino, { weight: 40, reps: 8 })), [42, 6, 'weight']);
});

test('sem carga só as repetições sobem; graviton tira ajuda', () => {
  const flexao = ex('flexao');
  assert.deepEqual(pick(P.nextTarget(three(0, 12), flexao, { weight: 0, reps: 12 })), [0, 14, 'reps']);
  assert.deepEqual(pick(P.nextTarget(three(0, 30), flexao, { weight: 0, reps: 30 })), [0, 30, 'hold']);
  assert.deepEqual(pick(P.nextTarget([set(0, 14), fail(0, 9)], flexao, { weight: 0, reps: 14 })), [0, 14, 'hold']);
  const grav = ex('barra-fixa-graviton');
  assert.deepEqual(pick(P.nextTarget(three(30, 8), grav, { weight: 30, reps: 8 })), [25, 6, 'weight']);
  assert.deepEqual(pick(P.nextTarget(three(2, 8), grav, { weight: 2, reps: 8 })), [0, 6, 'weight']);
});

test('faixa e aumento escolhidos valem; valor estranho cai no padrão', () => {
  assert.deepEqual(pick(P.nextTarget(three(40, 8), supino, { weight: 40, reps: 8, range: '8,12', loadStep: 5 })), [40, 10, 'reps']);
  assert.deepEqual(pick(P.nextTarget(three(40, 12), supino, { weight: 40, reps: 12, range: '8,12', loadStep: 5 })), [45, 8, 'weight']);
  assert.equal(P.nextTarget(three(40, 8), supino, { weight: 40, reps: 8, range: 'off' }), null);
  assert.deepEqual(P.rangeOf({ range: '9,1' }, supino), [6, 8]);
  assert.equal(P.loadStepOf({ loadStep: -3 }, supino, 40), 2);
  assert.equal(P.defaultLoadStep(ex('elevacao-lateral'), 6), 1);
  assert.equal(P.defaultLoadStep(ex('leg-press-45'), 100), 5);
});

test('todo o acervo progride sem número inválido', () => {
  for (const e of CATALOG) {
    const range = P.defaultRange(e);
    let item = { weight: 20, reps: 8 };
    for (let i = 0; i < 12 && range; i++) {
      const t = P.nextTarget(three(item.weight, item.reps), e, item);
      assert.ok(Number.isFinite(t.weight) && t.weight >= 0 && t.reps >= range[0] && t.reps <= 30, e.id);
      assert.notEqual(t.kind, 'hold', e.id);
      item = { weight: t.weight, reps: t.reps };
    }
  }
});

test('rotina antiga ganha a meta do último treino, menos a que foi mudada à mão', () => {
  const item = (id, exerciseId, weight, reps, extra = {}) => ({ id, exerciseId, sets: 3, weight, reps, ...extra });
  const routines = [{ id: 'r', items: [item('1', supino.id, 40, 8), item('2', rosca.id, 25, 8), item('3', 'flexao', 0, 10, { goal: null }), item('4', 'leg-press-45', 100, 8), item('5', 'mesa-flexora', 30, 8)] }];
  const workouts = [
    { finishedAt: '2026-12-20T10:00:00', routineId: 'r', entries: [{ exerciseId: supino.id, sets: three(38, 8) }] },
    { finishedAt: '2026-12-22T10:00:00', routineId: 'r', entries: [{ exerciseId: supino.id, sets: three(40, 8) }, { exerciseId: rosca.id, sets: three(20, 10) }, { exerciseId: 'flexao', sets: three(0, 10) }, { exerciseId: 'leg-press-45', sets: [set(100, 8), set(100, 8)] }] },
    { finishedAt: '2026-12-23T10:00:00', routineId: 'outra', entries: [{ exerciseId: supino.id, sets: three(90, 8) }] },
  ];
  assert.equal(P.seedGoals(routines, workouts, exerciseById), true);
  assert.deepEqual(routines[0].items.map((x) => [x.weight, x.reps, x.goal?.kind]), [[42, 6, 'weight'], [25, 8, undefined], [0, 10, undefined], [100, 8, 'hold'], [30, 8, undefined]]);
  assert.equal(P.seedGoals(routines, workouts, exerciseById), false);
});
