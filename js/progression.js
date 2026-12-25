// Progressão automática: fechou todas as séries sem falhar, sobe 2 repetições; chegou no teto da faixa,
// sobe a carga e volta para o começo da faixa. Sem tela e sem storage, para dar para testar.
import { round1 } from './stats.js';

export const REP_STEP = 2;
export const RANGES = [[4, 6], [6, 8], [6, 10], [8, 10], [8, 12], [10, 12], [10, 15], [12, 15], [15, 20]];
export const LOAD_STEPS = [1, 2, 2.5, 4, 5, 10];
// Sem carga não há o que aumentar: só as repetições sobem, até aqui.
const BODYWEIGHT_CAP = 30;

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

// sets: séries do exercício ({ weight, reps, done, failed, warmup }), inclusive as que ficaram sem marcar.
// item: { weight, reps } da rotina, mais range e loadStep; null quando só existe o histórico.
// Devolve { weight, reps, kind, from } para o próximo treino, ou null se não há o que decidir.
// kind: 'weight' (subiu a carga), 'reps' (subiram as repetições) ou 'hold' (repete a meta).
export function nextTarget(sets, ex, item = null) {
  const range = rangeOf(item, ex);
  const work = sets.filter((s) => !s.warmup);
  const tried = work.filter((s) => s.done || s.failed);
  if (!range || !tried.length) return null;
  const [min, max] = range;
  const weight = mainWeight(tried);
  const assisted = isAssisted(ex);
  const done = tried.filter((s) => s.done && (assisted ? s.weight <= weight : s.weight >= weight));
  const avg = done.length ? Math.floor(done.reduce((sum, s) => sum + s.reps, 0) / done.length) : 0;
  const from = { weight, reps: avg };
  const hold = (reps) => ({ weight, reps, kind: 'hold', from });

  // Falhou, pulou série ou baixou o peso em alguma: a meta continua a mesma.
  if (done.length < work.length) {
    if (item && weight === 0) return hold(item.reps);
    return hold(Math.min(max, item ? item.reps : Math.max(min, avg)));
  }

  if (weight === 0) {
    const reps = avg >= BODYWEIGHT_CAP ? avg : Math.min(BODYWEIGHT_CAP, Math.max(min, avg + REP_STEP));
    return item && item.weight === 0 && reps <= item.reps ? hold(item.reps) : { weight, reps, kind: 'reps', from };
  }
  if (avg >= max && done.every((s) => s.reps >= min)) {
    const step = loadStepOf(item, ex, weight);
    const next = assisted ? Math.max(0, weight - step) : Math.min(1000, weight + step);
    return { weight: round1(next), reps: min, kind: 'weight', from };
  }
  const reps = Math.min(max, avg + REP_STEP);
  return item && item.weight === weight && reps <= item.reps ? hold(Math.min(max, item.reps)) : { weight, reps, kind: 'reps', from };
}

// O que acontece se todas as séries da rotina forem fechadas na meta atual.
export const nextIfDone = (item, ex) => nextTarget([{ weight: item.weight, reps: item.reps, done: true }], ex, item);

// Rotinas de antes da progressão (goal ainda não existe): a primeira meta sai do último treino feito com elas.
// Se a carga da rotina não é a que foi usada, ela foi mudada à mão depois e fica como está. Devolve se mudou algo.
export function seedGoals(routines, workouts, exerciseById) {
  let changed = false;
  for (const r of routines) {
    const last = workouts.filter((w) => w.finishedAt && w.routineId === r.id).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0];
    for (const it of r.items) {
      if (it.goal !== undefined) continue;
      changed = true;
      it.goal = null;
      const work = last?.entries.find((e) => e.exerciseId === it.exerciseId)?.sets.filter((s) => !s.warmup) || [];
      // série pulada não foi gravada no treino: falta aqui, então conta como não feita
      const sets = [...work, ...Array.from({ length: Math.max(0, it.sets - work.length) }, () => ({ weight: it.weight, reps: it.reps, done: false }))];
      const goal = nextTarget(sets, exerciseById(it.exerciseId), it);
      if (goal && goal.from.weight === it.weight) Object.assign(it, { weight: goal.weight, reps: goal.reps, goal });
    }
  }
  return changed;
}
