import test from 'node:test';
import assert from 'node:assert/strict';
import { photoReminder, reminderAt, sortPhotos, weightNear } from '../js/photos.js';

const p = (date, addedAt = 0) => ({ date, addedAt });

test('lembrete: vence no 15º dia e recomeça com foto nova', () => {
  assert.deepEqual(photoReminder([], '2026-12-23'), { days: null, left: 0, due: true });
  assert.deepEqual(photoReminder([p('2026-12-23')], '2026-12-23'), { days: 0, left: 15, due: false });
  assert.deepEqual(photoReminder([p('2026-12-23')], '2027-01-06'), { days: 14, left: 1, due: false });
  assert.deepEqual(photoReminder([p('2026-12-23')], '2027-01-07'), { days: 15, left: 0, due: true });
  assert.equal(photoReminder([p('2026-12-23')], '2027-03-01').due, true);
  assert.equal(photoReminder([p('2027-01-07'), p('2026-12-23')], '2027-01-08').left, 14);
});

test('foto antiga adicionada depois não adia o lembrete', () => {
  assert.equal(photoReminder([p('2026-12-01', 1), p('2026-06-01', 2)], '2026-12-16').due, true);
});

test('ordem: mais nova primeiro e, no mesmo dia, a última adicionada', () => {
  assert.deepEqual(sortPhotos([p('2026-12-01', 5), p('2026-12-20', 1), p('2026-12-20', 2)]).map((x) => x.addedAt), [2, 1, 5]);
});

test('peso da foto: o mais próximo, até 7 dias antes', () => {
  const w = [{ date: '2026-12-10', kg: 82 }, { date: '2026-12-18', kg: 81 }, { date: '2026-12-22', kg: 80 }];
  assert.equal(weightNear(w, '2026-12-22'), 80);
  assert.equal(weightNear(w, '2026-12-21'), 81);
  assert.equal(weightNear(w, '2026-12-17'), 82);
  assert.equal(weightNear(w, '2026-12-09'), null);
  assert.equal(weightNear(w, '2027-01-15'), null);
});

test('notificação: 9h do 15º dia depois da última foto', () => {
  assert.equal(reminderAt([p('2026-12-01'), p('2026-12-23')]), new Date(2027, 0, 7, 9).getTime());
});
