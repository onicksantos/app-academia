// Carga dinâmica: fechou todas as séries sem falhar, sobe 2 repetições; chegou no teto da faixa, sobe a carga
// e volta para o começo da faixa. A meta nunca fica abaixo do PR. Sem tela e sem storage, para dar para testar.
import { round1 } from './stats.js';

export const REP_STEP = 2;
export const RANGES = [[4, 6], [6, 8], [6, 10], [8, 10], [8, 12], [10, 12], [10, 15], [12, 15], [15, 20]];
export const LOAD_STEPS = [1, 2, 2.5, 4, 5, 10];
// Sem carga não há o que aumentar: só as repetições sobem, até aqui.
const BODYWEIGHT_CAP = 30;
// Série com menos repetições que isso é teste de força, não vira meta.
const MIN_RECORD_REPS = 4;

// Exercício que mexe mais de uma articulação aguenta mais peso e trabalha com menos repetições.
const COMPOUND = /^(supino|paralelas|desenvolvimento|push-press|agachamento|leg-press|levantamento-terra|terra-|rack-pull|stiff|good-morning|remada|puxada|barra-fixa|afundo|passada|elevacao-pelvica|mergulho)/;
const NOT_COMPOUND = ['remada-corda-rosto'];
// Contados por tempo ou distância: repetição não é a medida.
const TIMED = ['prancha', 'prancha-lateral', 'hollow-hold', 'cadeirinha-parede', 'suspensao-barra', 'pinca-anilha', 'farmer-walk'];
const LEGS = ['quadriceps', 'posterior', 'gluteos', 'panturrilha'];

const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-');
const keyOf = (ex) => (ex.custom ? slug(ex.name) : ex.id);
const isCompound = (ex) => COMPOUND.test(keyOf(ex)) && !NOT_COMPOUND.includes(ex.id);
// No graviton o peso é ajuda: progredir é tirar carga.
export const isAssisted = (ex) => /graviton/.test(keyOf(ex));

export function defaultRange(ex) {
  if (ex.group === 'cardio' || TIMED.includes(ex.id)) return null;
  return isCompound(ex) ? [6, 8] : [8, 10];
}

// Faixa escolhida no exercício da rotina ('off' = desligada) ou a do tipo de exercício. null = sem progressão.
export function rangeOf(item, ex) {
  if (item?.range === 'off') return null;
  return RANGES.find((r) => r.join() === String(item?.range)) || defaultRange(ex);
}

export function defaultLoadStep(ex, weight) {
  const eq = ex.equipment;
  if (eq === 'Halteres') return weight < 10 ? 1 : 2;
  if (LEGS.includes(ex.group) && isCompound(ex)) return 5;
  if (eq === 'Máquina' || eq === 'Cabo') return weight < 25 ? 2.5 : 5;
  return 2;
}
export const loadStepOf = (item, ex, weight) => (LOAD_STEPS.includes(item?.loadStep) ? item.loadStep : defaultLoadStep(ex, weight));

// Carga mais usada nas séries; empate fica com a maior.
function mainWeight(sets) {
  const count = new Map();
  for (const s of sets) count.set(s.weight, (count.get(s.weight) || 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

const heavier = (a, b, assisted) => (assisted ? a < b : a > b);
const beats = (a, b, assisted) => (a.weight === b.weight ? a.reps > b.reps : heavier(a.weight, b.weight, assisted));

// Melhor série já feita no exercício. Abaixo do mínimo da faixa também conta: a carga não volta, as repetições é que sobem.
// closed: naquele treino, nenhuma série com essa carga ou menos falhou, foi pulada ou ficou abaixo do mínimo
// (ou da própria melhor série, quando ela é que está abaixo dele).
// item.since: quando a meta foi mudada à mão; o que foi feito antes disso deixa de valer.
export function bestRecord(workouts, ex, item = null, routineId = null) {
  const range = rangeOf(item, ex);
  if (!range) return null;
  const assisted = isAssisted(ex);
  let best = null;
  for (const w of workouts) {
    if (!w.finishedAt || (item?.since && new Date(w.finishedAt) <= new Date(item.since))) continue;
    for (const e of w.entries) {
      if (e.exerciseId !== ex.id) continue;
      const work = e.sets.filter((s) => !s.warmup);
      const ok = (s, least) => s.done && !s.failed && s.reps >= least;
      const top = work.filter((s) => ok(s, Math.min(range[0], MIN_RECORD_REPS))).reduce((b, s) => (!b || beats(s, b, assisted) ? s : b), null);
      if (!top) continue;
      // treinos antigos não guardavam quantas séries foram puladas
      const skipped = e.skipped ?? (item && routineId && w.routineId === routineId ? Math.max(0, item.sets - work.length) : 0);
      const closed = !skipped && work.every((s) => heavier(s.weight, top.weight, assisted) || ok(s, Math.min(range[0], top.reps)));
      const same = best && best.weight === top.weight && best.reps === top.reps;
      if (!best || beats(top, best, assisted) || (same && closed)) best = { weight: top.weight, reps: top.reps, closed };
    }
  }
  return best;
}

function loadUp(from, min, ex, item) {
  const step = loadStepOf(item, ex, from.weight);
  const next = isAssisted(ex) ? Math.max(0, from.weight - step) : Math.min(1000, from.weight + step);
  return { weight: round1(next), reps: min, kind: 'weight', from };
}

// A menor meta que faz sentido com esse recorde: um passo acima dele, ou ele mesmo se o treino não foi fechado.
function targetFrom(record, ex, item) {
  const [min, max] = rangeOf(item, ex);
  const from = { weight: record.weight, reps: record.reps };
  if (!record.closed || record.weight === 0) return { ...from, kind: 'hold', from };
  if (record.reps >= max) return loadUp(from, min, ex, item);
  return { weight: record.weight, reps: Math.min(max, record.reps + REP_STEP), kind: 'reps', from };
}

// sets: séries do exercício ({ weight, reps, done, failed, warmup }), inclusive as que ficaram sem marcar.
// item: { weight, reps } da rotina, mais range e loadStep; null quando só existe o histórico.
// record: bestRecord do exercício, já contando este treino; a meta nunca fica abaixo dele.
// Devolve { weight, reps, kind, from } para o próximo treino, ou null se não há o que decidir.
// kind: 'weight' (subiu a carga), 'reps' (subiram as repetições) ou 'hold' (repete a meta).
export function nextTarget(sets, ex, item = null, record = null) {
  if (!rangeOf(item, ex)) return null;
  const goal = targetFromSets(sets, ex, item);
  if (!goal || !record) return goal;
  const floor = targetFrom(record, ex, item);
  const best = beats(floor, goal, isAssisted(ex)) ? floor : goal;
  return item && best.weight === item.weight && best.reps === item.reps ? { ...best, kind: 'hold' } : best;
}

function targetFromSets(sets, ex, item) {
  const work = sets.filter((s) => !s.warmup);
  const tried = work.filter((s) => s.done || s.failed);
  if (!tried.length) return null;
  const [min, max] = rangeOf(item, ex);
  const weight = mainWeight(tried);
  const main = tried.filter((s) => s.done && !heavier(weight, s.weight, isAssisted(ex)));
  const avg = main.length ? Math.floor(main.reduce((sum, s) => sum + s.reps, 0) / main.length) : 0;
  const from = { weight, reps: avg };

  // Falhou ou pulou série: a meta continua a mesma.
  if (work.some((s) => !s.done)) return { weight: item ? item.weight : weight, reps: item ? item.reps : Math.max(min, avg), kind: 'hold', from };

  if (weight > 0 && avg >= max && main.every((s) => s.reps >= min)) return loadUp(from, min, ex, item);
  const cap = weight === 0 ? Math.max(BODYWEIGHT_CAP, avg) : max;
  const reps = Math.min(cap, Math.max(weight === 0 ? min : 0, avg + REP_STEP));
  return item && item.weight === weight && reps <= item.reps ? { weight, reps: item.reps, kind: 'hold', from } : { weight, reps, kind: 'reps', from };
}

// O que acontece se todas as séries da rotina forem fechadas na meta atual.
export const nextIfDone = (item, ex) => nextTarget([{ weight: item.weight, reps: item.reps, done: true }], ex, item);

// Sobe as metas das rotinas que ficaram abaixo do que já foi feito, em qualquer rotina. Nunca desce. Devolve se mudou algo.
export function raiseToRecords(routines, workouts, exerciseById) {
  let changed = false;
  for (const r of routines) {
    for (const it of r.items) {
      const ex = exerciseById(it.exerciseId);
      const record = bestRecord(workouts, ex, it, r.id);
      const goal = record && targetFrom(record, ex, it);
      if (!goal || !beats(goal, it, isAssisted(ex))) continue;
      Object.assign(it, { weight: goal.weight, reps: goal.reps, goal });
      changed = true;
    }
  }
  return changed;
}
