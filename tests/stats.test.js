import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/stats.js';

const wk = (id, iso, entries) => ({ id, finishedAt: iso, entries });
const set = (weight, reps, done = true) => ({ weight, reps, done });

test('sem histórico não tem PR e não gera medalha', () => {
  assert.equal(S.personalRecord([], 'supino'), null);
  const first = wk('w1', '2026-12-01T10:00:00', [{ exerciseId: 'supino', sets: [set(20, 10)] }]);
  assert.deepEqual(S.medalsForWorkout(first, []), []);
});

test('PR é a maior carga; empate desempata por reps; sets não feitos não contam', () => {
  const ws = [
    wk('a', '2026-12-01T10:00:00', [{ exerciseId: 'supino', sets: [set(20, 10), set(20, 12), set(40, 5, false)] }]),
    wk('b', '2026-12-03T10:00:00', [{ exerciseId: 'supino', sets: [set(18, 15)] }]),
  ];
  const pr = S.personalRecord(ws, 'supino');
  assert.equal(pr.weight, 20);
  assert.equal(pr.reps, 12);
});

test('25 kg depois de PR de 20 kg gera medalha; carga igual não', () => {
  const prev = [wk('a', '2026-12-01T10:00:00', [{ exerciseId: 'supino', sets: [set(20, 10)] }])];
  const better = wk('b', '2026-12-04T10:00:00', [{ exerciseId: 'supino', sets: [set(25, 6)] }]);
  const same = wk('c', '2026-12-04T10:00:00', [{ exerciseId: 'supino', sets: [set(20, 15)] }]);
  assert.deepEqual(S.medalsForWorkout(better, prev), [{ exerciseId: 'supino', weight: 25, reps: 6, prevWeight: 20, prevReps: 10 }]);
  assert.deepEqual(S.medalsForWorkout(same, prev), []);
});

test('PR ao vivo: só comemora quando supera o PR e o melhor do dia', () => {
  const pr = { weight: 20, reps: 10 };
  assert.equal(S.isLivePr(pr, [], set(25, 5)), true);
  assert.equal(S.isLivePr(pr, [set(25, 5)], set(25, 6)), false);
  assert.equal(S.isLivePr(pr, [set(25, 5)], set(27.5, 3)), true);
  assert.equal(S.isLivePr(pr, [], set(20, 12)), false);
  assert.equal(S.isLivePr(null, [], set(100, 1)), false);
});

test('peso corporal: PR por repetições quando o PR é com 0 kg', () => {
  const pr = { weight: 0, reps: 8 };
  assert.equal(S.beatsPr(set(0, 9), pr), true);
  assert.equal(S.beatsPr(set(0, 8), pr), false);
  assert.equal(S.beatsPr(set(5, 3), pr), true);
});

test('medalha some depois do prazo', () => {
  const m = [{ exerciseId: 'x', date: '2026-12-01T10:00:00' }];
  const day = 86400000;
  const t0 = new Date('2026-12-01T10:00:00').getTime();
  assert.equal(S.activeMedals(m, t0 + 6 * day, 7).length, 1);
  assert.equal(S.activeMedals(m, t0 + 7 * day + 1, 7).length, 0);
  assert.equal(S.medalExpiresInDays(m[0], t0 + 2.5 * day, 7), 5);
});

test('streak semanal com meta de 3 treinos', () => {
  // semanas começando seg 23/11, 30/11, 07/12, 14/12 de 2026
  const days = ['2026-11-23', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-14'];
  const ws = days.map((d, i) => wk(`w${i}`, `${d}T18:00:00`, []));
  const now = new Date('2026-12-16T12:00:00').getTime(); // quarta da semana de 14/12, só 1 treino
  const st = S.weeklyStreak(ws, 3, now);
  assert.equal(st.current, 3, 'semana atual em andamento não quebra');
  assert.equal(st.thisWeekCount, 1);
  assert.equal(st.best, 3);

  ws.push(wk('x1', '2026-12-15T18:00:00', []), wk('x2', '2026-12-16T08:00:00', []));
  assert.equal(S.weeklyStreak(ws, 3, now).current, 4, 'meta batida na semana atual soma');

  // dois treinos no mesmo dia contam como dois treinos
  const sameDay = [wk('a', '2026-12-14T08:00:00', []), wk('b', '2026-12-14T19:00:00', [])];
  assert.equal(S.weeklyStreak(sameDay, 2, now).thisWeekCount, 2);
});

test('com meta de 5, a semana só conta no 5º treino concluído', () => {
  const now = new Date('2026-12-20T20:00:00').getTime(); // domingo
  const ws = ['14', '15', '16', '17'].map((d) => wk(`w${d}`, `2026-12-${d}T18:00:00`, []));
  ws.push(wk('aberto', null, []));
  assert.equal(S.weeklyStreak(ws, 5, now).current, 0, '4 concluídos + 1 em aberto não bastam');
  ws.push(wk('w18', '2026-12-18T18:00:00', []));
  const st = S.weeklyStreak(ws, 5, now);
  assert.equal(st.current, 1);
  assert.equal(st.thisWeekMet, true);
});

test('streak quebra quando uma semana passada não bateu a meta', () => {
  const ws = ['2026-11-30', '2026-12-01', '2026-12-14', '2026-12-15'].map((d, i) => wk(`w${i}`, `${d}T18:00:00`, []));
  const now = new Date('2026-12-16T12:00:00').getTime();
  const st = S.weeklyStreak(ws, 2, now);
  assert.equal(st.current, 1);
  assert.equal(st.best, 1);
});

test('descanso: escolhido no exercício vale mais que o padrão, e 0 é sem descanso', () => {
  assert.equal(S.restSecondsFor({}, 90), 90);
  assert.equal(S.restSecondsFor({ rest: 120 }, 90), 120);
  assert.equal(S.restSecondsFor({ rest: 0 }, 90), 0);
  assert.deepEqual([0, 45, 60, 90].map(S.formatRest), ['Sem descanso', '45 s', '1 min', '1:30 min']);
});

test('semana começa na segunda', () => {
  assert.equal(S.weekKey(new Date('2026-12-20T23:00:00')), '2026-12-14'); // domingo
  assert.equal(S.weekKey(new Date('2026-12-21T00:30:00')), '2026-12-21'); // segunda
});

test('histórico e 1RM estimado', () => {
  const ws = [
    wk('b', '2026-12-05T10:00:00', [{ exerciseId: 'agacho', sets: [set(100, 5), set(90, 8)] }]),
    wk('a', '2026-12-01T10:00:00', [{ exerciseId: 'agacho', sets: [set(80, 10)] }]),
  ];
  const h = S.exerciseHistory(ws, 'agacho');
  assert.deepEqual(h.map((x) => x.maxWeight), [80, 100]);
  assert.equal(h[1].volume, 100 * 5 + 90 * 8);
  assert.ok(Math.abs(h[1].est1rm - 116.67) < 0.01);
  assert.equal(S.epley(100, 1), 100);
});

test('resumo do peso corporal ordena por data', () => {
  const s = S.bodyweightSummary([
    { date: '2026-12-10', kg: 80 },
    { date: '2026-12-01', kg: 82.4 },
    { date: '2026-12-15', kg: 79.6 },
  ]);
  assert.equal(s.first.kg, 82.4);
  assert.equal(s.last.kg, 79.6);
  assert.equal(s.change, -2.8);
  assert.equal(S.formatKg(22.5), '22,5 kg');
  assert.equal(S.formatPr({ weight: 0, reps: 12 }), '12 reps');
});

test('série com falha não conta em séries, volume, PR nem gráfico, mas fica no histórico', () => {
  const fail = (weight, reps) => ({ weight, reps, done: false, failed: true });
  const ws = [
    wk('a', '2026-12-01T10:00:00', [{ exerciseId: 'supino', sets: [set(60, 10), fail(80, 4)] }]),
    wk('b', '2026-12-03T10:00:00', [{ exerciseId: 'supino', sets: [fail(90, 2)] }]),
  ];
  assert.deepEqual(S.workoutTotals(ws[0]), { sets: 1, failed: 1, volume: 600 });
  assert.equal(S.personalRecord(ws, 'supino').weight, 60);
  assert.deepEqual(S.medalsForWorkout(ws[1], [ws[0]]), []);
  const h = S.exerciseHistory(ws, 'supino');
  assert.equal(h.length, 1);
  assert.equal(h[0].maxWeight, 60);
  assert.deepEqual(h[0].sets, [{ weight: 60, reps: 10 }, { weight: 80, reps: 4, failed: true }]);
  assert.deepEqual(S.lastAttempt(ws, 'supino').sets, [{ weight: 90, reps: 2, failed: true }]);
});

test('aquecimento não conta em séries, volume, PR, medalha nem gráfico, mas fica no histórico', () => {
  const warm = (weight, reps) => ({ weight, reps, done: true, warmup: true });
  const ws = [
    wk('a', '2026-12-01T10:00:00', [{ exerciseId: 'supino', sets: [warm(30, 12), set(60, 10)] }]),
    wk('b', '2026-12-03T10:00:00', [{ exerciseId: 'supino', sets: [warm(70, 5)] }]),
  ];
  assert.deepEqual(S.workoutTotals(ws[0]), { sets: 1, failed: 0, volume: 600 });
  assert.equal(S.personalRecord(ws, 'supino').weight, 60);
  assert.deepEqual(S.medalsForWorkout(ws[1], [ws[0]]), []);
  assert.equal(S.isLivePr({ weight: 60, reps: 10 }, [], warm(70, 5)), false);
  assert.equal(S.isLivePr({ weight: 60, reps: 10 }, [warm(70, 5)], set(65, 5)), true, 'aquecimento pesado não esconde o PR');
  const h = S.exerciseHistory(ws, 'supino');
  assert.equal(h.length, 1);
  assert.equal(h[0].volume, 600);
  assert.deepEqual(h[0].sets, [{ weight: 30, reps: 12, warmup: true }, { weight: 60, reps: 10 }]);
  assert.deepEqual(S.lastAttempt(ws, 'supino').sets, [{ weight: 60, reps: 10 }]);
  assert.deepEqual([60, 25, 27.5, 0].map(S.warmupWeight), [30, 12.5, 14, 0]);
});
