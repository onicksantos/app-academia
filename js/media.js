// Mídia de demonstração por exercício.
// Fontes conferidas em 2026-12-18 (todas as URLs testadas e carregando):
//  - Vídeos: wger.de (API /api/v2/video), licença CC BY-SA 4.0, autor indicado por vídeo.
//  - Fotos (posição inicial e final): github.com/yuhonas/free-exercise-db, domínio público (Unlicense).
// Formato: id: [pasta das fotos no free-exercise-db | null, caminho do vídeo no wger | null, autor do vídeo | null]

const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const VIDEO_BASE = 'https://wger.de/media/exercise-video/';

const MEDIA = {
  'supino-reto-barra': ['Barbell_Bench_Press_-_Medium_Grip', '73/636fc5a2-b156-4de7-9c1a-6f9ff8a74ccb.MP4', 'Goulart'],
  'supino-reto-halter': ['Dumbbell_Bench_Press', '75/9b11376f-ba10-4e74-b43d-fd22a077e960.mp4', 'Goulart'],
  'supino-inclinado-barra': ['Barbell_Incline_Bench_Press_-_Medium_Grip', '538/1add5513-4c51-49d1-affe-e8ccfc6a4526.mp4', 'Goulart'],
  'supino-inclinado-halter': ['Incline_Dumbbell_Press', '537/e8987644-a057-43e4-a404-b9794dfe23ad.mp4', 'Goulart'],
  'supino-declinado-barra': ['Decline_Barbell_Bench_Press', null, null],
  'supino-maquina': ['Machine_Bench_Press', '1694/f6e35627-9e39-4feb-92be-21e7837afe0c.MP4', 'Goulart'],
  'supino-smith': ['Smith_Machine_Bench_Press', null, null],
  'crucifixo-halter': ['Dumbbell_Flyes', '238/8b5935a2-0cfb-4579-9e8f-40b6218d1d25.MP4', 'Goulart'],
  'crucifixo-inclinado': ['Incline_Dumbbell_Flyes', null, null],
  'peck-deck': ['Butterfly', null, null],
  'crossover-alto': ['Cable_Crossover', '1691/d6f679ac-5ab1-489b-97e5-2425d4606698.MP4', 'Goulart'],
  'crossover-baixo': ['Low_Cable_Crossover', '1270/ba908bfe-ce54-4d14-be88-f5f5827761f0.MP4', 'Goulart'],
  flexao: ['Pushups', null, null],
  'paralelas-peito': ['Dips_-_Chest_Version', '194/7bd969ea-a602-420b-ab92-607388f2f91b.mp4', 'Goulart'],
  'pullover-halter': ['Straight-Arm_Dumbbell_Pullover', '161/3d9b72f6-22da-49f1-93eb-3d09ba7070e4.mp4', 'Goulart'],
  'puxada-frente': ['Wide-Grip_Lat_Pulldown', '355/f4e760e3-bc34-4aa1-a1b4-650a07338377.mp4', 'Goulart'],
  'puxada-triangulo': ['V-Bar_Pulldown', null, null],
  'puxada-supinada': ['Underhand_Cable_Pulldowns', null, null],
  'barra-fixa': ['Pullups', '475/11ab2a25-ca6b-481f-9161-1043c17e2534.mp4', 'Goulart'],
  'barra-fixa-supinada': ['Chin-Up', null, null],
  'remada-curvada': ['Bent_Over_Barbell_Row', '83/3719fa1a-33f3-44f8-a521-44f26731f7cf.mp4', 'Goulart'],
  'remada-unilateral': ['One-Arm_Dumbbell_Row', '81/e77555c7-8165-44c9-904d-2007471d8232.mp4', 'Goulart'],
  'remada-baixa': ['Seated_Cable_Rows', '1117/164a6d0d-dacf-44f3-81f1-8e74a35b0300.mp4', 'Goulart'],
  'remada-cavalinho': ['T-Bar_Row_with_Handle', null, null],
  'remada-maquina': ['Leverage_Iso_Row', '1725/e5b7deff-3201-4e96-a6f9-64f0a316dd02.mp4', 'Goulart'],
  'pulldown-braco-reto': ['Straight-Arm_Pulldown', '1726/5be24e07-c686-41e5-ba99-09155223bf89.mp4', 'Goulart'],
  'levantamento-terra': ['Barbell_Deadlift', '184/264851ae-0fa3-4ff8-9f55-4208c7fe1f2d.mp4', 'Goulart'],
  hiperextensao: ['Hyperextensions_Back_Extensions', null, null],
  'encolhimento-barra': ['Barbell_Shrug', '570/d79897e2-4593-4e50-8e8f-eb43a692c123.mp4', 'Goulart'],
  'encolhimento-halter': ['Dumbbell_Shrug', '572/06aa0297-4619-45d5-bc25-90cce4979d1a.mp4', 'Goulart'],
  'desenvolvimento-barra': ['Seated_Barbell_Military_Press', '566/7e0d9484-1226-486c-9c57-990fac0e258a.mp4', 'Goulart'],
  'desenvolvimento-halter': ['Dumbbell_Shoulder_Press', '567/f8d771f9-492f-4743-a45d-747a3ef735ae.mp4', 'Goulart'],
  'desenvolvimento-maquina': ['Machine_Shoulder_Military_Press', '543/73d2d156-0e3d-4a2b-8849-a3365863e83a.mp4', 'Goulart'],
  'desenvolvimento-arnold': ['Arnold_Dumbbell_Press', null, null],
  'elevacao-lateral': ['Side_Lateral_Raise', '348/db747ec0-6f38-4735-a0e4-5e5048a7536c.mp4', 'Goulart'],
  'elevacao-lateral-cabo': ['Standing_Low-Pulley_Deltoid_Raise', null, null],
  'elevacao-lateral-maquina': [null, '1744/252137db-e041-426c-8445-dc1278283e1d.mp4', 'Goulart'],
  'elevacao-frontal': ['Front_Dumbbell_Raise', '256/c45375e3-e0a6-4d1b-ac0d-0364c97e399f.mp4', 'Goulart'],
  'crucifixo-inverso': ['Seated_Bent-Over_Rear_Delt_Raise', '82/9f73d70f-3a98-4217-8721-1497b033e224.mp4', 'Goulart'],
  'peck-deck-inverso': ['Reverse_Machine_Flyes', '1775/a0d24896-15c7-402b-ab00-3c8289b62615.mp4', 'Goulart'],
  'face-pull': ['Face_Pull', '222/8cce1853-e034-4953-8c41-0ba52b4442e7.mp4', 'Goulart'],
  'remada-alta': ['Upright_Barbell_Row', '693/61140d65-3014-49b6-9d18-f98f71153e03.mp4', 'Goulart'],
  'rosca-direta-barra': ['Barbell_Curl', '91/116bd377-03f1-4cbb-b766-0e7b71fedc77.mp4', 'Goulart'],
  'rosca-direta-w': ['EZ-Bar_Curl', null, null],
  'rosca-alternada': ['Dumbbell_Alternate_Bicep_Curl', '1192/83e33344-7543-4e0f-81b4-43990d38e7f3.mp4', 'Goulart'],
  'rosca-martelo': ['Hammer_Curls', '272/90caa959-13da-4620-94cb-d99212158bb8.mp4', 'Goulart'],
  'rosca-scott': ['Preacher_Curl', '465/be212721-5167-4a2f-9a16-70d8a8c5aec7.mp4', 'Goulart'],
  'rosca-scott-maquina': ['Machine_Preacher_Curls', null, null],
  'rosca-concentrada': ['Concentration_Curls', null, null],
  'rosca-cabo': ['Standing_Biceps_Cable_Curl', '95/8294680f-3e56-4947-af14-9d66645dd8e2.MP4', 'Goulart'],
  'rosca-inclinada': ['Incline_Dumbbell_Curl', null, null],
  'rosca-spider': ['Spider_Curl', null, null],
  'triceps-pulley-barra': ['Triceps_Pushdown', '660/8dd24e01-ea03-4140-9ffd-361f74ebe38f.MP4', 'Goulart'],
  'triceps-corda': ['Triceps_Pushdown_-_Rope_Attachment', '1900/f7a3e1ae-0cc7-4988-a82e-58e7a5a8e215.MP4', 'Goulart'],
  'triceps-testa': ['EZ-Bar_Skullcrusher', '246/0f5dd0d2-6c1e-4482-bdd5-6d4532e2e64d.mp4', 'Goulart'],
  'triceps-frances': ['Standing_Dumbbell_Triceps_Extension', '211/12fa59a1-5578-4b5c-bb23-f71bc98afa09.MP4', 'Goulart'],
  'triceps-coice': ['Tricep_Dumbbell_Kickback', '655/ccc244f4-5963-40f0-9135-b215c3b173cb.mp4', 'Goulart'],
  'triceps-overhead-cabo': ['Triceps_Overhead_Extension_with_Rope', '1513/fd300c18-73e5-4441-a863-833e5bde49a2.MP4', 'Goulart'],
  'supino-fechado': ['Close-Grip_Barbell_Bench_Press', null, null],
  'paralelas-triceps': ['Dips_-_Triceps_Version', '194/7bd969ea-a602-420b-ab92-607388f2f91b.mp4', 'Goulart'],
  'mergulho-banco': ['Bench_Dips', null, null],
  'triceps-maquina': ['Machine_Triceps_Extension', null, null],
  'rosca-punho': ['Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', null, null],
  'rosca-punho-inversa': ['Palms-Down_Wrist_Curl_Over_A_Bench', null, null],
  'rosca-inversa': ['Reverse_Barbell_Curl', null, null],
  'farmer-walk': ['Farmers_Walk', null, null],
  'agachamento-livre': ['Barbell_Full_Squat', '615/341081aa-218d-4011-8e71-fe3ffde3a20e.mp4', 'Goulart'],
  'agachamento-frontal': ['Front_Barbell_Squat', '257/2a94a916-5508-41d7-8a6f-d98baf3f085e.mp4', 'Goulart'],
  'agachamento-smith': ['Smith_Machine_Squat', '1747/7af1d939-4e91-40ad-85f0-07cd809597c9.mp4', 'Goulart'],
  'agachamento-hack': ['Hack_Squat', '1414/c2928ee4-f89a-458c-aa44-eadc36049a17.mp4', 'Goulart'],
  'agachamento-goblet': ['Goblet_Squat', null, null],
  'agachamento-bulgaro': ['Split_Squat_with_Dumbbells', '1706/b49070e3-e460-4ad5-be17-fbcaa13ba6e9.mp4', 'Goulart'],
  'leg-press-45': ['Leg_Press', '371/ead7ed04-41e9-46f2-86c4-72694229ba72.mp4', 'Goulart'],
  'leg-press-horizontal': ['Leg_Press', null, null],
  'cadeira-extensora': ['Leg_Extensions', null, null],
  afundo: ['Dumbbell_Lunges', '205/93b5f6bd-bddc-4a47-9a7c-f1be45c52b1c.mp4', 'Goulart'],
  passada: ['Barbell_Walking_Lunge', '206/bbf28534-6771-4bb3-934a-e8a7cb7961b8.mp4', 'Goulart'],
  'sissy-squat': ['Weighted_Sissy_Squat', null, null],
  'mesa-flexora': ['Lying_Leg_Curls', '365/61c8c988-2a61-4254-b992-52f68b822eff.mp4', 'Goulart'],
  'cadeira-flexora': ['Seated_Leg_Curl', '366/b230ec0b-1c08-4578-9d27-7e7fd5ff6392.mp4', 'Goulart'],
  'flexora-em-pe': ['Standing_Leg_Curl', '367/514f8af8-876e-43c5-9b44-54c984d94f88.mp4', 'Goulart'],
  stiff: ['Stiff-Legged_Barbell_Deadlift', '507/b683ff23-5eb7-4631-bd82-12ca7cd61165.mp4', 'Goulart'],
  'stiff-halter': ['Stiff-Legged_Dumbbell_Deadlift', null, null],
  'terra-romeno': ['Romanian_Deadlift', '507/b683ff23-5eb7-4631-bd82-12ca7cd61165.mp4', 'Goulart'],
  'good-morning': ['Good_Morning', null, null],
  nordic: ['Natural_Glute_Ham_Raise', null, null],
  'elevacao-pelvica': ['Barbell_Hip_Thrust', '294/c6cf78b8-25b8-4afe-854b-6d29af10fcc9.mp4', 'Goulart'],
  'elevacao-pelvica-maquina': ['Barbell_Hip_Thrust', '294/c6cf78b8-25b8-4afe-854b-6d29af10fcc9.mp4', 'Goulart'],
  'glute-bridge': ['Butt_Lift_Bridge', null, null],
  'cadeira-abdutora': ['Thigh_Abductor', '1748/a98aa4e6-59be-44f0-83a6-f389e7395d8a.mp4', 'Goulart'],
  'cadeira-adutora': ['Thigh_Adductor', '12/a79a9c84-d84f-4152-a8f1-8c524343f0c3.mp4', 'Goulart'],
  'coice-cabo': ['One-Legged_Cable_Kickback', null, null],
  'gluteo-maquina': ['Glute_Kickback', null, null],
  'agachamento-sumo': ['Plie_Dumbbell_Squat', null, null],
  'step-up': ['Dumbbell_Step_Ups', null, null],
  'panturrilha-em-pe': ['Standing_Calf_Raises', '622/53776e4d-a2f3-4042-b3c1-b0f2be2d99af.mp4', 'Goulart'],
  'panturrilha-sentado': ['Seated_Calf_Raise', '590/aced4d22-1d08-49a0-90e8-09b2c07b7f00.mp4', 'Goulart'],
  'panturrilha-leg-press': ['Calf_Press_On_The_Leg_Press_Machine', null, null],
  'panturrilha-smith': ['Smith_Machine_Calf_Raise', null, null],
  'abdominal-supra': ['Crunches', null, null],
  'abdominal-infra': ['Reverse_Crunch', null, null],
  'abdominal-maquina': ['Ab_Crunch_Machine', null, null],
  'abdominal-cabo': ['Cable_Crunch', null, null],
  prancha: ['Plank', null, null],
  'prancha-lateral': ['Side_Bridge', null, null],
  'elevacao-pernas': ['Hanging_Leg_Raise', null, null],
  'abdominal-obliquo': ['Oblique_Crunches_-_On_The_Floor', null, null],
  'roda-abdominal': ['Ab_Roller', null, null],
  'russian-twist': ['Russian_Twist', null, null],
  esteira: ['Running_Treadmill', null, null],
  bicicleta: ['Bicycling_Stationary', null, null],
  eliptico: ['Elliptical_Trainer', null, null],
  escada: ['Stairmaster', null, null],
  'remo-ergometro': ['Rowing_Stationary', null, null],
  corda: ['Rope_Jumping', null, null],
  burpee: [null, null, null],
};

export function mediaFor(id) {
  const m = MEDIA[id];
  if (!m) return { images: [], video: null, author: null };
  const [folder, video, author] = m;
  return {
    images: folder ? [`${IMG_BASE}${folder}/0.jpg`, `${IMG_BASE}${folder}/1.jpg`] : [],
    video: video ? VIDEO_BASE + video : null,
    author,
  };
}

// Link colado pelo usuário: YouTube vira player embutido; arquivo de vídeo toca direto.
export function parseUserVideo(url) {
  const s = String(url || '').trim();
  if (!/^https?:\/\//i.test(s)) return null;
  const yt = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return { kind: 'youtube', id: yt[1], url: s };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(s)) return { kind: 'file', url: s };
  return { kind: 'link', url: s };
}

export function youtubeSearchUrl(name) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} execução correta`)}`;
}
