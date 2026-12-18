// Mapa muscular: boneco frente/costas em SVG (desenho próprio) com os músculos do exercício destacados.

export const ZONES = {
  chest: 'Peitoral',
  delts: 'Deltoides',
  delts_front: 'Deltoide anterior',
  delts_rear: 'Deltoide posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraço',
  abs: 'Abdômen',
  obliques: 'Oblíquos',
  quads: 'Quadríceps',
  adductors: 'Adutores',
  traps: 'Trapézio',
  lats: 'Dorsais',
  lowerback: 'Lombar',
  glutes: 'Glúteos',
  hamstrings: 'Posteriores de coxa',
  calves: 'Panturrilhas',
};

// [principais, secundários]
const P = (primary, secondary = '') => [primary.split(' ').filter(Boolean), secondary.split(' ').filter(Boolean)];

export const EXERCISE_MUSCLES = {
  'supino-reto-barra': P('chest', 'delts_front triceps'),
  'supino-reto-halter': P('chest', 'delts_front triceps'),
  'supino-inclinado-barra': P('chest delts_front', 'triceps'),
  'supino-inclinado-halter': P('chest delts_front', 'triceps'),
  'supino-declinado-barra': P('chest', 'triceps delts_front'),
  'supino-maquina': P('chest', 'delts_front triceps'),
  'supino-smith': P('chest', 'delts_front triceps'),
  'crucifixo-halter': P('chest', 'delts_front'),
  'crucifixo-inclinado': P('chest', 'delts_front'),
  'peck-deck': P('chest', 'delts_front'),
  'crossover-alto': P('chest', 'delts_front'),
  'crossover-baixo': P('chest', 'delts_front'),
  flexao: P('chest', 'triceps delts_front abs'),
  'paralelas-peito': P('chest', 'triceps delts_front'),
  'pullover-halter': P('chest lats', 'triceps'),
  'puxada-frente': P('lats', 'biceps delts_rear traps'),
  'puxada-triangulo': P('lats', 'biceps traps'),
  'puxada-supinada': P('lats', 'biceps'),
  'barra-fixa': P('lats', 'biceps traps forearms'),
  'barra-fixa-supinada': P('lats biceps', 'forearms'),
  'remada-curvada': P('lats traps', 'biceps delts_rear lowerback'),
  'remada-unilateral': P('lats', 'traps biceps delts_rear'),
  'remada-baixa': P('lats traps', 'biceps delts_rear'),
  'remada-cavalinho': P('lats traps', 'biceps lowerback'),
  'remada-maquina': P('lats traps', 'biceps delts_rear'),
  'pulldown-braco-reto': P('lats', 'triceps'),
  'levantamento-terra': P('lowerback glutes hamstrings', 'quads traps forearms'),
  hiperextensao: P('lowerback', 'glutes hamstrings'),
  'encolhimento-barra': P('traps', 'forearms'),
  'encolhimento-halter': P('traps', 'forearms'),
  'desenvolvimento-barra': P('delts_front delts', 'triceps traps'),
  'desenvolvimento-halter': P('delts_front delts', 'triceps traps'),
  'desenvolvimento-maquina': P('delts_front delts', 'triceps'),
  'desenvolvimento-arnold': P('delts_front delts', 'triceps'),
  'elevacao-lateral': P('delts', 'traps'),
  'elevacao-lateral-cabo': P('delts', 'traps'),
  'elevacao-lateral-maquina': P('delts', 'traps'),
  'elevacao-frontal': P('delts_front', 'chest'),
  'crucifixo-inverso': P('delts_rear', 'traps'),
  'peck-deck-inverso': P('delts_rear', 'traps'),
  'face-pull': P('delts_rear traps', 'biceps'),
  'remada-alta': P('traps delts', 'biceps'),
  'rosca-direta-barra': P('biceps', 'forearms'),
  'rosca-direta-w': P('biceps', 'forearms'),
  'rosca-alternada': P('biceps', 'forearms'),
  'rosca-martelo': P('biceps forearms'),
  'rosca-scott': P('biceps', 'forearms'),
  'rosca-scott-maquina': P('biceps', 'forearms'),
  'rosca-concentrada': P('biceps'),
  'rosca-cabo': P('biceps', 'forearms'),
  'rosca-inclinada': P('biceps'),
  'rosca-spider': P('biceps'),
  'triceps-pulley-barra': P('triceps'),
  'triceps-corda': P('triceps'),
  'triceps-testa': P('triceps'),
  'triceps-frances': P('triceps'),
  'triceps-coice': P('triceps'),
  'triceps-overhead-cabo': P('triceps'),
  'supino-fechado': P('triceps chest', 'delts_front'),
  'paralelas-triceps': P('triceps', 'chest delts_front'),
  'mergulho-banco': P('triceps', 'delts_front chest'),
  'triceps-maquina': P('triceps'),
  'rosca-punho': P('forearms'),
  'rosca-punho-inversa': P('forearms'),
  'rosca-inversa': P('forearms biceps'),
  'farmer-walk': P('forearms traps', 'abs calves'),
  'agachamento-livre': P('quads glutes', 'hamstrings lowerback adductors'),
  'agachamento-frontal': P('quads', 'glutes abs'),
  'agachamento-smith': P('quads glutes', 'hamstrings'),
  'agachamento-hack': P('quads', 'glutes'),
  'agachamento-goblet': P('quads glutes', 'abs'),
  'agachamento-bulgaro': P('quads glutes', 'hamstrings adductors'),
  'leg-press-45': P('quads glutes', 'hamstrings adductors'),
  'leg-press-horizontal': P('quads', 'glutes'),
  'cadeira-extensora': P('quads'),
  afundo: P('quads glutes', 'hamstrings'),
  passada: P('quads glutes', 'hamstrings calves'),
  'sissy-squat': P('quads'),
  'mesa-flexora': P('hamstrings', 'calves'),
  'cadeira-flexora': P('hamstrings', 'calves'),
  'flexora-em-pe': P('hamstrings', 'calves'),
  stiff: P('hamstrings glutes', 'lowerback'),
  'stiff-halter': P('hamstrings glutes', 'lowerback'),
  'terra-romeno': P('hamstrings glutes', 'lowerback'),
  'good-morning': P('hamstrings lowerback', 'glutes'),
  nordic: P('hamstrings', 'calves glutes'),
  'elevacao-pelvica': P('glutes', 'hamstrings quads'),
  'elevacao-pelvica-maquina': P('glutes', 'hamstrings'),
  'glute-bridge': P('glutes', 'hamstrings'),
  'cadeira-abdutora': P('glutes'),
  'cadeira-adutora': P('adductors'),
  'coice-cabo': P('glutes', 'hamstrings'),
  'gluteo-maquina': P('glutes', 'hamstrings'),
  'agachamento-sumo': P('glutes adductors', 'quads'),
  'step-up': P('glutes quads', 'hamstrings'),
  'panturrilha-em-pe': P('calves'),
  'panturrilha-sentado': P('calves'),
  'panturrilha-leg-press': P('calves'),
  'panturrilha-smith': P('calves'),
  'abdominal-supra': P('abs'),
  'abdominal-infra': P('abs', 'obliques'),
  'abdominal-maquina': P('abs'),
  'abdominal-cabo': P('abs', 'obliques'),
  prancha: P('abs', 'obliques delts_front'),
  'prancha-lateral': P('obliques', 'abs'),
  'elevacao-pernas': P('abs', 'obliques forearms'),
  'abdominal-obliquo': P('obliques', 'abs'),
  'roda-abdominal': P('abs', 'lats delts_front'),
  'russian-twist': P('obliques', 'abs'),
  esteira: P('quads calves', 'hamstrings glutes'),
  bicicleta: P('quads', 'calves hamstrings'),
  eliptico: P('quads glutes', 'calves'),
  escada: P('glutes quads', 'calves'),
  'remo-ergometro': P('lats quads', 'biceps hamstrings'),
  corda: P('calves', 'quads'),
  burpee: P('chest quads', 'delts_front triceps abs'),

  // Variações (v1.1)
  'supino-declinado-halter': P('chest', 'triceps delts_front'),
  'supino-inclinado-smith': P('chest delts_front', 'triceps'),
  'supino-inclinado-maquina': P('chest delts_front', 'triceps'),
  'supino-polia': P('chest', 'delts_front triceps'),
  'supino-inclinado-polia': P('chest delts_front', 'triceps'),
  'crucifixo-polia': P('chest', 'delts_front'),
  'crucifixo-inclinado-polia': P('chest delts_front'),
  'crossover-meio': P('chest', 'delts_front'),
  'crossover-unilateral': P('chest', 'delts_front'),
  'crucifixo-declinado': P('chest'),
  'flexao-inclinada': P('chest', 'triceps delts_front'),
  'flexao-declinada': P('chest delts_front', 'triceps'),
  'puxada-unilateral-polia': P('lats', 'biceps'),
  'puxada-maquina': P('lats', 'biceps traps'),
  'barra-fixa-graviton': P('lats', 'biceps'),
  'remada-baixa-triangulo': P('lats traps', 'biceps'),
  'remada-unilateral-polia': P('lats', 'biceps delts_rear'),
  'remada-polia-alta': P('lats', 'biceps'),
  'pullover-polia-corda': P('lats', 'triceps'),
  'remada-curvada-supinada': P('lats traps', 'biceps lowerback'),
  'remada-curvada-halteres': P('lats traps', 'biceps delts_rear'),
  'remada-pendlay': P('lats traps', 'lowerback biceps'),
  'remada-smith': P('lats traps', 'biceps'),
  'remada-invertida': P('lats traps', 'biceps'),
  'terra-sumo': P('glutes lowerback hamstrings', 'quads adductors traps'),
  'rack-pull': P('lowerback traps', 'glutes hamstrings'),
  'encolhimento-polia': P('traps'),
  'encolhimento-smith': P('traps'),
  'desenvolvimento-smith': P('delts_front delts', 'triceps'),
  'desenvolvimento-polia': P('delts_front delts', 'triceps'),
  'elevacao-lateral-sentado': P('delts', 'traps'),
  'elevacao-lateral-polia-sentado': P('delts', 'traps'),
  'elevacao-frontal-polia': P('delts_front', 'chest'),
  'elevacao-frontal-anilha': P('delts_front', 'chest traps'),
  'crucifixo-inverso-polia': P('delts_rear', 'traps'),
  'remada-alta-polia': P('traps delts', 'biceps'),
  'remada-alta-halter': P('traps delts', 'biceps'),
  'rotacao-externa-polia': P('delts_rear'),
  'rosca-martelo-polia': P('biceps forearms'),
  'rosca-unilateral-polia': P('biceps', 'forearms'),
  'rosca-polia-alta': P('biceps'),
  'rosca-scott-polia': P('biceps', 'forearms'),
  'rosca-polia-deitado': P('biceps'),
  'rosca-scott-halter': P('biceps', 'forearms'),
  'rosca-direta-halteres': P('biceps', 'forearms'),
  'rosca-martelo-cruzada': P('biceps forearms'),
  'rosca-zottman': P('biceps forearms'),
  'rosca-arrastada': P('biceps'),
  'rosca-maquina': P('biceps'),
  'triceps-testa-polia': P('triceps'),
  'triceps-frances-polia-unilateral': P('triceps'),
  'triceps-pulley-unilateral': P('triceps'),
  'triceps-pulley-inverso': P('triceps'),
  'triceps-pulley-v': P('triceps'),
  'triceps-coice-polia': P('triceps'),
  'triceps-testa-halter': P('triceps'),
  'triceps-frances-unilateral': P('triceps'),
  'triceps-frances-barra': P('triceps'),
  'supino-fechado-smith': P('triceps chest', 'delts_front'),
  'flexao-diamante': P('triceps chest', 'delts_front'),
  'rosca-punho-polia': P('forearms'),
  'rosca-inversa-polia': P('forearms biceps'),
  'rolo-punho': P('forearms'),
  'agachamento-bulgaro-smith': P('quads glutes', 'hamstrings'),
  'cadeira-extensora-unilateral': P('quads'),
  'agachamento-peso-corporal': P('quads glutes', 'hamstrings'),
  'afundo-reverso': P('quads glutes', 'hamstrings'),
  'agachamento-box': P('quads glutes', 'hamstrings'),
  'leg-press-pes-afastados': P('quads glutes adductors', 'hamstrings'),
  'stiff-smith': P('hamstrings glutes', 'lowerback'),
  'stiff-unilateral': P('hamstrings glutes', 'lowerback'),
  'abducao-polia': P('glutes'),
  'aducao-polia': P('adductors'),
  'elevacao-pelvica-unilateral': P('glutes', 'hamstrings'),
  'elevacao-pelvica-smith': P('glutes', 'hamstrings'),
  'pull-through-polia': P('glutes hamstrings', 'lowerback'),
  'agachamento-sumo-barra': P('glutes adductors quads', 'hamstrings'),
  'coice-quatro-apoios': P('glutes', 'hamstrings'),
  'panturrilha-halter': P('calves'),
  'panturrilha-burrinho': P('calves'),
  'panturrilha-sentado-halter': P('calves'),
  'abdominal-polia-em-pe': P('abs', 'obliques'),
  'lenhador-polia': P('obliques', 'abs delts'),
  'pallof-press': P('obliques abs'),
  'obliquo-polia': P('obliques'),
  'flexao-lateral-halter': P('obliques'),
  'elevacao-joelhos-paralelas': P('abs', 'obliques'),
  'abdominal-bicicleta': P('abs obliques'),
  'abdominal-declinado': P('abs'),
  'dead-bug': P('abs'),
  'caminhada-esteira': P('quads calves', 'glutes hamstrings'),
  polichinelo: P('calves quads', 'delts'),
  'battle-rope': P('delts forearms', 'abs'),
};

// Exercícios criados pelo usuário: músculo principal pelo grupo escolhido.
const GROUP_DEFAULT = {
  peito: 'chest',
  costas: 'lats',
  ombros: 'delts',
  biceps: 'biceps',
  triceps: 'triceps',
  antebraco: 'forearms',
  quadriceps: 'quads',
  posterior: 'hamstrings',
  gluteos: 'glutes',
  panturrilha: 'calves',
  abdomen: 'abs',
  cardio: 'quads',
};

export function musclesFor(ex) {
  return EXERCISE_MUSCLES[ex.id] || [[GROUP_DEFAULT[ex.group] || 'abs'], []];
}

// ---------- desenho (metade direita; a esquerda é espelhada) ----------
const SKIN = {
  torso: 'M50,30 L57,30 Q66,32 71,37 L64,47 Q66,62 64,78 Q63,92 66,104 L50,108 Z',
  upperArm: 'M64,38 Q76,36 79,48 Q81,64 78,81 L69,82 Q67,68 66,50 Z',
  forearm: 'M69,80 L79,80 Q82,96 79,114 L73,114 Q70,98 69,80 Z',
  leg: 'M50.8,104 L66,104 Q69,130 64,156 Q65,178 61,198 L55,198 Q53,178 54.5,158 Q51.5,132 50.8,104 Z',
  foot: 'M55,197 L62,197 Q66,201 64,204 L55,204 Z',
};

const FRONT = [
  ['delts_front', 'M63,37 Q72,33 77,41 Q80,49 76,56 Q71,50 64,46 Z'],
  ['traps', 'M54,28 Q60,31 66,34 L56,34 Z'],
  ['chest', 'M51,37 Q61,35 65,41 Q67,49 63,56 Q56,60 51,57 Z'],
  ['biceps', 'M67,55 Q75,52 78,60 Q79,72 74,79 Q69,76 68,66 Z'],
  ['forearms', 'M70,82 Q77,80 79,89 Q80,102 77,112 L74,112 Q71,98 70,82 Z'],
  ['abs', 'M51.2,60 h6.2 v8.4 h-6.2 Z M51.2,70 h6.2 v8.4 h-6.2 Z M51.2,80 h6.2 v8.4 h-6.2 Z M51.2,90 h6 v11 h-6 Z'],
  ['obliques', 'M58.6,60 Q63.6,62 63.5,74 Q63,90 59,102 L58.6,102 Z'],
  ['quads', 'M54.2,110 Q61.5,106 65.8,112 Q67.6,132 63,152 Q58.5,156 55.5,151 Q53,131 54.2,110 Z'],
  ['adductors', 'M51.2,107 Q54.6,110 54.4,122 Q53.8,134 51.6,142 L51.2,142 Z'],
  ['calves', 'M57.2,160 Q63.5,160 63.5,172 Q63,184 60,194 L57.6,194 Q55.6,178 57.2,160 Z'],
];

const BACK = [
  ['lats', 'M54,46 Q62,42 66,48 Q66,64 60,84 Q55,82 52.6,70 Q52,58 54,46 Z'],
  ['traps', 'M50,25 L54,25 Q58,31 67,36 Q60,40 56,46 Q53,58 50,66 Z'],
  ['delts_rear', 'M63,37 Q72,33 77,41 Q80,49 76,56 Q71,50 64,46 Z'],
  ['triceps', 'M66,52 Q75,50 78.5,58 Q79.5,70 75,80 Q70,78 68,68 Z'],
  ['forearms', 'M70,82 Q77,80 79,89 Q80,102 77,112 L74,112 Q71,98 70,82 Z'],
  ['lowerback', 'M50.6,72 Q54,70 56,78 Q57,90 56,100 L50.6,102 Z'],
  ['glutes', 'M50.8,103 Q61,99 66,107 Q68,119 61,125 Q54,127 51,121 Z'],
  ['hamstrings', 'M52.6,127 Q61,124 65.6,130 Q66,146 62.6,156 L56,156 Q52.6,144 52.6,127 Z'],
  ['calves', 'M55,159 Q63.5,156 64,168 Q63.5,182 59.5,190 Q55.5,184 54.8,172 Z'],
];

const COLORS = { skin: '#eef0f3', skinLine: '#c5cbd3', muscle: '#d3d8df', primary: '#ff4d2e', secondary: '#ffab94' };

// "delts" (ombro inteiro) acende o deltoide na frente e nas costas.
function zoneLevel(zone, prim, sec) {
  const match = (list) => list.includes(zone) || (list.includes('delts') && (zone === 'delts_front' || zone === 'delts_rear'));
  if (match(prim)) return 'primary';
  if (match(sec)) return 'secondary';
  return null;
}

function half(muscles, prim, sec) {
  const skin = Object.values(SKIN)
    .map((d) => `<path d="${d}" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width=".6" stroke-linejoin="round"/>`)
    .join('');
  const mus = muscles
    .map(([zone, d]) => {
      const lvl = zoneLevel(zone, prim, sec);
      return `<path d="${d}" fill="${lvl ? COLORS[lvl] : COLORS.muscle}" stroke="#ffffff" stroke-width=".5" stroke-linejoin="round"/>`;
    })
    .join('');
  return skin + mus;
}

function view(muscles, prim, sec, dx) {
  const h = half(muscles, prim, sec);
  return `<g transform="translate(${dx},0)">
    <path d="M45,24 L55,24 L56,32 L44,32 Z" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width=".6"/>
    <g>${h}</g><g transform="translate(100,0) scale(-1,1)">${h}</g>
    <ellipse cx="50" cy="15" rx="8.5" ry="10.5" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width=".6"/>
    <ellipse cx="76.5" cy="120" rx="4" ry="6.5" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width=".6"/>
    <ellipse cx="23.5" cy="120" rx="4" ry="6.5" fill="${COLORS.skin}" stroke="${COLORS.skinLine}" stroke-width=".6"/>
  </g>`;
}

// Frente e costas lado a lado, cabe num quadrado (miniatura) ou em destaque (detalhe).
export function bodyMapSvg(ex, { size = 56, labels = false } = {}) {
  const [prim, sec] = musclesFor(ex);
  const lbl = labels
    ? `<text x="50" y="216" text-anchor="middle" class="bm-lbl">Frente</text><text x="155" y="216" text-anchor="middle" class="bm-lbl">Costas</text>`
    : '';
  return `<svg class="bodymap" width="${size}" height="${size}" viewBox="-2 0 209 ${labels ? 222 : 208}" aria-hidden="true">
    ${view(FRONT, prim, sec, 0)}${view(BACK, prim, sec, 105)}${lbl}</svg>`;
}

export function muscleNames(list) {
  return list.map((z) => ZONES[z] || z);
}
