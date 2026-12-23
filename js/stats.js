// Lógica pura (sem DOM, sem storage): PR, medalhas, streak, séries para gráfico.

const DAY_MS = 86400000;

export function dateKey(d) {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${day}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Série de aquecimento (`warmup`) fica no histórico, mas não é série de trabalho: não conta em nenhum número.
function validSet(s) {
  return s && s.done && !s.warmup && Number.isFinite(s.weight) && Number.isFinite(s.reps) && s.reps > 0 && s.weight >= 0;
}

// Série com falha: foi tentada, mas não fechou. Fica no histórico e não conta para nada (séries, volume, PR, gráfico).
const attempted = (s) => validSet(s) || (s && s.failed === true && !s.done && !s.warmup);
const plainSet = ({ weight, reps, done, failed, warmup }) => ({ weight, reps, ...(failed && !done && { failed: true }), ...(warmup && { warmup: true }) });

export function workoutTotals(workout) {
  const t = { sets: 0, failed: 0, volume: 0 };
  for (const e of workout.entries) {
    for (const s of e.sets) {
      if (validSet(s)) {
        t.sets++;
        t.volume += s.weight * s.reps;
      } else if (attempted(s)) t.failed++;
    }
  }
  return t;
}

// Melhor de dois sets: maior carga; empate na carga desempata por repetições.
function compareSets(a, b) {
  if (a.weight !== b.weight) return a.weight - b.weight;
  return a.reps - b.reps;
}

// Um set bate o PR quando a carga é maior. Em exercício só com peso corporal
// (PR com 0 kg), conta mais repetições com 0 kg.
export function beatsPr(set, pr) {
  if (!pr || !validSet({ ...set, done: true })) return false;
  if (set.weight > pr.weight) return true;
  return pr.weight === 0 && set.weight === 0 && set.reps > pr.reps;
}

// PR = melhor set concluído em treinos finalizados. null se nunca fez o exercício.
export function personalRecord(workouts, exerciseId, excludeWorkoutId = null) {
  let best = null;
  for (const w of workouts) {
    if (!w.finishedAt || w.id === excludeWorkoutId) continue;
    for (const e of w.entries) {
      if (e.exerciseId !== exerciseId) continue;
      for (const s of e.sets) {
        if (!validSet(s)) continue;
        if (!best || compareSets(s, best) > 0) best = { weight: s.weight, reps: s.reps, date: w.finishedAt };
      }
    }
  }
  return best;
}

export function bestSetOf(sets) {
  let best = null;
  for (const s of sets) {
    if (!validSet(s)) continue;
    if (!best || compareSets(s, best) > 0) best = { weight: s.weight, reps: s.reps };
  }
  return best;
}

// Na hora de marcar um set como feito: é PR novo se bate o PR anterior e
// também tudo que já foi feito nesse exercício no treino atual.
export function isLivePr(prBefore, setsDoneSoFar, newSet) {
  if (!beatsPr(newSet, prBefore)) return false;
  const bestToday = bestSetOf(setsDoneSoFar);
  return !bestToday || beatsPr(newSet, bestToday);
}

// Medalhas de um treino ao finalizar: uma por exercício que bateu o PR anterior.
export function medalsForWorkout(workout, previousWorkouts) {
  const medals = [];
  for (const e of workout.entries) {
    const prev = personalRecord(previousWorkouts, e.exerciseId, workout.id);
    const best = bestSetOf(e.sets);
    if (best && beatsPr(best, prev)) {
      medals.push({ exerciseId: e.exerciseId, weight: best.weight, reps: best.reps, prevWeight: prev.weight, prevReps: prev.reps });
    }
  }
  return medals;
}

export function activeMedals(medals, now, days) {
  const limit = now - days * DAY_MS;
  return medals.filter((m) => new Date(m.date).getTime() >= limit);
}

export function medalExpiresInDays(medal, now, days) {
  const end = new Date(medal.date).getTime() + days * DAY_MS;
  return Math.max(0, Math.ceil((end - now) / DAY_MS));
}

// Semana começando na segunda-feira, chave = data da segunda.
export function weekKey(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const dow = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - dow);
  return dateKey(x);
}

function prevWeekKey(key) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() - 7);
  return dateKey(d);
}

// Streak semanal: semanas seguidas batendo a meta de treinos concluídos (dois no mesmo dia contam como dois).
// A semana atual só soma quando a meta já foi batida, mas não quebra a sequência enquanto está em andamento.
export function weeklyStreak(workouts, goal, now) {
  const countByWeek = new Map();
  for (const w of workouts) {
    if (!w.finishedAt) continue;
    const wk = weekKey(w.finishedAt);
    countByWeek.set(wk, (countByWeek.get(wk) || 0) + 1);
  }
  const met = (wk) => (countByWeek.get(wk) || 0) >= goal;

  const thisWeek = weekKey(now);
  const thisWeekCount = countByWeek.get(thisWeek) || 0;
  let current = 0;
  let wk = thisWeek;
  if (met(wk)) current++;
  wk = prevWeekKey(wk);
  while (met(wk)) {
    current++;
    wk = prevWeekKey(wk);
  }

  let best = 0;
  const keys = [...countByWeek.keys()].filter(met).sort();
  let run = 0;
  let last = null;
  for (const k of keys) {
    run = last && prevWeekKey(k) === last ? run + 1 : 1;
    best = Math.max(best, run);
    last = k;
  }
  best = Math.max(best, current);

  return { current, best, thisWeekCount, goal, thisWeekMet: thisWeekCount >= goal };
}

// Descanso do exercício em segundos: o escolhido nele (0 = sem descanso) ou o padrão de Ajustes.
export function restSecondsFor(entry, defaultSeconds) {
  return Number.isFinite(entry.rest) ? entry.rest : defaultSeconds;
}

export function formatRest(sec) {
  if (sec <= 0) return 'Sem descanso';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (!m) return `${s} s`;
  return s ? `${m}:${String(s).padStart(2, '0')} min` : `${m} min`;
}

// Dias treinados na semana atual (0 = segunda ... 6 = domingo).
export function trainedWeekdays(workouts, now) {
  const wk = weekKey(now);
  const out = new Set();
  for (const w of workouts) {
    if (!w.finishedAt || weekKey(w.finishedAt) !== wk) continue;
    out.add((new Date(w.finishedAt).getDay() + 6) % 7);
  }
  return out;
}

// Uma linha por treino finalizado que tem o exercício com pelo menos um set feito.
export function exerciseHistory(workouts, exerciseId) {
  const rows = [];
  for (const w of workouts) {
    if (!w.finishedAt) continue;
    for (const e of w.entries) {
      if (e.exerciseId !== exerciseId) continue;
      const done = e.sets.filter(validSet);
      if (!done.length) continue;
      const best = bestSetOf(done);
      rows.push({
        workoutId: w.id,
        date: w.finishedAt,
        maxWeight: best.weight,
        bestReps: best.reps,
        volume: done.reduce((acc, s) => acc + s.weight * s.reps, 0),
        est1rm: done.reduce((acc, s) => Math.max(acc, epley(s.weight, s.reps)), 0),
        sets: e.sets.filter((s) => attempted(s) || (s.warmup && s.done)).map(plainSet),
      });
    }
  }
  rows.sort((a, b) => new Date(a.date) - new Date(b.date));
  return rows;
}

// Sugestão para a primeira série de aquecimento: metade da carga, de meio em meio quilo.
export function warmupWeight(weight) {
  return Math.round(weight) / 2;
}

export function epley(weight, reps) {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function lastSession(workouts, exerciseId) {
  const h = exerciseHistory(workouts, exerciseId);
  return h.length ? h[h.length - 1] : null;
}

// Séries de trabalho da última vez, inclusive se só teve falha (aí não existe lastSession).
export function lastAttempt(workouts, exerciseId) {
  let last = null;
  for (const w of workouts) {
    if (!w.finishedAt || (last && new Date(w.finishedAt) <= new Date(last.date))) continue;
    const sets = w.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter(attempted).map(plainSet));
    if (sets.length) last = { date: w.finishedAt, sets };
  }
  return last;
}

export function bodyweightSummary(entries) {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (!sorted.length) return null;
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const min = sorted.reduce((m, e) => Math.min(m, e.kg), Infinity);
  const max = sorted.reduce((m, e) => Math.max(m, e.kg), -Infinity);
  return { first, last, min, max, change: round1(last.kg - first.kg), sorted };
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

export function formatKg(n) {
  return `${Number.isInteger(n) ? n : n.toFixed(1).replace('.', ',')} kg`;
}

export function formatPr(pr) {
  if (!pr) return '';
  return pr.weight > 0 ? `${formatKg(pr.weight)} × ${pr.reps}` : `${pr.reps} reps`;
}
