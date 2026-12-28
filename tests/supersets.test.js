import test from 'node:test';
import assert from 'node:assert/strict';
import * as SS from '../js/supersets.js';

const list = (s) => [...s].map((id) => ({ id }));
const shape = (l) => SS.blocksOf(l).map((b) => b.map((x) => x.item.id).join('')).join(' ');

test('juntar vizinhos forma biset, triset e unifica o descanso', () => {
  const l = list('ABCD');
  l[0].rest = 60;
  l[1].rest = 120;
  SS.joinWithNext(l, 0, 's1');
  assert.equal(shape(l), 'AB C D');
  assert.equal(l[1].rest, 60);
  SS.joinWithNext(l, 1, 's2');
  assert.equal(shape(l), 'ABC D');
  assert.deepEqual(SS.joinWithNext(l, 3, 's3'), [], 'o último não tem com quem juntar');
  assert.deepEqual([2, 3, 4].map(SS.blockName), ['Biset', 'Triset', 'Série gigante']);
});

test('dois bisets vizinhos continuam separados', () => {
  const l = list('ABCD');
  SS.joinWithNext(l, 0, 's1');
  SS.joinWithNext(l, 2, 's2');
  assert.equal(shape(l), 'AB CD');
  SS.splitBlock(l, 1);
  assert.equal(shape(l), 'A B CD');
});

test('mover: troca dentro do biset, e na borda leva o bloco inteiro', () => {
  const l = list('ABC');
  SS.joinWithNext(l, 0, 's1');
  SS.moveInList(l, 0, 1);
  assert.equal(shape(l), 'BA C');
  SS.moveInList(l, 1, 1);
  assert.equal(shape(l), 'C BA');
  SS.moveInList(l, 0, 1);
  assert.equal(shape(l), 'BA C', 'exercício solto passa por cima do biset inteiro');
  SS.moveInList(l, 0, -1);
  assert.equal(shape(l), 'BA C', 'no topo não sai do lugar');
});

test('quem sobra sozinho deixa de ser biset', () => {
  const l = list('AB');
  SS.joinWithNext(l, 0, 's1');
  l.pop();
  SS.dropSingles(l);
  assert.equal(l[0].ss, undefined);
});

test('descanso só quando a volta do biset termina; falha também conta como feita na volta', () => {
  const s = (o = {}) => ({ done: false, failed: false, ...o });
  const entries = [
    { ss: 'x', sets: [s({ done: true }), s()] },
    { ss: 'x', sets: [s(), s()] },
    { sets: [s()] },
  ];
  assert.equal(SS.nextInRound(entries, 0, 0), 1);
  entries[1].sets[0].failed = true;
  assert.equal(SS.nextInRound(entries, 1, 0), null);
  entries[1].sets[1].done = true;
  assert.equal(SS.nextInRound(entries, 1, 1), 0, 'começou pelo segundo: falta o primeiro');
  assert.equal(SS.nextInRound(entries, 2, 0), null, 'exercício normal descansa sempre');
});

test('aquecimento forma voltas próprias e não desalinha as séries do biset', () => {
  const s = (o = {}) => ({ done: false, failed: false, ...o });
  const entries = [
    { ss: 'x', sets: [s({ warmup: true }), s(), s()] },
    { ss: 'x', sets: [s(), s()] },
  ];
  const rounds = SS.roundsOf(SS.blockAt(entries, 0)).map((r) => (r.warmup ? 'aq ' : '') + r.cells.map((c) => `${c.index}:${c.si}`).join(' '));
  assert.deepEqual(rounds, ['aq 0:0', '0:1 1:0', '0:2 1:1']);
  assert.equal(SS.nextInRound(entries, 0, 0), null, 'só um aquece: descansa');
  assert.equal(SS.nextInRound(entries, 0, 1), 1);
  assert.equal(SS.nextInRound(entries, 1, 1), 0);
  entries[1].sets.unshift(s({ warmup: true }));
  assert.equal(SS.nextInRound(entries, 0, 0), 1, 'os dois aquecem: um seguido do outro');
});

// ---------- trocar exercício no meio do treino ----------
const mk = (o = {}) => ({ w: 10, done: false, failed: false, ...o });
const fresh = (s) => mk({ w: 50, ...(s.warmup && { warmup: true }) });
const brief = (l) => l.map((e) => `${e.exerciseId}:${e.sets.map((s) => (s.warmup ? 'q' : '') + s.w + (s.done ? 'v' : s.failed ? 'x' : '')).join(',')}`).join(' ');

test('trocar antes de começar: mesmo lugar, mesmas séries e descanso, sem ligação com a rotina', () => {
  const l = [{ exerciseId: 'A', sets: [mk()] }, { exerciseId: 'B', itemId: 'i', goal: {}, rest: 60, sets: [mk({ warmup: true }), mk(), mk()] }];
  assert.equal(SS.swapExercise(l, 1, 'N', fresh), 0);
  assert.equal(brief(l), 'A:10 N:q50,50,50');
  assert.deepEqual([l[1].rest, l[1].itemId, l[1].goal], [60, undefined, undefined]);
});

test('trocar no meio: as marcadas ficam no antigo e o novo leva as que faltam', () => {
  const l = [{ exerciseId: 'A', itemId: 'i', sets: [mk({ done: true }), mk({ failed: true }), mk(), mk()] }, { exerciseId: 'B', sets: [mk()] }];
  assert.equal(SS.swapExercise(l, 0, 'N', fresh), 2);
  assert.equal(brief(l), 'A:10v,10x N:50,50 B:10');
  assert.deepEqual([l[0].itemId, l[0].moved], ['i', 2]);
  assert.equal(SS.swapExercise(l, 0, 'M', fresh), null, 'nada para fazer: não troca');
  assert.equal(brief(l), 'A:10v,10x N:50,50 B:10');
});

test('só o aquecimento feito: ele passa para o novo', () => {
  const l = [{ exerciseId: 'A', sets: [mk({ warmup: true, done: true }), mk()] }];
  assert.equal(SS.swapExercise(l, 0, 'N', fresh), 0);
  assert.equal(brief(l), 'N:q10v,50');
});

test('trocar no meio do biset mantém o biset e a ordem das voltas', () => {
  const l = [{ exerciseId: 'Z', sets: [mk()] }, { exerciseId: 'A', ss: 'x', sets: [mk({ done: true }), mk(), mk()] }, { exerciseId: 'B', ss: 'x', sets: [mk({ done: true }), mk(), mk()] }];
  SS.swapExercise(l, 2, 'N', fresh);
  assert.equal(brief(l), 'Z:10 B:10v A:10v,10,10 N:50,50');
  assert.deepEqual(SS.blocksOf(l).map((b) => b.length), [1, 1, 2]);
  const rounds = () => SS.roundsOf(SS.blockAt(l, 2)).map((r) => r.cells.map((c) => `${c.index}:${c.si}`).join(' '));
  assert.deepEqual(rounds(), ['2:0', '2:1 3:0', '2:2 3:1']);
  assert.equal(SS.nextInRound(l, 2, 1), 3);
  l[2].sets[1].done = l[3].sets[0].done = true;
  assert.equal(SS.nextInRound(l, 3, 0), null);
  SS.swapExercise(l, 3, 'M', fresh);
  assert.equal(brief(l), 'Z:10 B:10v N:50v A:10v,10v,10 M:50');
  assert.deepEqual(SS.roundsOf(SS.blockAt(l, 3)).map((r) => r.cells.map((c) => `${c.index}:${c.si}`).join(' ')), ['3:0', '3:1', '3:2 4:0']);
  SS.splitBlock(l, 3);
  assert.equal(l[4].from, undefined);
});
