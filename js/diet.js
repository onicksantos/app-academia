// Contas da dieta: meta diária, refeições e médias. Sem tela e sem relógio próprio, para dar para testar.
import { dateKey, parseDateKey } from './stats.js';

export const MEALS = [
  { id: 'cafe', name: 'Café da manhã' },
  { id: 'almoco', name: 'Almoço' },
  { id: 'lanche', name: 'Lanche' },
  { id: 'jantar', name: 'Jantar' },
];
// Fatores usuais sobre o metabolismo basal, já contando os treinos.
export const ACTIVITIES = [
  { id: 'leve', name: 'Sentado quase o dia todo, sem treino', factor: 1.2 },
  { id: 'pouco', name: 'Treino 1 a 3 vezes por semana', factor: 1.375 },
  { id: 'medio', name: 'Treino 4 a 5 vezes por semana', factor: 1.55 },
  { id: 'muito', name: 'Treino 6 a 7 vezes ou trabalho pesado', factor: 1.725 },
];
export const GOALS = [
  { id: 'perder', name: 'Perder gordura', factor: 0.8, protein: 2 },
  // Déficit pequeno com proteína alta: o corpo usa gordura e ainda tem com o que construir músculo.
  { id: 'recompor', name: 'Recompor (gordura e músculo)', factor: 0.9, protein: 2.2 },
  { id: 'manter', name: 'Manter o peso', factor: 1, protein: 1.8 },
  { id: 'ganhar', name: 'Ganhar massa', factor: 1.1, protein: 1.8 },
];
export const LIMITS = { age: [14, 100], height: [120, 230], kcal: [1000, 7000], grams: [0.1, 5000], water: [10, 3000], waterGoal: [500, 8000] };
const byId = (list, id) => list.find((x) => x.id === id);
const within = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

export function validProfile(p) {
  return !!p && ['m', 'f'].includes(p.sex) && Number.isInteger(p.born) && within(p.height, LIMITS.height) && !!byId(ACTIVITIES, p.activity) && !!byId(GOALS, p.goal);
}

// Mifflin-St Jeor. A meta nunca fica abaixo do metabolismo basal, e menor de 18 anos não recebe meta abaixo do gasto.
export function suggestTargets(profile, kg, year) {
  if (!validProfile(profile) || !(kg > 0)) return null;
  const age = year - profile.born;
  const goal = byId(GOALS, profile.goal);
  const factor = age < 18 ? Math.max(1, goal.factor) : goal.factor;
  const basal = 10 * kg + 6.25 * profile.height - 5 * age + (profile.sex === 'm' ? 5 : -161);
  const spend = basal * byId(ACTIVITIES, profile.activity).factor;
  const kcal = Math.round(Math.max(basal, spend * factor) / 10) * 10;
  // Proteína pelo peso, até 35% das calorias; gordura 25%; o resto é carboidrato.
  const p = Math.round(Math.min(goal.protein * kg, (kcal * 0.35) / 4));
  const f = Math.round((kcal * 0.25) / 9);
  return { kcal, p, c: Math.round((kcal - p * 4 - f * 9) / 4), f, basal: Math.round(basal), spend: Math.round(spend) };
}

export const targetsOf = (diet, kg, year) => diet.manual || suggestTargets(diet.profile, kg, year);

// Água: 35 ml por kg, a conta de uso comum, ou 2 litros enquanto não há peso registrado.
export const suggestWater = (kg) => (kg > 0 ? Math.round((kg * 35) / 100) * 100 : 2000);
export const waterGoalOf = (diet, kg) => diet.waterGoal || suggestWater(kg);
export const waterOf = (diet, day) => (diet.water[day] || []).reduce((sum, ml) => sum + ml, 0);

const round1 = (n) => Math.round(n * 10) / 10;

export function nutrientsFor(food, grams) {
  const x = grams / 100;
  return { kcal: Math.round(food.kcal * x), p: round1(food.p * x), c: round1(food.c * x), f: round1(food.f * x) };
}

// O registro guarda nome e valores: mudar ou apagar o alimento depois não altera o histórico.
// measure = { label, g } ou null (gramas). qty é a quantidade nessa medida.
export function makeItem(food, meal, qty, measure) {
  const g = round1(qty * (measure ? measure.g : 1));
  return { meal, food: food.id, name: food.name, qty, measure: measure ? measure.label : '', g, ...nutrientsFor(food, g) };
}

// Alimento de um registro cujo cadastro já não existe.
export const foodFromItem = (it) => ({
  id: it.food,
  name: it.name,
  measures: it.measure ? [{ label: it.measure, g: it.g / it.qty }] : [],
  ...Object.fromEntries(['kcal', 'p', 'c', 'f'].map((k) => [k, (it[k] / it.g) * 100])),
});

export function totals(items) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const it of items) for (const k in t) t[k] += it[k];
  return { kcal: Math.round(t.kcal), p: round1(t.p), c: round1(t.c), f: round1(t.f) };
}

export function shiftDay(key, days) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

// Dia atípico: sem meta, sem cobrança do plano e fora das médias. O que for anotado continua no diário.
export const isFreeDay = (diet, day) => diet.free.includes(day);

// Itens do plano que ainda não foram marcados no dia. O plano não vale para dias antes de o item existir.
export function pendingPlan(diet, day) {
  if (isFreeDay(diet, day)) return [];
  const done = new Set((diet.log[day] || []).map((it) => it.plan).filter(Boolean));
  return diet.plan.filter((it) => it.since <= day && !done.has(it.id));
}

// Últimos alimentos usados, cada um com a última quantidade.
export function recentItems(log, limit = 20) {
  const seen = new Map();
  for (const day of Object.keys(log).sort().reverse()) {
    for (const it of [...log[day]].reverse()) {
      if (!seen.has(it.food)) seen.set(it.food, it);
      if (seen.size >= limit) return [...seen.values()];
    }
  }
  return [...seen.values()];
}

// Dias com registro no período, sem os atípicos e sem o dia de hoje, que ainda não acabou.
export function dailySeries({ log, free }, today, days) {
  const from = shiftDay(today, -days);
  return Object.keys(log)
    .filter((d) => d >= from && d < today && log[d].length && !free.includes(d))
    .sort()
    .map((day) => ({ day, ...totals(log[day]) }));
}

export function averages(series) {
  if (!series.length) return null;
  const t = totals(series);
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v / series.length)]));
}

// O que vem do rótulo é por porção; o app guarda por 100 g. Devolve { food } ou { error }.
// code = código de barras, quando o alimento veio do leitor.
export function foodFromLabel({ id, name, portion, label, kcal, p, c, f, code }) {
  if (!name) return { error: 'Dê um nome ao alimento' };
  if (!within(portion, LIMITS.grams)) return { error: 'Coloque quantos gramas tem a porção' };
  if (!(kcal >= 0 && kcal <= portion * 9.5)) return { error: 'Confira as calorias da porção' };
  if ([p, c, f].some((v) => !(v >= 0)) || p + c + f > portion * 1.05) return { error: 'Proteína, carboidrato e gordura passam do peso da porção' };
  const per = 100 / portion;
  return { food: { id, name, custom: true, kcal: kcal * per, p: p * per, c: c * per, f: f * per, measures: [{ label: label || 'porção', g: portion }], ...(code ? { code } : {}) } };
}

// Calorias bem longe do que os nutrientes somam costumam ser erro de digitação (álcool é a exceção).
export function labelLooksOff({ kcal, p, c, f }) {
  const sum = 4 * p + 4 * c + 9 * f;
  return sum > 0 && Math.abs(sum - kcal) > Math.max(25, kcal * 0.3);
}

// ---------- leitura do que está salvo ----------
export const emptyDiet = () => ({ profile: null, manual: null, foods: [], meals: [], plan: [], log: {}, free: [], water: {}, waterGoal: null });

const arr = (v) => (Array.isArray(v) ? v : []);
const nums = (o, keys) => keys.every((k) => Number.isFinite(o[k]) && o[k] >= 0);
const validItem = (it) => !!it && nums(it, ['g', 'qty', 'kcal', 'p', 'c', 'f']) && it.g > 0 && it.qty > 0 && typeof it.name === 'string' && typeof it.food === 'string' && !!byId(MEALS, it.meal);
const validDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day);
const validFood = (f) => !!f && typeof f.id === 'string' && typeof f.name === 'string' && nums(f, ['kcal', 'p', 'c', 'f']) && arr(f.measures).every((m) => m && m.g > 0);

export function normalizeDiet(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const log = {};
  for (const [day, items] of Object.entries(d.log && typeof d.log === 'object' ? d.log : {})) {
    const ok = arr(items).filter(validItem);
    if (validDay(day) && ok.length) log[day] = ok;
  }
  const water = {};
  for (const [day, list] of Object.entries(d.water && typeof d.water === 'object' ? d.water : {})) {
    const ok = arr(list).filter((ml) => within(ml, LIMITS.water));
    if (validDay(day) && ok.length) water[day] = ok;
  }
  return {
    profile: validProfile(d.profile) ? d.profile : null,
    manual: d.manual && nums(d.manual, ['kcal', 'p', 'c', 'f']) && d.manual.kcal > 0 ? d.manual : null,
    foods: arr(d.foods).filter(validFood).map((f) => ({ ...f, measures: arr(f.measures) })),
    meals: arr(d.meals).filter((m) => m && typeof m.name === 'string' && arr(m.items).length && m.items.every(validItem)),
    plan: arr(d.plan).filter((it) => validItem(it) && typeof it.since === 'string'),
    log,
    free: [...new Set(arr(d.free).filter(validDay))],
    water,
    waterGoal: within(d.waterGoal, LIMITS.waterGoal) ? d.waterGoal : null,
  };
}
