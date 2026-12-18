// Estado do app salvo no localStorage do aparelho, com backup em JSON.
import { CATALOG } from './catalog.js';

const KEY = 'academia.v1';

export const DEFAULT_SETTINGS = { weeklyGoal: 3, medalDays: 7, restSeconds: 90 };

function emptyState() {
  return {
    version: 1,
    customExercises: [],
    routines: [],
    workouts: [],
    activeWorkout: null,
    bodyweights: [],
    medals: [],
    exerciseVideos: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    version: 1,
    customExercises: arr(raw.customExercises),
    routines: arr(raw.routines),
    workouts: arr(raw.workouts),
    activeWorkout: raw.activeWorkout && typeof raw.activeWorkout === 'object' ? raw.activeWorkout : null,
    bodyweights: arr(raw.bodyweights),
    medals: arr(raw.medals),
    exerciseVideos: raw.exerciseVideos && typeof raw.exerciseVideos === 'object' && !Array.isArray(raw.exerciseVideos) ? raw.exerciseVideos : {},
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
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
