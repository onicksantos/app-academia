// Estado do app salvo no localStorage do aparelho, com backup em JSON.
import { CATALOG } from './catalog.js';
import { DEFAULT_ACCENT, DEFAULT_BG, isHex } from './theme.js';
import { DEFAULT_SOUND, isSound } from './sounds.js';
import { emptyDiet, normalizeDiet } from './diet.js';

const KEY = 'academia.v1';

export const DEFAULT_SETTINGS = { weeklyGoal: 5, medalDays: 7, restSeconds: 90, accent: DEFAULT_ACCENT, bg: DEFAULT_BG, restSound: DEFAULT_SOUND, volume: 80, dynamicLoad: true };

const VERSION = 2;

function emptyState() {
  return {
    version: VERSION,
    customExercises: [],
    routines: [],
    workouts: [],
    activeWorkout: null,
    bodyweights: [],
    medals: [],
    exerciseVideos: {},
    diet: emptyDiet(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const arr = (v) => (Array.isArray(v) ? v : []);
  const settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
  // v2: a semana de streak passou a valer com 5 treinos; troca a meta antiga já salva no aparelho.
  if (!(raw.version >= 2)) settings.weeklyGoal = DEFAULT_SETTINGS.weeklyGoal;
  settings.dynamicLoad = settings.dynamicLoad !== false;
  if (!isHex(settings.accent)) settings.accent = DEFAULT_ACCENT;
  if (!isHex(settings.bg)) settings.bg = DEFAULT_BG;
  if (!isSound(settings.restSound)) settings.restSound = DEFAULT_SOUND;
  if (!(settings.volume >= 0 && settings.volume <= 100)) settings.volume = DEFAULT_SETTINGS.volume;
  return {
    version: VERSION,
    customExercises: arr(raw.customExercises),
    routines: arr(raw.routines),
    workouts: arr(raw.workouts),
    activeWorkout: raw.activeWorkout && typeof raw.activeWorkout === 'object' ? raw.activeWorkout : null,
    bodyweights: arr(raw.bodyweights),
    medals: arr(raw.medals),
    exerciseVideos: raw.exerciseVideos && typeof raw.exerciseVideos === 'object' && !Array.isArray(raw.exerciseVideos) ? raw.exerciseVideos : {},
    diet: normalizeDiet(raw.diet),
    settings,
  };
}

export const state = load();

function load() {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return emptyState();
  }
}

export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function allExercises() {
  return [...CATALOG, ...state.customExercises];
}

export function exerciseById(id) {
  return allExercises().find((e) => e.id === id) || { id, name: 'Exercício removido', group: 'cardio', equipment: '', custom: true };
}

export function exportJson() {
  return JSON.stringify({ app: 'academia', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function importJson(text) {
  const parsed = JSON.parse(text);
  const data = parsed && parsed.app === 'academia' ? parsed.data : parsed;
  if (!data || !Array.isArray(data.workouts) || !Array.isArray(data.routines)) {
    throw new Error('Arquivo não parece um backup deste app.');
  }
  const next = normalize(data);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
  save();
}

export function resetAll() {
  const next = emptyState();
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
  save();
}
