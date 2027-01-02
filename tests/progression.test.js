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
  assert.deepEqual(pick(P.nextTarget([set(40, 8), set(40, 8), set(30, 12)], supino, item)), [42, 6, 'weight']); // baixou o peso numa, mas não falhou em nenhuma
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

// ---------- a meta nunca fica abaixo do PR ----------
const press = ex('desenvolvimento-halter'); // 6 a 8, de 2 em 2 kg
const day = (n) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`;
const wk = (n, exercise, sets, extra = {}) => ({ finishedAt: day(n), routineId: extra.routineId || 'r', entries: [{ exerciseId: exercise.id, sets: sets.filter((s) => s.done || s.failed), skipped: sets.filter((s) => !s.done && !s.failed).length, ...extra.entry }] });
const item = (exercise, weight, reps, extra = {}) => ({ id: exercise.id, exerciseId: exercise.id, sets: 3, weight, reps, ...extra });
// Finaliza um treino como o app faz: o histórico já inclui o treino de hoje.
const finish = (sets, exercise, it, before = []) => pick(P.nextTarget(sets, exercise, it, P.bestRecord([...before, wk(20, exercise, sets)], exercise, it, 'r')));
const raised = (it, workouts, id = 'r') => {
  const routines = [{ id, items: [it] }];
  const changed = P.raiseToRecords(routines, workouts, exerciseById);
  return [it.weight, it.reps, changed];
};

test('PR de 10 kg x 8 pede 12 kg x 6, venha de onde vier', () => {
  assert.deepEqual(finish(three(10, 8), press, item(press, 10, 6)), [12, 6, 'weight']);
  // o caso da tela: 10x6 parado na rotina com PR de 10x8
  assert.deepEqual(raised(item(press, 10, 6, { goal: null }), [wk(10, press, three(10, 8)), wk(12, press, three(10, 6))]), [12, 6, true]);
  // falhou nos 12 e terminou com 10: a meta de 12 continua, e a que já tinha caído volta
  const dropped = [fail(12, 4), set(10, 8), set(10, 8)];
  assert.deepEqual(finish(dropped, press, item(press, 12, 6)), [12, 6, 'hold']);
  assert.deepEqual(raised(item(press, 10, 6), [wk(10, press, dropped)]), [12, 6, true]);
  // PR feito em outra rotina
  assert.deepEqual(raised(item(press, 8, 8), [wk(10, press, three(10, 8), { routineId: 'outra' })]), [12, 6, true]);
  // uma série em cada peso, sem falhar
  assert.deepEqual(finish([set(8, 8), set(8, 8), set(10, 8)], press, item(press, 8, 8)), [12, 6, 'weight']);
});

test('falhou na carga do PR: repete o PR, sem subir nem descer', () => {
  const sets = [set(10, 8), set(10, 8), fail(10, 5)];
  assert.deepEqual(finish(sets, press, item(press, 10, 6)), [10, 8, 'hold']);
  assert.deepEqual(finish([set(10, 8), set(10, 8), skip(10, 8)], press, item(press, 10, 6)), [10, 8, 'hold']);
  assert.deepEqual(raised(item(press, 10, 6), [wk(10, press, sets)]), [10, 8, true]);
  assert.deepEqual(raised(item(press, 10, 8), [wk(10, press, sets)]), [10, 8, false]);
  // treino antigo, sem o número de séries puladas: vale a quantidade da rotina
  const old = wk(10, press, [set(10, 8), set(10, 8)], { entry: { skipped: undefined } });
  assert.deepEqual(raised(item(press, 10, 6), [old]), [10, 8, true]);
});

test('dia mais leve não derruba a meta', () => {
  const before = [wk(10, press, three(10, 8))];
  assert.deepEqual(finish(three(8, 8), press, item(press, 12, 6), before), [12, 6, 'hold']);
  assert.deepEqual(finish(three(10, 6), press, item(press, 12, 6), before), [12, 6, 'hold']);
  assert.deepEqual(finish(three(12, 6), press, item(press, 12, 6), before), [12, 8, 'reps']);
});

test('teste de força, com menos de 4 repetições, não vira meta', () => {
  assert.deepEqual(raised(item(press, 10, 8), [wk(10, press, [set(20, 1)])]), [10, 8, false]);
});

test('14 kg x 6 pede 14 kg x 8, mesmo com a faixa começando em 8 ou mais', () => {
  const inclinado = ex('supino-inclinado-halter');
  for (const range of [undefined, '6,10', '8,10', '8,12', '10,12', '12,15']) {
    for (const [weight, reps] of [[12, 8], [12, 10], [14, 6]]) {
      const it = item(inclinado, weight, reps, { range });
      for (const sets of [three(14, 6), [set(14, 6), set(12, 8), set(12, 8)], [set(12, 10), set(12, 10), set(14, 6)]]) {
        assert.deepEqual(finish(sets, inclinado, it).slice(0, 2), [14, 8], `${range} ${weight}x${reps}`);
        // quem já está com a meta errada na rotina é corrigido ao abrir o app
        assert.deepEqual(raised({ ...it }, [wk(10, inclinado, sets)]), [14, 8, true]);
      }
      // falhou numa das séries: repete os 14 kg, sem subir
      assert.deepEqual(finish([set(14, 6), set(14, 6), fail(14, 4)], inclinado, it), [14, 6, 'hold']);
    }
  }
  // um dia mais leve depois não traz os 12 kg de volta
  assert.deepEqual(finish(three(12, 8), inclinado, item(inclinado, 14, 8, { range: '8,10' }), [wk(10, inclinado, three(14, 6))]), [14, 8, 'hold']);
});

test('meta mudada à mão vale mais que o histórico de antes', () => {
  const it = item(press, 6, 8, { since: day(15) });
  const before = [wk(10, press, three(10, 8))];
  assert.deepEqual(raised({ ...it }, before), [6, 8, false]);
  assert.deepEqual(finish(three(6, 8), press, it, before), [7, 6, 'weight']);
});

test('peso corporal, graviton e desligado', () => {
  const flexao = ex('flexao');
  assert.deepEqual(raised(item(flexao, 0, 10), [wk(10, flexao, [set(0, 20), set(0, 14), set(0, 12)])]), [0, 20, true]);
  const grav = ex('barra-fixa-graviton');
  assert.deepEqual(raised(item(grav, 40, 8), [wk(10, grav, three(30, 8))]), [25, 6, true]);
  assert.deepEqual(raised(item(grav, 20, 6), [wk(10, grav, three(30, 8))]), [20, 6, false]);
  assert.deepEqual(raised(item(press, 10, 6, { range: 'off' }), [wk(10, press, three(10, 8))]), [10, 6, false]);
  assert.deepEqual(raised(item(ex('esteira'), 0, 10), [wk(10, ex('esteira'), three(0, 30))]), [0, 10, false]);
});

test('em todo o acervo, a meta depois de qualquer treino não fica abaixo do PR', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (const e of CATALOG) {
    const range = P.defaultRange(e);
    if (!range) continue;
    const history = [];
    let it = item(e, 20, range[0]);
    for (let i = 1; i <= 15; i++) {
      const sets = Array.from({ length: 3 }, () => { const s = [Math.max(0, it.weight + (rnd(3) - 1) * 2), range[0] + rnd(5)]; return [set, set, set, fail, skip][rnd(5)](...s); });
      history.push(wk(i, e, sets));
      const record = P.bestRecord(history, e, it, 'r');
      const t = P.nextTarget(sets, e, it, record);
      if (t) it = { ...it, weight: t.weight, reps: t.reps };
      if (!record || !t) continue;
      const lighter = P.isAssisted(e) ? it.weight > record.weight : it.weight < record.weight;
      assert.ok(!lighter && !(it.weight === record.weight && it.reps < record.reps), `${e.id}: ${it.weight}x${it.reps} com PR ${record.weight}x${record.reps}`);
    }
  }
});

test('em todo o acervo e em toda faixa, a próxima carga nunca é menor que a de uma série completa do treino', () => {
  let checked = 0;
  for (const e of CATALOG) {
    if (!P.defaultRange(e)) continue;
    for (const range of [undefined, ...P.RANGES.map(String)]) {
      for (const reps of [4, 5, 6, 8, 10, 12, 15, 20]) {
        for (const [weight, goal] of [[14, 12], [14, 14], [40, 30], [7.5, 5]]) {
          // na ajuda do graviton, menos peso é que é mais difícil
          const [hard, easy] = P.isAssisted(e) ? [goal, weight] : [weight, goal];
          const it = item(e, easy, 10, { range });
          for (const sets of [three(hard, reps), [set(hard, reps), set(easy, 8), set(easy, 8)], [set(hard, reps), set(hard, reps), fail(hard, 3)], [set(hard, reps), set(easy, 10), skip(easy, 10)]]) {
            const [w, r] = finish(sets, e, it);
            const where = `${e.id} ${range} ${hard}x${reps}: ${w}x${r}`;
            assert.ok(P.isAssisted(e) ? w <= hard : w >= hard, where);
            if (w === hard) assert.ok(r >= reps, where);
            const fixed = raised({ ...it }, [wk(10, e, sets)]);
            assert.ok(P.isAssisted(e) ? fixed[0] <= hard : fixed[0] >= hard, `ao abrir, ${where}`);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 100000, String(checked));
});
