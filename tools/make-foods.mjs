// Gera js/foods-data.js. Rodar só quando a base mudar: node tools/make-foods.mjs [pasta com a/TACO.json, usda/*.json e sr/indice.json]
// TACO: 4ª edição, NEPA/Unicamp, na transcrição de github.com/marcelosanto/tabela_taco, conferida número a número
// com a de github.com/raulfdm/taco-api. USDA: FoodData Central, SR Legacy (domínio público), só para o que a TACO não traz.
// sr/indice.json: { V: { fdcId: { 208: kcal, 203: proteína, 205: carboidrato, 204: gordura } } } com o SR Legacy inteiro.
// As medidas caseiras são aproximações.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = process.argv[2] || 'D:/app-academia-media/taco';
const taco = JSON.parse(readFileSync(join(src, 'a/TACO.json'), 'utf8'));
const usda = new Map(readdirSync(join(src, 'usda')).flatMap((f) => JSON.parse(readFileSync(join(src, 'usda', f), 'utf8')).foods).map((f) => [f.fdcId, f]));
const legacy = JSON.parse(readFileSync(join(src, 'sr/indice.json'), 'utf8')).V;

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
  [/^Ameixa, crua/, unit(50)],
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
  [/^Linguiça/, 'churrasco'],
  [/^Linguiça, porco/, 'toscana'],
  [/^Chocolate, ao leite$/, 'bombom'],
  [/^Carne, bovina/, 'bovino boi'],
  [/^Carne, bovina, (charque|seca)/, 'carne de sol jabá'],
  [/^Carne, bovina, (acém|músculo|lagarto|coxão|paleta).*cozid/, 'carne de panela ensopada desfiada'],
  [/^Carne, bovina, (picanha|maminha|costela|contra-filé).*(grelhad|assad)/, 'churrasco'],
  [/^Carne, bovina, miolo de alcatra, .*grelhado/, 'churrasco espetinho'],
  [/^Carne, bovina, contra-filé, à milanesa/, 'bife empanado'],
  [/^Frango, coração, grelhado/, 'churrasco espetinho'],
  [/^Frango, peito, sem pele, cozido/, 'desfiado'],
  [/^Frango, filé, à milanesa/, 'empanado'],
  [/^Frango, inteiro.*assado/, 'galeto'],
  [/^Porco/, 'carne suína suíno'],
  [/^Porco, costela/, 'costelinha'],
  [/^Toucinho, frito/, 'torresmo pururuca'],
  [/^Quibe, /, 'kibe'],
  [/^Estrogonofe/, 'strogonoff strogonofe'],
  [/^Shoyu/, 'molho de soja'],
  [/^Noz/, 'nozes'],
  [/^Bebida isotônica/, 'isotônico powerade'],
  [/^Biscoito, salgado, cream cracker/, 'água e sal'],
  [/^Queijo, pasteurizado/, 'polenguinho processado'],
  [/^Capuccino/, 'cappuccino'],
  [/^Polenta/, 'angu'],
  [/^Tapioca/, 'beiju'],
  [/^Goiaba, doce/, 'goiabada'],
  [/^Salmão, .*cru$/, 'sashimi'],
  [/^Iogurte/, 'yogurt'],
];
const WING = 'drumet drumete tulipa meio da asa';
const wing = [['coxinha da asa', 25], ['meio da asa', 18], ['asa inteira', 43]];
const USDA = [
  [168928, 'Macarrão, cozido', 'massa espaguete', ['pegador', 100], spoon(30)],
  [173757, 'Grão-de-bico, cozido', '', spoon(25)],
  [168917, 'Quinoa, cozida', '', spoon(20)],
  [172217, 'Leite, integral', 'sem zero lactose', cup200],
  [172205, 'Leite, semidesnatado', 'sem zero lactose', cup200],
  [173432, 'Leite, desnatado', 'sem zero lactose', cup200],
  [171304, 'Iogurte, grego, natural, integral', '', ['pote', 100], spoon(30)],
  [170894, 'Iogurte, grego, natural, zero gordura', 'proteico', ['pote', 100], spoon(30)],
  [172182, 'Queijo, cottage', '', spoon(30)],
  [173180, 'Whey protein, genérico', 'suplemento proteína', ['dosador', 30]],
  [172470, 'Pasta de amendoim, integral', 'manteiga creme de amendoim', spoon(16)],
  [175177, 'Tilápia, filé, grelhado', 'peixe', ['filé médio', 120]],
  [173292, 'Pizza, mussarela', 'muçarela queijo', slice(107)],
  [170691, 'Cheeseburger, simples', 'hambúrguer lanche sanduíche x-burger x-burguer xburguer', unit(120)],
  [173190, 'Vinho, tinto', '', ['taça (150 ml)', 150]],
  // Aves. A USDA não separa a coxinha da asa: o valor é o da asa, só a parte que se come.
  [173630, 'Frango, asa ou coxinha da asa, com pele, assada', WING, ...wing],
  [173629, 'Frango, asa ou coxinha da asa, com pele, frita', `${WING} passarinho`, ...wing],
  [173631, 'Frango, asa ou coxinha da asa, com pele, cozida', WING, ...wing],
  [172392, 'Frango, asa ou coxinha da asa, sem pele, assada', WING, ['coxinha da asa', 20], ['meio da asa', 14]],
  [171449, 'Frango, frito, com pele', 'à passarinho', ['pedaço', 60]],
  [170718, 'Frango, empanado, frito', 'crocante tirinhas isca', ['pedaço', 40]],
  [172112, 'Nuggets de frango', 'empanado', unit(17)],
  [171513, 'Hambúrguer, de frango, empanado', '', unit(80)],
  [171457, 'Frango, moela, cozida', '', spoon(25)],
  [171061, 'Frango, fígado, cozido', '', unit(40)],
  [171506, 'Peru, moído, cozido', '', spoon(25)],
  [174572, 'Peito de peru, fatiado', 'blanquet frios', slice(15)],
  [172411, 'Pato, sem pele, assado', '', ['porção', 100]],
  // Carnes, frios e ovos
  [174028, 'Carne moída, magra (5% gordura), refogada', 'bovina patinho', spoon(25)],
  [168250, 'Porco, filé mignon, assado', 'carne suína lombinho', ['porção', 100]],
  [167812, 'Porco, panceta, crua', 'barriga', ['porção', 100]],
  [168322, 'Bacon, frito', '', slice(8)],
  [172968, 'Salsicha', 'vina', unit(50)],
  [171624, 'Salsicha, de frango', '', unit(50)],
  [174584, 'Linguiça, calabresa, defumada', 'porco', slice(10)],
  [172548, 'Cordeiro, pernil, assado', 'carneiro', ['porção', 100]],
  [172187, 'Ovo, mexido', 'ovos mexidos', unit(60)],
  [172186, 'Ovo, pochê', 'poché', unit(50)],
  [172204, 'Albumina', 'suplemento clara de ovo em pó proteína', spoon(10)],
  // Peixes e frutos do mar
  [173709, 'Atum, conserva em água', 'light lata', ['lata escorrida', 120]],
  [172006, 'Atum, fresco, grelhado', '', ['filé médio', 120]],
  [173718, 'Truta, assada', 'peixe', ['filé médio', 120]],
  [173694, 'Robalo, assado', 'peixe', ['filé médio', 120]],
  [171985, 'Salmão, defumado', '', slice(20)],
  [174249, 'Polvo, cozido', '', ['porção', 100]],
  [171982, 'Lula, frita', 'anéis', ['porção', 100]],
  [174223, 'Lula, crua', ''],
  [174217, 'Mexilhão, cozido', 'marisco', ['porção', 100]],
  [174203, 'Kani', 'kani kama caranguejo surimi', unit(16)],
  // Arroz, massas, grãos e pães
  [169708, 'Arroz, parboilizado, cozido', 'branco', spoon(30), ['escumadeira', 90], ['xícara', 160]],
  [175203, 'Feijão, branco, cozido', '', ['concha', 90], spoon(20)],
  [168910, 'Macarrão, integral, cozido', 'massa espaguete', ['pegador', 100], spoon(30)],
  [169700, 'Cuscuz, marroquino, cozido', 'couscous', spoon(25)],
  [174275, 'Proteína de soja, texturizada, seca', 'pts carne de soja', spoon(10)], // PTS é a farinha de soja desengordurada, extrusada
  [168411, 'Edamame, cozido', 'soja verde', spoon(20)],
  [170420, 'Ervilha, fresca, cozida', '', spoon(20)],
  [174289, 'Homus', 'hummus pasta de grão de bico', spoon(20)],
  [171646, 'Granola, caseira', '', spoon(12), ['xícara', 100]],
  [169741, 'Aveia, farinha', '', spoon(10)],
  [168872, 'Aveia, farelo', '', spoon(10)],
  [169722, 'Trigo, farelo', '', spoon(5)],
  [170554, 'Chia, semente', '', spoon(12)],
  [174924, 'Pão, de forma, branco', 'trigo', slice(25)],
  [172796, 'Pão, de hambúrguer', 'hot dog cachorro quente', unit(50)],
  [174915, 'Pão, sírio', 'pita árabe', unit(60)],
  [172675, 'Pão, baguete ou ciabatta', 'italiano', slice(25)],
  [167939, 'Pão, de alho', '', slice(40)],
  [172684, 'Pão, de centeio', '', slice(30)],
  [175027, 'Pãozinho, tipo bisnaguinha', '', unit(20)],
  [174899, 'Bagel', 'pão', unit(100)],
  [174987, 'Croissant, de manteiga', '', unit(57)],
  [167535, 'Tortilha, de trigo', 'tortilla wrap rap10 burrito', unit(40)],
  [175036, 'Tortilha, de milho', 'tortilla taco', unit(25)],
  [175009, 'Panqueca, americana', 'pancake', unit(40)],
  [175039, 'Waffle', '', unit(75)],
  [170250, 'Biscoito, de arroz', 'bolacha', unit(9)],
  // Sopas
  [171544, 'Canja, sopa de frango com arroz', 'galinha', ['concha', 130], ['prato', 300]],
  [171550, 'Sopa, de legumes', 'minestrone', ['concha', 130], ['prato', 300]],
  // Verduras e frutas
  [168555, 'Batata, purê', 'inglesa', spoon(35)],
  [170033, 'Batata, inglesa, assada', '', ['unidade média', 140]],
  [168390, 'Aspargo, cozido', '', unit(15)],
  [169254, 'Cogumelo, champignon, conserva', '', spoon(15)],
  [169251, 'Cogumelo, Paris, cru', 'champignon', unit(18)],
  [169253, 'Cogumelo, Paris, refogado', 'champignon', spoon(20)],
  [168580, 'Cogumelo, shimeji, cru', 'ostra'],
  [168437, 'Cogumelo, shitake, cozido', 'shiitake', spoon(20)],
  [171711, 'Mirtilo, cru', 'blueberry', ['punhado', 50]],
  [167755, 'Framboesa, crua', '', ['punhado', 50]],
  [173946, 'Amora, crua', '', ['punhado', 50]],
  [171719, 'Cereja, crua', '', unit(8)],
  [168165, 'Uva passa', '', spoon(12)],
  [168191, 'Tâmara, seca', '', unit(20)],
  [168162, 'Ameixa, seca', '', unit(9)],
  [173941, 'Damasco, seco', '', unit(8)],
  [171723, 'Cranberry, seco, adoçado', '', spoon(12)],
  [167771, 'Maçã, suco', '', cup200],
  // Laticínios
  [170850, 'Queijo, provolone', '', slice(20)],
  [172175, 'Queijo, gorgonzola', 'azul roquefort', spoon(15)],
  [172177, 'Queijo, brie', 'camembert', slice(30)],
  [170899, 'Queijo, cheddar', '', slice(20)],
  [171251, 'Queijo, suíço', 'emmental', slice(20)],
  [171241, 'Queijo, gouda', '', slice(20)],
  [173420, 'Queijo, feta', '', spoon(15)],
  [173418, 'Cream cheese', 'queijo cremoso', spoon(25)],
  [169079, 'Cream cheese, light', 'queijo cremoso', spoon(25)],
  [170904, 'Kefir, natural', 'iogurte', cup200],
  [174832, 'Leite, de amêndoas, sem açúcar', 'bebida vegetal', cup200],
  // Molhos e gorduras
  [171412, 'Óleo, de coco', '', spoon(13), tea(4.5)],
  [168556, 'Ketchup', 'catchup molho', spoon(17), ['sachê', 7]],
  [172234, 'Mostarda, molho', '', spoon(15), ['sachê', 7]],
  [174523, 'Molho, barbecue', '', spoon(17)],
  [171579, 'Molho, pesto', '', spoon(15)],
  [171167, 'Molho, teriyaki', 'tarê', spoon(18)],
  [168604, 'Tahine', 'tahini pasta de gergelim', spoon(15)],
  // Castanhas e sementes
  [170184, 'Pistache, cru', '', ['punhado', 30]],
  [170581, 'Avelã', '', ['punhado', 30]],
  [170178, 'Macadâmia', 'noz', unit(2.5)],
  [168599, 'Castanhas, mix com amendoim, torrado e salgado', 'nuts oleaginosas', ['punhado', 30]],
  [170556, 'Semente de abóbora', '', spoon(10)],
  [170562, 'Semente de girassol', '', spoon(9)],
  // Doces e lanches
  [167571, 'Chocolate, branco', '', ['barra pequena', 25]],
  [168000, 'Creme de avelã com chocolate', 'nutella', spoon(20)],
  [169593, 'Cacau, em pó, sem açúcar', 'chocolate', spoon(6)],
  [167992, 'Kit Kat', 'chocolate wafer', ['unidade (4 barrinhas)', 41.5]],
  [169589, 'Snickers', 'chocolate barra', unit(45)],
  [167995, 'Marshmallow', '', unit(7)],
  [169641, 'Geleia, de fruta', 'morango uva', spoon(20)],
  [169596, 'Gelatina, pronta', '', ['taça', 120]],
  [169598, 'Gelatina, pronta, zero açúcar', 'diet light', ['taça', 120]],
  [167575, 'Sorvete, creme', 'baunilha massa', ['bola', 60]],
  [168809, 'Sorvete, chocolate', 'massa', ['bola', 60]],
  [168810, 'Sorvete, morango', 'massa', ['bola', 60]],
  [169632, 'Picolé, de fruta', 'sorvete', unit(60)],
  [173466, 'Picolé, com cobertura de chocolate', 'sorvete', unit(60)],
  [172713, 'Brownie', '', unit(55)],
  [172716, 'Cookie, com gotas de chocolate', 'biscoito bolacha', unit(15)],
  [172711, 'Cheesecake', 'torta', slice(100)],
  [175011, 'Torta, de maçã', '', slice(120)],
  [172758, 'Donut, glaceado', 'rosquinha sonho', unit(60)],
  [167954, 'Barra de cereal', 'granola', unit(22)],
  [173158, 'Barra de proteína, genérica', 'barrinha suplemento', unit(45)],
  [167559, 'Tortilha chips, sabor queijo', 'doritos nachos salgadinho', ['punhado', 30]],
  [167949, 'Salgadinho de milho, sabor queijo', 'cheetos', ['punhado', 25]],
  [167959, 'Pipoca, sem óleo', 'air fryer', ['xícara', 8]],
  [173295, 'Pizza, pepperoni', 'calabresa', slice(110)],
  [170720, 'Big Mac', 'hambúrguer lanche mcdonalds', unit(219)],
  [170728, 'Whopper, com queijo', 'hambúrguer lanche burger king', unit(315)],
  // Bebidas e adoçantes
  [175099, 'Refrigerante, tipo cola, zero', 'coca-cola pepsi diet light', can, cup200],
  [173210, 'Energético', 'red bull monster', ['lata (250 ml)', 250]],
  [174822, 'Energético, zero açúcar', 'red bull monster', ['lata (250 ml)', 250]],
  [174837, 'Vinho, branco', '', ['taça (150 ml)', 150]],
  [174815, 'Destilado: vodka, gin, rum ou uísque', 'whisky tequila', ['dose (50 ml)', 48]],
  [170257, 'Adoçante, em pó, sucralose', '', ['sachê', 1]],
];

// Pratos que nenhuma das duas tabelas traz: conta feita a partir dos ingredientes, sempre com "(estimativa)" no nome.
// [id, nome, outros nomes, peso pronto em g, { ingrediente da base: g }, ...medidas]
const RECIPES = [
  ['goma', 'Tapioca, goma hidratada', 'massa sem recheio beiju', 100, { 'Fécula, de mandioca': 72 }, spoon(20)],
  ['crepioca', 'Crepioca', 'tapioca com ovo', 72, { 'Ovo, de galinha, inteiro, cru': 50, 'Fécula, de mandioca': 21.6 }, unit(72)],
  ['panqueca', 'Panqueca, de banana, aveia e ovo', 'fit', 145, { 'Banana, prata, crua': 75, 'Aveia, flocos, crua': 30, 'Ovo, de galinha, inteiro, cru': 50 }, unit(145)],
  ['grega', 'Arroz à grega', '', 470, { 'Arroz, tipo 1, cozido': 300, 'Cenoura, cozida': 40, 'Ervilha, enlatada, drenada': 30, 'Milho, verde, enlatado, drenado': 30, 'Presunto, sem capa de gordura': 40, 'Uva passa': 20, 'Óleo, de soja': 10 }, spoon(30)],
  ['escondidinho', 'Escondidinho, de carne moída', 'mandioca', 400, { 'Mandioca, cozida': 200, 'Leite, integral': 40, 'Manteiga, com sal': 8, 'Carne, bovina, acém, moído, cozido': 130, 'Queijo, mozarela': 30 }, ['porção', 250]],
  ['vinagrete', 'Vinagrete', 'molho', 410, { 'Tomate, com semente, cru': 200, 'Cebola, crua': 100, 'Pimentão, verde, cru': 50, 'Azeite, de oliva, extra virgem': 30 }, spoon(20)],
  ['frutas', 'Salada de frutas', '', 400, { 'Banana, prata, crua': 100, 'Maçã, Fuji, com casca, crua': 100, 'Mamão, Papaia, cru': 100, 'Laranja, pêra, crua': 100 }, ['taça', 150]],
  ['misto', 'Misto quente', 'sanduíche lanche queijo presunto', 115, { 'Pão, de forma, branco': 50, 'Queijo, mozarela': 40, 'Presunto, sem capa de gordura': 30, 'Manteiga, com sal': 5 }, unit(115)],
  ['xsalada', 'X-salada', 'hambúrguer sanduíche lanche', 200, { 'Pão, de hambúrguer': 50, 'Hambúrguer, bovino, grelhado': 80, 'Queijo, prato': 20, 'Alface, crespa, crua': 10, 'Tomate, com semente, cru': 25, 'Maionese, tradicional com ovos': 15 }, unit(200)],
  ['hotdog', 'Cachorro-quente, hot dog', 'lanche salsicha', 145, { 'Pão, de hambúrguer': 50, Salsicha: 50, 'Tomate, molho industrializado': 30, 'Milho, verde, enlatado, drenado': 15 }, unit(145)],
  ['temaki', 'Temaki, de salmão', 'japonês sushi', 125, { 'Arroz, tipo 1, cozido': 60, 'Salmão, sem pele, fresco, cru': 50, 'Cream cheese': 15 }, unit(125)],
  ['sushi', 'Sushi, de salmão', 'japonês niguiri', 32, { 'Arroz, tipo 1, cozido': 20, 'Açúcar, refinado': 0.5, 'Salmão, sem pele, fresco, cru': 12 }, unit(32)],
  ['brigadeiro', 'Brigadeiro', 'doce', 440, { 'Leite, condensado': 395, 'Achocolatado, pó': 30, 'Manteiga, com sal': 15, 'Chocolate, ao leite': 40 }, unit(18)],
  ['pudim', 'Pudim, de leite condensado', 'flan', 950, { 'Leite, condensado': 395, 'Leite, integral': 400, 'Ovo, de galinha, inteiro, cru': 150, 'Açúcar, refinado': 100 }, slice(100)],
  ['cenoura', 'Bolo, de cenoura, sem cobertura', '', 985, { 'Farinha, de trigo': 240, 'Açúcar, refinado': 300, 'Óleo, de soja': 180, 'Ovo, de galinha, inteiro, cru': 150, 'Cenoura, crua': 250 }, slice(60)],
  ['cafeleite', 'Café com leite, sem açúcar', 'média pingado', 200, { 'Café, infusão 10%': 100, 'Leite, integral': 100 }, cup200],
  ['caipirinha', 'Caipirinha', 'cachaça limão', 170, { Cachaça: 50, 'Açúcar, refinado': 20, 'Limão, tahiti, cru': 40 }, ['copo', 170]],
];

// Os mais comuns de cada tipo: primeiros da busca.
const STAPLES = new Set([
  'Arroz, tipo 1, cozido', 'Arroz, integral, cozido', 'Feijão, carioca, cozido', 'Feijão, preto, cozido', 'Macarrão, cozido', 'Aveia, flocos, crua',
  'Pão, trigo, francês', 'Pão, trigo, forma, integral', 'Batata, inglesa, cozida', 'Batata, doce, cozida', 'Mandioca, cozida',
  'Ovo, de galinha, inteiro, cozido', 'Ovo, de galinha, inteiro, frito', 'Frango, peito, sem pele, grelhado', 'Frango, sobrecoxa, sem pele, assada',
  'Carne, bovina, patinho, sem gordura, grelhado', 'Carne, bovina, miolo de alcatra, sem gordura, grelhado', 'Carne, bovina, acém, moído, cozido',
  'Carne, bovina, filé mignon, sem gordura, grelhado', 'Carne, bovina, contra-filé, sem gordura, grelhado', 'Linguiça, porco, grelhada',
  'Porco, pernil, assado', 'Peru, congelado, assado', 'Salmão, sem pele, fresco, grelhado', 'Cuscuz, de milho, cozido com sal', 'Uva, Itália, crua',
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
  const n = f ? Object.fromEntries(f.foodNutrients.map((x) => [x.nutrientNumber, x.value])) : legacy[key];
  if (![208, 203, 205, 204].every((k) => Number.isFinite(n?.[k]))) throw new Error(`Não achei na USDA: ${name}`);
  foods.push(row(`u${key}`, name, [n[208], n[203], n[205], n[204]], alias, measures));
}
for (const [id, name, alias, ready, parts, ...measures] of RECIPES) {
  const sum = [0, 0, 0, 0];
  for (const [part, g] of Object.entries(parts)) {
    const f = foods.find((x) => x[1] === part);
    if (!f) throw new Error(`Ingrediente que não existe na base: ${part}`);
    sum.forEach((_, i) => (sum[i] += (f[i + 2] * g) / ready));
  }
  foods.push(row(`r${id}`, `${name} (estimativa)`, sum, alias, measures));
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
