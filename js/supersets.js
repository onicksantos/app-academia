// Bisets (e trisets): exercícios vizinhos na lista com o mesmo `ss` são feitos um seguido do outro.
// Lógica pura; serve tanto para os itens da rotina quanto para os exercícios do treino em andamento.

// Blocos na ordem da lista, com a posição original de cada item. Bloco de 1 = exercício normal.
export function blocksOf(list) {
  const blocks = [];
  list.forEach((item, index) => {
    const last = blocks[blocks.length - 1];
    if (last && item.ss && last[0].item.ss === item.ss) last.push({ item, index });
    else blocks.push([{ item, index }]);
  });
  return blocks;
}

export function blockAt(list, index) {
  return blocksOf(list).find((b) => b.some((x) => x.index === index)) || [];
}

export function blockName(size) {
  return size === 2 ? 'Biset' : size === 3 ? 'Triset' : 'Série gigante';
}

// Quem ficou sozinho deixa de ser biset.
export function dropSingles(list) {
  for (const b of blocksOf(list)) if (b.length === 1) delete b[0].item.ss;
}

// Junta o bloco que tem `index` com o bloco logo abaixo. O descanso passa a ser um só: o do primeiro.
export function joinWithNext(list, index, newId) {
  const blocks = blocksOf(list);
  const i = blocks.findIndex((b) => b.some((x) => x.index === index));
  if (i < 0 || !blocks[i + 1]) return [];
  const joined = [...blocks[i], ...blocks[i + 1]].map((x) => x.item);
  const { rest } = joined[0];
  for (const item of joined) {
    item.ss = newId;
    delete item.from;
    if (rest === undefined) delete item.rest;
    else item.rest = rest;
  }
  return joined;
}

export function splitBlock(list, index) {
  for (const { item } of blockAt(list, index)) {
    delete item.ss;
    delete item.from;
  }
}

// Dentro do biset troca a ordem; na borda, o bloco inteiro passa pelo vizinho.
export function moveInList(list, index, dir) {
  const blocks = blocksOf(list);
  const bi = blocks.findIndex((b) => b.some((x) => x.index === index));
  if (bi < 0) return;
  const block = blocks[bi];
  const pos = block.findIndex((x) => x.index === index);
  if (block[pos + dir]) {
    [block[pos], block[pos + dir]] = [block[pos + dir], block[pos]];
  } else if (blocks[bi + dir]) {
    [blocks[bi], blocks[bi + dir]] = [blocks[bi + dir], blocks[bi]];
  }
  list.splice(0, list.length, ...blocks.flat().map((x) => x.item));
}

export const isPending = (set) => !!set && !set.done && !set.failed;

// Voltas do bloco na ordem de fazer: primeiro as de aquecimento, depois as séries de trabalho.
// `cells` aponta a série de cada exercício naquela volta (`k` = posição no bloco, `index` = na lista).
// Quem entrou no lugar de outro no meio do biset (`from`) começa na volta em que o anterior parou.
export function roundsOf(block) {
  const rounds = [];
  for (const warmup of [true, false]) {
    const cols = block.map(({ item }) => item.sets.map((_, si) => si).filter((si) => !!item.sets[si].warmup === warmup));
    const start = block.map(({ item }) => (!warmup && block.length > 1 && item.from) || 0);
    const count = Math.max(...cols.map((c, k) => c.length + start[k]));
    for (let n = 0; n < count; n++) {
      const cells = block.map(({ index }, k) => ({ index, k, si: cols[k][n - start[k]] })).filter((c) => c.si !== undefined);
      rounds.push({ warmup, n, cells });
    }
  }
  return rounds;
}

// Depois de fazer a série `si` do exercício `ei`: qual exercício do biset vem agora, na mesma volta.
// null = a volta acabou (ou não é biset), então é hora do descanso.
export function nextInRound(entries, ei, si) {
  const { cells } = roundsOf(blockAt(entries, ei)).find((r) => r.cells.some((c) => c.index === ei && c.si === si));
  const pos = cells.findIndex((c) => c.index === ei);
  const next = [...cells.slice(pos + 1), ...cells.slice(0, pos)].find((c) => isPending(entries[c.index].sets[c.si]));
  return next ? next.index : null;
}

// Troca o exercício no meio do treino. O novo fica com as séries que faltavam (`fresh` monta cada uma);
// as já marcadas continuam no exercício antigo, que vai para antes do bloco. Devolve quantas ficaram lá,
// ou null se não sobrou série para fazer.
export function swapExercise(entries, index, exerciseId, fresh) {
  const old = entries[index];
  const left = old.sets.filter((s) => isPending(s) && !s.warmup).length;
  if (!left) return null;
  const marked = old.sets.filter((s) => !isPending(s));
  const kept = marked.filter((s) => !s.warmup).length;
  // só aqueceu: não há série para guardar, e o aquecimento vale para o exercício novo
  const sets = (kept ? old.sets.filter(isPending) : old.sets).map((s) => (isPending(s) ? fresh(s) : s));
  const next = { exerciseId, sets };
  for (const key of ['rest', 'ss', 'from']) if (old[key] !== undefined) next[key] = old[key];
  entries[index] = next;
  if (!kept) return 0;
  const block = blockAt(entries, index);
  if (block.length > 1) next.from = (old.from || 0) + kept;
  const before = { ...old, sets: marked, moved: (old.moved || 0) + left };
  delete before.ss;
  delete before.from;
  entries.splice(block[0].index, 0, before);
  return kept;
}
