// Base de alimentos (TACO, itens da USDA e pratos estimados pelos ingredientes) e a busca. Valores sempre por 100 g.
import { ROWS } from './foods-data.js';

const plain = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'a', 'o', 'ao', 'em', 'no', 'na']);
// Palavras sem acento e sem plural, para "ovos" achar "ovo" e "feijões" achar "feijão".
const words = (s) =>
  plain(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && /[oa]es$/.test(w) ? `${w.slice(0, -3)}ao` : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));

const indexed = (food, alias = '', staple = 0) => {
  const name = words(food.name);
  return { food, name, staple, all: [...name, ...words(alias)] };
};

const BASE = ROWS.map(([id, name, kcal, p, c, f, alias, measures, staple]) => indexed({ id, name, kcal, p, c, f, measures: measures.map(([label, g]) => ({ label, g })) }, alias, staple));
const BY_ID = new Map(BASE.map((x) => [x.food.id, x.food]));

export const baseFood = (id) => BY_ID.get(id) || null;
export const BASE_COUNT = BASE.length;

const FRUIT = /^t(16[3-9]|1[7-9]\d|2[0-4]\d|25[0-8])$/; // frutas da TACO: cru é o jeito normal de comer

// Todas as palavras precisam aparecer (pelo começo), em qualquer ordem. Vêm antes: os alimentos do usuário,
// a palavra inteira ("maçã" não é "macarrão"), quem começa por ela, os básicos, os que têm medida caseira e o que
// já está pronto para comer.
export function searchFoods(q, custom = []) {
  const terms = words(q);
  if (!terms.length) return [];
  const has = (list, t) => list.some((w) => w.startsWith(t));
  const score = ({ food, name, staple, all }) =>
    (food.custom ? 0 : 64) +
    (terms.every((t) => all.includes(t)) ? 0 : 20) +
    (name[0] === terms[0] ? 0 : 9) +
    (staple ? 0 : 8) +
    (food.measures.length ? 0 : 4) +
    (name[0]?.startsWith(terms[0]) ? 0 : 2) +
    (terms.every((t) => has(name, t)) ? 0 : 1) +
    (!FRUIT.test(food.id) && name.some((w) => w === 'cru' || w === 'crua') ? 1 : 0) +
    name.length / 100;
  return [...custom.map((f) => indexed(f)), ...BASE]
    .filter((x) => terms.every((t) => has(x.all, t)))
    .map((x) => [score(x), x.food])
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1]);
}
