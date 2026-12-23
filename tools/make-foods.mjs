// Gera js/foods-data.js. Rodar só quando a base mudar: node tools/make-foods.mjs [pasta com a/TACO.json e usda/*.json]
// TACO: 4ª edição, NEPA/Unicamp, na transcrição de github.com/marcelosanto/tabela_taco, conferida número a número
// com a de github.com/raulfdm/taco-api. USDA: FoodData Central, SR Legacy (domínio público), só para o que a TACO não traz.
// As medidas caseiras são aproximações.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2] || 'D:/app-academia-media/taco';
const taco = JSON.parse(readFileSync(join(src, 'a/TACO.json'), 'utf8'));
const usda = new Map(readdirSync(join(src, 'usda')).flatMap((f) => JSON.parse(readFileSync(join(src, 'usda', f), 'utf8')).foods).map((f) => [f.fdcId, f]));

// Sem valores na TACO (em reavaliação) ou sem calorias (sal).
const SKIP = new Set([450, 457, 458, 516, 517, 591]);
const RENAME = {
  468: 'Requeijão, cremoso', // esta transcrição repete "Maria mole" aqui; os valores e a outra transcrição são de requeijão
  472: 'Cachaça',
  474: 'Cerveja, pilsen',
};
const tidy = (s) =>
  s.trim().replace(/\s+/g, ' ').replace(/ ?,(?=\S)/g, ', ').replace(/\/10minutos/, '').replace('mingnon', 'mignon').replace(/ingüi/g, 'ingui').replace('Geléia', 'Geleia').replace('%de', '% de');

const spoon = (g) => ['colher de sopa', g];
const tea = (g) => ['colher de chá', g];
const unit = (g) => ['unidade', g];
const slice = (g) => ['fatia', g];
const cup200 = ['copo (200 ml)', 200];
const can = ['lata (350 ml)', 350];
// Pelo começo do nome já arrumado. Quem está aqui também aparece primeiro na busca.
const MEASURES = [
  [/^Arroz, (integral|tipo \d), cozido/, spoon(30), ['escumadeira', 90], ['xícara', 160]],
  [/^(Feijão, .*, cozido|Lentilha, cozida)/, ['concha', 90], spoon(20)],
  [/^Aveia/, spoon(15), ['xícara', 80]],
  [/^Biscoito, doce, maisena/, unit(5)],
  [/^Biscoito, doce, recheado/, unit(13)],
  [/^Biscoito, doce, wafer/, unit(8)],
  [/^Biscoito, salgado/, unit(8)],
  [/^Bolo, pronto/, slice(60)],
  [/^(Cereais, milho|Cereal matinal)/, ['xícara', 30]],
  [/^Farinha, láctea/, spoon(10)],
  [/^Macarrão, instantâneo/, ['pacote', 80]],
  [/^Milho, verde, enlatado/, spoon(20)],
  [/^Pão, (aveia|glúten|milho|trigo), forma/, slice(25)],
  [/^Pão, trigo, (francês|sovado)/, unit(50)],
  [/^Pão, de queijo, assado/, ['unidade pequena', 20], ['unidade média', 40]],
  [/^Pipoca/, ['xícara', 11]],
  [/^Batata, doce, cozida/, ['unidade média', 130]],
  [/^Batata, inglesa, cozida/, ['unidade média', 140], spoon(30)],
  [/^Mandioca, cozida/, ['pedaço', 50]],
  [/^(Mandioca, farofa|Farinha, de mandioca)/, spoon(15)],
  [/^Cenoura, c/, spoon(12)],
  [/^Alface/, ['folha', 10]],
  [/^Tomate, (com semente|salada)/, slice(15), ['unidade média', 100]],
  [/^Tomate, (extrato|molho)/, spoon(20)],
  [/^Couve, manteiga, refogada/, spoon(20)],
  [/^Abacate/, spoon(40)],
  [/^Abacaxi, cru/, slice(75)],
  [/^Açaí, polpa/, ['pacote', 100]],
  [/^Banana, nanica/, unit(90)],
  [/^Banana, prata/, unit(75)],
  [/^Banana, maçã/, unit(65)],
  [/^Banana, ouro/, unit(40)],
  [/^Banana, da terra/, unit(100)],
  [/^Goiaba, (branca|vermelha)/, unit(170)],
  [/^Kiwi/, unit(75)],
  [/^Laranja, .*, crua/, unit(140)],
  [/^(Laranja|Tangerina), .*, suco/, cup200],
  [/^Uva, suco/, cup200],
  [/^Maçã/, unit(130)],
  [/^Mamão, Formosa/, slice(170)],
  [/^Mamão, Papaia/, ['meia unidade', 140]],
  [/^Manga, (Haden|Palmer|Tommy)/, ['unidade média', 200]],
  [/^Melancia/, slice(200)],
  [/^Melão/, slice(90)],
  [/^(Mexerica|Tangerina), .*, crua/, unit(135)],
  [/^Morango/, unit(12)],
  [/^Pêra/, unit(120)],
  [/^Pêssego, Aurora/, unit(100)],
  [/^Uva, .*, crua/, ['bago', 8]],
  [/^(Azeite|Óleo)/, spoon(13), tea(4.5)],
  [/^(Manteiga|Margarina)/, tea(5), spoon(14)],
  [/^(Merluza|Pescada|Salmão|Abadejo), .*(assado|grelhado|frit[oa])/, ['filé médio', 120]],
  [/^Atum, conserva/, ['lata escorrida', 120]],
  [/^Sardinha, conserva/, ['lata escorrida', 84]],
  [/^Carne, bovina, acém, moído, cozido/, spoon(25)],
  [/^Carne, bovina, (contra-filé|filé|maminha|miolo|patinho|picanha).*grelhad[oa]/, ['bife médio', 100]],
  [/^Frango, (peito, sem pele, grelhado|filé, à milanesa)/, ['filé médio', 100]],
  [/^Frango, coxa, .*(assada|cozida)/, unit(50)],
  [/^Frango, sobrecoxa, .*assada/, unit(65)],
  [/^Hambúrguer, bovino, (frito|grelhado)/, unit(50)],
  [/^Linguiça, .*(frita|grelhada)/, ['gomo', 60]],
  [/^(Mortadela|Presunto|Apresuntado)/, slice(15)],
  [/^Porco, bisteca, (frita|grelhada)/, unit(100)],
  [/^Iogurte, natural/, ['pote', 170], spoon(20)],
  [/^Iogurte, sabor/, cup200],
  [/^Leite, de vaca, achocolatado/, ['caixinha', 200]],
  [/^Leite, de vaca, .*pó/, spoon(15)],
  [/^Leite, condensado/, spoon(20)],
  [/^Leite, fermentado/, ['frasco', 80]],
  [/^Creme de Leite/, spoon(15)],
  [/^Queijo, (minas|ricota)/, slice(30)],
  [/^Queijo, (mozarela|prato)/, slice(20)],
  [/^Queijo, parmesão/, spoon(10)],
  [/^Queijo, petit/, ['potinho', 45]],
  [/^Requeijão/, spoon(30)],
  [/^Bebida isotônica/, ['garrafa (500 ml)', 500]],
  [/^Café, infusão/, ['xícara (50 ml)', 50], cup200],
  [/^Cachaça/, ['dose (50 ml)', 48]],
  [/^Cerveja/, can, ['garrafa (600 ml)', 600]],
  [/^Chá, /, cup200],
  [/^(Coco, água|Cana, caldo)/, cup200],
  [/^Refrigerante/, can, cup200],
  [/^Ovo, de codorna/, unit(10)],
  [/^Ovo, de galinha, clara/, unit(34)],
  [/^Ovo, de galinha, gema/, unit(17)],
  [/^Ovo, de galinha, inteiro/, unit(50)],
  [/^Achocolatado/, spoon(10)],
  [/^Açúcar/, tea(5), spoon(15)],
  [/^Chocolate/, ['barra pequena', 25]],
  [/^(Mel, de abelha|Doce, de leite)/, spoon(20)],
  [/^Shoyu/, spoon(16)],
  [/^Azeitona/, unit(4)],
  [/^(Maionese|Leite, de coco)/, spoon(15)],
  [/^Estrogonofe/, spoon(30)],
  [/^Feijoada/, ['concha', 150]],
  [/^Amendoim, torrado/, ['punhado', 30]],
  [/^Castanha-de-caju/, unit(2.5)],
  [/^Castanha-do-Brasil/, unit(4)],
  [/^Noz/, unit(5)],
  [/^Paçoca/, unit(20)],
  [/^(Gergelim|Linhaça)/, spoon(10)],
  [/^Soja, extrato solúvel, natural/, cup200],
];
// Outros nomes que se usa no dia a dia.
const ALIASES = [
  [/^Arroz, tipo/, 'branco'],
  [/^Biscoito/, 'bolacha'],
  [/^Macarrão, instantâneo/, 'miojo lamen'],
  [/^Cereal matinal/, 'sucrilhos'],
  [/^Pão, .*forma/, 'pão de forma'],
  [/^Pão, trigo, francês/, 'pãozinho cacetinho'],
  [/^Batata, baroa/, 'mandioquinha'],
  [/^(Mandioca|Bolo, pronto, aipim)/, 'aipim macaxeira'],
  [/^Abóbora/, 'jerimum kabotia'],
  [/^(Mexerica|Tangerina)/, 'mexerica tangerina bergamota poncan'],
  [/moído/, 'carne moída'],
  [/^Carne, bovina.*grelhad/, 'bife'],
  [/^Carne, bovina, (charque|seca)/, 'carne seca charque'],
  [/^Frango, peito/, 'filé de frango'],
  [/^Queijo, mozarela/, 'mussarela muçarela'],
  [/^Requeijão/, 'queijo'],
  [/^Queijo, petit/, 'danoninho'],
  [/^Leite, fermentado/, 'yakult'],
  [/^Bebida isotônica/, 'gatorade'],
  [/^Cachaça/, 'pinga aguardente'],
  [/^Refrigerante, tipo cola/, 'coca-cola pepsi'],
  [/^Achocolatado/, 'nescau toddy'],
  [/^Castanha-do-Brasil/, 'castanha do pará'],
  [/^Soja, extrato/, 'leite de soja'],
  [/^Linguiça/, 'calabresa toscana'],
];
const USDA = [
  [168928, 'Macarrão, cozido', 'massa espaguete', ['pegador', 100], spoon(30)],
  [173757, 'Grão-de-bico, cozido', '', spoon(25)],
  [168917, 'Quinoa, cozida', '', spoon(20)],
  [172217, 'Leite, integral', '', cup200],
  [172205, 'Leite, semidesnatado', '', cup200],
  [173432, 'Leite, desnatado', '', cup200],
  [171304, 'Iogurte, grego, natural, integral', '', ['pote', 100], spoon(30)],
  [170894, 'Iogurte, grego, natural, zero gordura', '', ['pote', 100], spoon(30)],
  [172182, 'Queijo, cottage', '', spoon(30)],
  [173180, 'Whey protein, genérico', 'suplemento proteína', ['dosador', 30]],
  [172470, 'Pasta de amendoim, integral', 'manteiga creme de amendoim', spoon(16)],
  [175177, 'Tilápia, filé, grelhado', 'peixe', ['filé médio', 120]],
  [173292, 'Pizza, mussarela', 'muçarela queijo', slice(107)],
  [170691, 'Cheeseburger, simples', 'hambúrguer lanche sanduíche x-burger', unit(120)],
  [173190, 'Vinho, tinto', '', ['taça (150 ml)', 150]],
];

// Os mais comuns de cada tipo: primeiros da busca.
const STAPLES = new Set([
  'Arroz, tipo 1, cozido', 'Arroz, integral, cozido', 'Feijão, carioca, cozido', 'Feijão, preto, cozido', 'Macarrão, cozido', 'Aveia, flocos, crua',
  'Pão, trigo, francês', 'Pão, trigo, forma, integral', 'Batata, inglesa, cozida', 'Batata, doce, cozida', 'Mandioca, cozida',
  'Ovo, de galinha, inteiro, cozido', 'Ovo, de galinha, inteiro, frito', 'Frango, peito, sem pele, grelhado', 'Frango, sobrecoxa, sem pele, assada',
  'Carne, bovina, patinho, sem gordura, grelhado', 'Carne, bovina, miolo de alcatra, sem gordura, grelhado', 'Carne, bovina, acém, moído, cozido',
  'Leite, integral', 'Leite, desnatado', 'Leite, semidesnatado', 'Iogurte, natural', 'Queijo, mozarela', 'Queijo, prato', 'Queijo, minas, frescal',
  'Banana, prata, crua', 'Banana, nanica, crua', 'Maçã, Fuji, com casca, crua', 'Laranja, pêra, crua', 'Laranja, pêra, suco', 'Mamão, Papaia, cru',
  'Alface, crespa, crua', 'Tomate, com semente, cru', 'Azeite, de oliva, extra virgem', 'Óleo, de soja', 'Manteiga, com sal', 'Açúcar, refinado', 'Café, infusão 10%',
]);

const value = (v) => {
  const n = Number.parseFloat(v); // "Tr" (traços), "NA" e vazio valem zero
  return Number.isFinite(n) ? Math.max(0, Math.round(n * 10) / 10) : 0;
};
const row = (id, name, nutrients, alias, measures) => [id, name, ...nutrients.map((v, i) => (i ? value(v) : Math.round(value(v)))), alias, measures, ...(STAPLES.has(name) ? [1] : [])];
const used = new Set();
const find = (table, name) => table.filter((r) => r[0].test(name) && used.add(r[0]));

const foods = taco
  .filter((f) => !SKIP.has(f.id))
  .map((f) => {
    if (!Number.isFinite(f.energy_kcal)) throw new Error(`Sem calorias: ${f.id} ${f.description}`);
    const name = RENAME[f.id] || tidy(f.description);
    const alias = find(ALIASES, name).map((r) => r[1]).join(' ');
    const [measures] = find(MEASURES, name);
    return row(`t${f.id}`, name, [f.energy_kcal, f.protein_g, f.carbohydrate_g, f.lipid_g], alias, measures ? measures.slice(1) : []);
  });
const unused = [...MEASURES, ...ALIASES].filter((r) => !used.has(r[0]));
if (unused.length) throw new Error(`Regra que não achou alimento: ${unused.map((r) => r[0])}`);
for (const [key, name, alias, ...measures] of USDA) {
  const f = usda.get(key);
  if (!f) throw new Error(`Não achei na USDA: ${name}`);
  const n = Object.fromEntries(f.foodNutrients.map((x) => [x.nutrientNumber, x.value]));
  foods.push(row(`u${f.fdcId}`, name, [n[208], n[203], n[205], n[204]], alias, measures));
}
const names = foods.map((f) => f[1]);
const twice = names.filter((n, i) => names.indexOf(n) !== i);
if (twice.length) throw new Error(`Nome repetido: ${twice}`);
const lost = [...STAPLES].filter((n) => !names.includes(n));
if (lost.length) throw new Error(`Básico que não existe na base: ${lost.join(' | ')}`);

writeFileSync(
  new URL('../js/foods-data.js', import.meta.url),
  `// Gerado por tools/make-foods.mjs. Valores por 100 g.\n// [id, nome, kcal, proteína, carboidrato, gordura, outros nomes, medidas [nome, gramas], 1 = básico]\nexport const ROWS = [\n${foods.map((f) => JSON.stringify(f)).join(',\n')},\n];\n`,
);
console.log(`${foods.length} alimentos, ${foods.filter((f) => f[7].length).length} com medida caseira (${dirname(fileURLToPath(import.meta.url))})`);
