import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CATALOG, groupById, GROUPS } from '../js/catalog.js';
import { EXERCISE_MUSCLES } from '../js/muscles.js';
import { mediaFor } from '../js/media.js';

test('acervo: sem repetidos, com grupo, músculos e vídeo existente', () => {
  assert.equal(new Set(CATALOG.map((e) => e.id)).size, CATALOG.length);
  assert.equal(new Set(CATALOG.map((e) => e.name.toLowerCase())).size, CATALOG.length);
  for (const e of CATALOG) {
    assert.ok(GROUPS.includes(groupById(e.group)), e.id);
    assert.ok(EXERCISE_MUSCLES[e.id], `sem músculos: ${e.id}`);
    const { video } = mediaFor(e.id);
    if (video) assert.ok(existsSync(new URL(`../${video}`, import.meta.url)), `falta ${video}`);
  }
});
