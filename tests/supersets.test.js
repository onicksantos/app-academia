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
