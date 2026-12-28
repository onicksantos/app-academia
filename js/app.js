import { GROUPS, groupById } from './catalog.js';
import { state, save, uid, allExercises, exerciseById, exportJson, importJson, resetAll } from './store.js';
import * as S from './stats.js';
import * as SS from './supersets.js';
import * as P from './progression.js';
import * as Theme from './theme.js';
import { SOUND_LIST, playSound, renderWav, wakeAudio } from './sounds.js';
import { APP_VERSION } from './version.js';
import { lineChart } from './charts.js';
import { bodyMapSvg, musclesFor, muscleNames } from './muscles.js';
import { mediaFor, parseUserVideo, youtubeSearchUrl } from './media.js';
import { createDietUi } from './diet-view.js';
import * as Photos from './photos.js';

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const modalRoot = $('#modal-root');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const now = () => Date.now();
const showNum = (n) => String(S.round1(n)).replace('.', ',');
const fmtDay = (iso) =>
  new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.,', ',');
const fmtInt = (n) => Math.round(n).toLocaleString('pt-BR');
const finishedWorkouts = () => state.workouts.filter((w) => w.finishedAt).sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt));

// ---------- ícones ----------
const ICON = {
  barcode: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5v14M7 5v14M13 5v14M21 5v14"/><path d="M10 5v14M17 5v14" stroke-width="3"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>',
  swap: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  fail: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3"><path d="M7 7l10 10M17 7L7 17"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/></svg>',
  sound: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 6l-6 6 6 6"/></svg>',
  fire: '<svg viewBox="0 0 24 24" width="56" height="56"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="#ff7a1a"/><path d="M12 12c.6 1.8 2.5 2.6 2.5 4.8a2.5 2.5 0 0 1-5 0c0-1.4.9-2.3 1.5-2.8 0 .9.4 1.4 1 1.4 0-1.2-.5-2.2 0-3.4z" fill="#ffd43b"/></svg>',
};

function medalSvg(size = 40) {
  return `<svg class="medal-svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M18 0h11l7 22H25z" fill="#e03131"/><path d="M46 0H35l-7 22h11z" fill="#a51d1d"/>
    <circle cx="32" cy="41" r="21" fill="#f08c00"/><circle cx="32" cy="41" r="17" fill="#ffd43b"/>
    <circle cx="32" cy="41" r="17" fill="none" stroke="#fff3bf" stroke-width="1.5" stroke-dasharray="3 4" opacity=".7"/>
    <path d="M32 29.5l3.5 7.1 7.8 1.1-5.6 5.5 1.3 7.8L32 47.3 25 51l1.3-7.8-5.6-5.5 7.8-1.1z" fill="#e8590c"/>
  </svg>`;
}

// ---------- atualização automática (só no app instalado) ----------
const { LiveUpdate, Backup, RestTimer, PhotoReminder, CameraAccess } = window.Capacitor?.Plugins || {};
const APK_URL = 'https://github.com/onicksantos/app-academia/releases/latest';
const CHECK_EVERY_MS = 30 * 60000;
let update = { state: 'CURRENT', version: APP_VERSION }; // CHECKING, CURRENT, READY, NEEDS_APK ou ERROR
let lastCheck = 0;

function showUpdate(next) {
  update = next;
  if (['', 'ajustes'].includes(route().name)) render();
}
async function checkUpdate() {
  if (!LiveUpdate || update.state === 'CHECKING') return;
  const before = update;
  lastCheck = now();
  showUpdate({ ...before, state: 'CHECKING' });
  try {
    showUpdate(await LiveUpdate.check());
  } catch {
    // sem internet: uma versão já baixada continua valendo
    showUpdate(before.state === 'READY' ? before : { ...before, state: 'ERROR' });
  }
}
// Avisa o Android que a tela abriu (senão ele volta para a versão anterior) e procura novidade.
async function startUpdates() {
  if (!LiveUpdate) return;
  await LiveUpdate.ready();
  checkUpdate();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && now() - lastCheck > CHECK_EVERY_MS) checkUpdate();
  });
}
function updateBanner() {
  if (update.state === 'READY') {
    return `<button class="card cta live" data-act="update-apply"><span class="pulse"></span><div><b>Versão ${esc(update.version)} pronta</b><small>Toque pra atualizar agora. Seus dados continuam.</small></div><span class="cta-go">Atualizar</span></button>`;
  }
  if (update.state === 'NEEDS_APK') {
    return `<a class="card cta live" href="${APK_URL}" target="_blank" rel="noopener"><span class="pulse"></span><div><b>Versão ${esc(update.version)} disponível</b><small>Essa precisa ser baixada e instalada por cima.</small></div><span class="cta-go">Baixar</span></a>`;
  }
  return '';
}
function updateSection() {
  const status = {
    CHECKING: 'Procurando atualização...',
    CURRENT: 'Você está na versão mais nova.',
    READY: '',
    NEEDS_APK: '',
    ERROR: 'Não consegui procurar agora. Confira a internet e tente de novo.',
  }[update.state];
  return `<h2 class="sec">Atualização</h2>
  ${updateBanner()}
  <div class="card">
    <p class="opt-title">Versão ${APP_VERSION}</p>
    <p class="muted small">${LiveUpdate ? `${status} O app procura sozinho quando você abre.` : 'No navegador, a versão nova entra sozinha ao abrir com internet.'}</p>
    ${LiveUpdate ? `<button class="btn ghost sm" data-act="update-check" ${update.state === 'CHECKING' ? 'disabled' : ''}>Procurar atualização</button>` : ''}
  </div>`;
}

// ---------- cores ----------
let theme = null;
// `preview` mostra uma cor sem gravar nada, enquanto o usuário mexe no seletor.
function applyTheme(preview = null) {
  const { accent, bg } = { ...state.settings, ...preview };
  theme = Theme.buildTheme(accent, bg);
  const root = document.documentElement;
  root.style.cssText = Object.entries(theme.vars)
    .map(([k, v]) => `--${k}: ${v}`)
    .join('; ');
  $('meta[name="theme-color"]').content = theme.vars.bg;
  if (preview) return;
  localStorage.setItem('academia.theme', root.style.cssText);
  // no APK, as barras de cima e de baixo do Android acompanham o fundo
  window.Capacitor?.Plugins?.SystemBars?.set({ color: theme.vars.bg, light: theme.light })?.catch(() => {});
}
// Cor de gráfico que não some no fundo escolhido.
const chartColor = (c) => Theme.ensureContrast(c, [theme.vars.surface], 2.6);

// ---------- helpers de PR / medalha ----------
const prOf = (exId) => S.personalRecord(state.workouts, exId);
function medalOf(exId) {
  return (
    S.activeMedals(state.medals, now(), state.settings.medalDays)
      .filter((m) => m.exerciseId === exId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null
  );
}
function prBadge(exId) {
  const pr = prOf(exId);
  if (!pr) return '';
  const m = medalOf(exId);
  return `<div class="pr-line ${m ? 'has-medal' : ''}">${m ? medalSvg(22) : '<span class="pr-tag">PR</span>'}
    <span>${m ? 'Novo PR' : 'Seu PR'}: <b>${esc(S.formatPr(pr))}</b></span></div>`;
}

// "60×10"; série com falha sai riscada e a de aquecimento sai marcada com AQ.
const WARM_TAG = '<span class="aq">AQ</span>';
const setText = (s) => {
  const txt = `${showNum(s.weight)}×${s.reps}`;
  return s.failed ? `<s class="failed">${txt}</s>` : s.warmup ? `<span class="warm">${WARM_TAG} ${txt}</span>` : txt;
};
const failText = (n) => (n ? ` · ${n} falha${n > 1 ? 's' : ''}` : '');

// Miniatura branca com o boneco e os músculos do exercício.
function thumb(ex, size = 52, open = true) {
  const svg = bodyMapSvg(ex, { size });
  return open
    ? `<button class="thumb" data-act="go" data-to="exercicio/${esc(ex.id)}" aria-label="Ver execução">${svg}</button>`
    : `<span class="thumb">${svg}</span>`;
}
function exTitle(ex, sub) {
  return `<button class="item-title" data-act="go" data-to="exercicio/${esc(ex.id)}"><b>${esc(ex.name)}</b><small>${sub}</small></button>`;
}

// ---------- UI base ----------
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

let modalOnClose = null;
function openModal(html, { onClose } = {}) {
  if (modalOnClose) {
    const f = modalOnClose;
    modalOnClose = null;
    f();
  }
  modalRoot.innerHTML = `<div class="backdrop" data-act="backdrop">${html}</div>`;
  document.body.classList.add('modal-open');
  modalOnClose = onClose || null;
}
function closeModal() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('modal-open');
  const f = modalOnClose;
  modalOnClose = null;
  if (f) f();
}

function sheet(title, body, foot = '') {
  return `<div class="sheet"><div class="sheet-head"><h3>${title}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${ICON.close}</button></div>
    <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
}

let confirmResolve = null;
function confirmModal(title, text, yesLabel = 'Confirmar', { danger = false, checkbox = null } = {}) {
  return new Promise((resolve) => {
    openModal(
      sheet(
        esc(title),
        `<p class="muted">${esc(text)}</p>${checkbox ? `<label class="check-label"><input type="checkbox" id="confirm-check" checked> ${esc(checkbox)}</label>` : ''}`,
        `<button class="btn ghost" data-act="confirm-no">Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" data-act="confirm-yes">${esc(yesLabel)}</button>`,
      ),
      { onClose: () => confirmResolve && confirmResolve(false) },
    );
    confirmResolve = (v) => {
      confirmResolve = null;
      resolve(v);
    };
  });
}

function header(title, { back = null, right = '' } = {}) {
  const backAct = back === 'back' ? 'data-act="back"' : `data-act="go" data-to="${back}"`;
  return `<header class="top">${back !== null ? `<button class="icon-btn" ${backAct} aria-label="Voltar">${ICON.back}</button>` : ''}
    <h1>${title}</h1><div class="top-right">${right}</div></header>`;
}

// ---------- roteamento ----------
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [name = '', id = ''] = h.split('/');
  return { name, id: decodeURIComponent(id) };
}
const go = (path) => {
  location.hash = `#/${path}`;
};

const NAV_OF = { '': '', rotinas: 'rotinas', rotina: 'rotinas', treino: '', exercicios: 'exercicios', exercicio: 'exercicios', evolucao: 'evolucao', peso: 'peso', dieta: 'dieta', 'dieta-meta': 'dieta', 'dieta-plano': 'dieta', 'dieta-evolucao': 'dieta', ajustes: '' };

let lastRouteKey = '';
function render() {
  const r = route();
  const key = `${r.name}/${r.id}`;
  const y = window.scrollY;
  const view = VIEWS[r.name] || VIEWS[''];
  app.innerHTML = view(r.id);
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (NAV_OF[r.name] ?? '')));
  renderRestBar();
  window.scrollTo(0, key === lastRouteKey ? y : 0);
  lastRouteKey = key;
}

// ---------- Início ----------
function viewHome() {
  const st = S.weeklyStreak(state.workouts, state.settings.weeklyGoal, now());
  const days = S.trainedWeekdays(state.workouts, now());
  const todayIdx = (new Date().getDay() + 6) % 7;
  const labels = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const missing = Math.max(0, st.goal - st.thisWeekCount);
  const streakMsg = st.thisWeekMet
    ? 'Meta da semana batida! Sequência garantida.'
    : st.current > 0
      ? `Falta${missing > 1 ? 'm' : ''} ${missing} treino${missing > 1 ? 's' : ''} esta semana pra manter a sequência.`
      : `Treine ${st.goal}× esta semana pra começar sua sequência.`;

  const medals = S.activeMedals(state.medals, now(), state.settings.medalDays).sort((a, b) => new Date(b.date) - new Date(a.date));
  const recent = finishedWorkouts().slice(0, 4);
  const bw = S.bodyweightSummary(state.bodyweights);
  const w = state.activeWorkout;
  const hello = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  return `${header(`${hello}!`, { right: `<button class="icon-btn" data-act="go" data-to="ajustes" aria-label="Ajustes">${ICON.gear}</button>` })}
  <section class="card streak-card">
    <div class="streak-main">${ICON.fire}<div><div class="streak-num">${st.current}</div><div class="streak-lbl">semana${st.current === 1 ? '' : 's'} seguida${st.current === 1 ? '' : 's'}</div></div>
      <div class="streak-best">Recorde<br><b>${st.best}</b></div></div>
    <div class="week-dots">${labels
      .map((l, i) => `<div class="wd ${days.has(i) ? 'on' : ''} ${i === todayIdx ? 'today' : ''}"><span>${days.has(i) ? ICON.check : ''}</span><small>${l}</small></div>`)
      .join('')}</div>
    <div class="streak-bar"><div style="width:${Math.min(100, (st.thisWeekCount / st.goal) * 100)}%"></div></div>
    <p class="streak-msg">${st.thisWeekCount}/${st.goal} treinos esta semana · ${streakMsg}</p>
  </section>

  ${
    w
      ? `<button class="card cta live" data-act="go" data-to="treino"><span class="pulse"></span><div><b>Treino em andamento</b><small>${esc(w.routineName)} · desde ${new Date(w.startedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></div><span class="cta-go">Continuar</span></button>`
      : `<button class="btn primary big" data-act="start-pick">Iniciar treino</button>`
  }

  ${updateBanner()}
  ${photoBanner()}
  ${
    medals.length
      ? `<h2 class="sec">Medalhas ativas</h2><div class="medal-row">${medals
          .map((m) => {
            const left = S.medalExpiresInDays(m, now(), state.settings.medalDays);
            return `<button class="medal-card" data-act="go" data-to="evolucao/${esc(m.exerciseId)}">${medalSvg(46)}<b>${esc(exerciseById(m.exerciseId).name)}</b>
              <span>${esc(S.formatPr(m))}</span><small>some em ${left} dia${left === 1 ? '' : 's'}</small></button>`;
          })
          .join('')}</div>`
      : ''
  }

  ${diet.homeCard()}

  <h2 class="sec">Últimos treinos</h2>
  ${
    recent.length
      ? recent
          .map((wk) => {
            const t = S.workoutTotals(wk);
            const md = state.medals.filter((m) => m.workoutId === wk.id).length;
            return `<button class="card row-card" data-act="workout-detail" data-id="${wk.id}"><div><b>${esc(wk.routineName)}</b><small>${fmtDay(wk.finishedAt)} · ${wk.entries.length} exercícios · ${t.sets} séries${failText(t.failed)} · ${fmtInt(t.volume)} kg</small></div>${md ? `<span class="mini-medal">${medalSvg(26)}${md > 1 ? `×${md}` : ''}</span>` : ''}</button>`;
          })
          .join('')
      : '<p class="empty">Nenhum treino registrado ainda. Monte uma rotina e comece!</p>'
  }

  <h2 class="sec">Peso corporal</h2>
  <button class="card row-card" data-act="go" data-to="peso">${
    bw
      ? `<div><b>${S.formatKg(bw.last.kg)}</b><small>${bw.sorted.length > 1 ? `${bw.change > 0 ? '+' : ''}${showNum(bw.change)} kg desde ${fmtDay(bw.first.date + 'T12:00')}` : 'primeiro registro'}</small></div>`
      : '<div><b>Registrar peso</b><small>Acompanhe sua evolução na balança</small></div>'
  }<span class="cta-go">›</span></button>`;
}

function openStartSheet() {
  if (state.activeWorkout) return go('treino');
  const body = state.routines.length
    ? state.routines
        .map(
          (r) =>
            `<button class="card row-card" data-act="start-workout" data-id="${r.id}"><div><b>${esc(r.name)}</b><small>${r.items.length} exercício${r.items.length === 1 ? '' : 's'}</small></div><span class="cta-go">›</span></button>`,
        )
        .join('')
    : '<p class="muted">Você ainda não tem rotinas.</p>';
  openModal(
    sheet(
      'Qual treino hoje?',
      body,
      `<button class="btn ghost" data-act="start-workout" data-id="">Treino livre</button><button class="btn primary" data-act="new-routine">Nova rotina</button>`,
    ),
  );
}

const newSet = (weight, reps, warmup = false) => ({ weight, reps, done: false, failed: false, pr: false, warmup });

function startWorkout(routineId) {
  const r = state.routines.find((x) => x.id === routineId);
  state.activeWorkout = {
    id: uid(),
    routineId: r ? r.id : null,
    routineName: r ? r.name : 'Treino livre',
    startedAt: new Date().toISOString(),
    entries: r
      ? r.items.map((it) => ({
          exerciseId: it.exerciseId,
          itemId: it.id,
          rest: it.rest,
          ss: it.ss,
          goal: it.goal,
          sets: [...(it.warmups || []).map((s) => newSet(s.weight, s.reps, true)), ...Array.from({ length: it.sets }, () => newSet(it.weight, it.reps))],
        }))
      : [],
  };
  save();
  closeModal();
  go('treino');
}

// ---------- Carga dinâmica ----------
const dynamicRange = (it, ex) => (state.settings.dynamicLoad ? P.rangeOf(it, ex) : null);
function raiseGoals() {
  if (state.settings.dynamicLoad && P.raiseToRecords(state.routines, state.workouts, exerciseById)) save();
}
// Meta escolhida à mão vale mais que o histórico de antes dela.
function manualTarget(it) {
  it.goal = null;
  it.since = new Date().toISOString();
}
const loadText = (t) => (t.weight > 0 ? `${showNum(t.weight)} kg × ${t.reps}` : `${t.reps} reps`);
// Exercício acrescentado agora: a meta sai do que foi feito na última vez.
function startingTarget(exId) {
  const ex = exerciseById(exId);
  const range = P.rangeOf(null, ex);
  const last = state.settings.dynamicLoad && S.lastAttempt(state.workouts, exId);
  const next = last && P.nextTarget(last.sets.map((s) => ({ ...s, done: !s.failed })), ex, null, P.bestRecord(state.workouts, ex));
  if (next) return { weight: next.weight, reps: next.reps };
  const best = S.lastSession(state.workouts, exId);
  return best ? { weight: best.maxWeight, reps: best.bestReps } : { weight: 0, reps: range ? range[0] : 10 };
}
// Aviso no treino de por que a meta é essa.
function goalLine(goal) {
  if (!goal || !state.settings.dynamicLoad) return '';
  if (goal.kind === 'hold') return `<p class="goal-line"><span>Meta: <b>${loadText(goal)}</b>. Feche todas as séries sem falhar pra subir.</span></p>`;
  const lighter = goal.kind === 'weight' && goal.weight < goal.from.weight;
  return `<p class="goal-line up">${ICON.up}<span>${lighter ? 'Menos ajuda' : goal.kind === 'weight' ? 'Subiu a carga' : 'Subiram as repetições'}: ${loadText(goal.from)} → <b>${loadText(goal)}</b></span></p>`;
}
function progressionPicker(it, ex) {
  if (!state.settings.dynamicLoad) return '';
  const range = P.rangeOf(it, ex);
  const auto = P.defaultRange(ex);
  const name = ([a, b]) => `${a} a ${b} reps`;
  const opt = (value, label, on) => `<option value="${value}" ${on ? 'selected' : ''}>${label}</option>`;
  const picked = String(it.range || '');
  const ranges = `<label class="rest-pick"><span>Carga dinâmica</span><select data-input="item-range" data-item="${it.id}">${opt('', auto ? `Padrão (${name(auto)})` : 'Padrão (desligada)', !picked)}${P.RANGES.map((r) => opt(r.join(), name(r), r.join() === picked)).join('')}${auto ? opt('off', 'Desligada', picked === 'off') : ''}</select></label>`;
  if (!range) return ranges;
  const next = P.nextIfDone(it, ex);
  const steps = it.weight > 0
    ? `<label class="rest-pick"><span>${P.isAssisted(ex) ? 'Tirar de ajuda' : 'Subir a carga em'}</span><select data-input="item-load-step" data-item="${it.id}">${opt('', `Padrão (${showNum(P.defaultLoadStep(ex, it.weight))} kg)`, !it.loadStep)}${P.LOAD_STEPS.map((n) => opt(n, `${showNum(n)} kg`, n === it.loadStep)).join('')}</select></label>`
    : '';
  return `${ranges}${steps}<p class="hint plan">Fechando todas as séries sem falhar, o próximo treino vai pra ${loadText(next)}.</p>`;
}

// ---------- Rotinas ----------
function viewRoutines() {
  return `${header('Rotinas')}
  ${
    state.routines.length
      ? state.routines
          .map(
            (r) => `<div class="card routine-card">
      <button class="routine-open" data-act="go" data-to="rotina/${r.id}"><b>${esc(r.name)}</b>
        <small>${r.items.length ? SS.blocksOf(r.items).map((b) => b.map((x) => esc(exerciseById(x.item.exerciseId).name)).join(' + ')).join(' · ') : 'Sem exercícios ainda'}</small></button>
      <div class="routine-actions"><button class="btn ghost sm" data-act="go" data-to="rotina/${r.id}">Editar</button><button class="btn primary sm" data-act="start-workout" data-id="${r.id}">Iniciar</button></div>
    </div>`,
          )
          .join('')
      : '<p class="empty">Crie sua primeira rotina: escolha os exercícios no acervo e defina séries, repetições e carga.</p>'
  }
  <button class="btn primary big" data-act="new-routine">+ Nova rotina</button>`;
}

function newRoutine() {
  const r = { id: uid(), name: `Treino ${String.fromCharCode(65 + (state.routines.length % 26))}`, items: [], createdAt: new Date().toISOString() };
  state.routines.push(r);
  save();
  closeModal();
  go(`rotina/${r.id}`);
}

function stepper(label, value, field, itemId, display) {
  return `<div class="stepper"><label>${label}</label><div class="stepper-row">
    <button class="step-btn" data-act="step" data-item="${itemId}" data-field="${field}" data-delta="-1">−</button>
    <input class="step-in" inputmode="decimal" data-input="item-field" data-item="${itemId}" data-field="${field}" value="${display ?? value}">
    <button class="step-btn" data-act="step" data-item="${itemId}" data-field="${field}" data-delta="1">+</button></div></div>`;
}

const REST_OPTIONS = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];

// Seletor de descanso. Com withDefault, a primeira opção segue o padrão de Ajustes (valor vazio).
function restSelect(value, attrs, withDefault, label = 'Descanso entre séries') {
  const list = Number.isFinite(value) && !REST_OPTIONS.includes(value) ? [...REST_OPTIONS, value].sort((a, b) => a - b) : REST_OPTIONS;
  const first = withDefault ? `<option value="">Padrão (${S.formatRest(state.settings.restSeconds)})</option>` : '';
  return `<label class="rest-pick"><span>${label}</span><select ${attrs}>${first}${list
    .map((s) => `<option value="${s}" ${s === value ? 'selected' : ''}>${S.formatRest(s)}</option>`)
    .join('')}</select></label>`;
}

function setRest(target, raw) {
  if (raw === '') delete target.rest;
  else target.rest = Number(raw);
}

// Cabeçalho do biset, botão de separar e botão de juntar com o exercício de baixo (rotina e treino usam os mesmos).
const letter = (i) => String.fromCharCode(65 + i);
const blockRestLabel = (size) => `Descanso depois do ${SS.blockName(size).toLowerCase()}`.replace('do série', 'da série');
function blockHead(size, act, attrs) {
  return `<div class="ss-head"><span class="ss-tag">${ICON.link}${SS.blockName(size)}</span><small>um seguido do outro, sem descanso</small>
    <button class="btn ghost sm" data-act="${act}" ${attrs}>Separar</button></div>`;
}
function joinButton(size, act, attrs) {
  return `<button class="join" data-act="${act}" ${attrs}>${ICON.link} Juntar em ${SS.blockName(size).toLowerCase()}</button>`;
}

// Séries de aquecimento do exercício na rotina: cada uma com a sua carga e repetições.
function warmupList(it) {
  const rows = (it.warmups || [])
    .map(
      (s, i) => `<div class="set-row warm plan"><span class="set-n">${WARM_TAG}</span>
        <input class="set-in" inputmode="decimal" data-input="item-warmup" data-item="${it.id}" data-s="${i}" data-field="weight" value="${showNum(s.weight)}" aria-label="Carga do aquecimento em kg">
        <input class="set-in" inputmode="numeric" data-input="item-warmup" data-item="${it.id}" data-s="${i}" data-field="reps" value="${s.reps}" aria-label="Repetições do aquecimento">
        <button class="icon-btn sm danger" data-act="item-warmup-remove" data-item="${it.id}" data-s="${i}" aria-label="Remover aquecimento">${ICON.trash}</button></div>`,
    )
    .join('');
  return `${rows ? `<div class="set-list"><div class="set-head plan"><span></span><span>kg</span><span>reps</span><span></span></div>${rows}</div>` : ''}
    <button class="add-warm" data-act="item-warmup-add" data-item="${it.id}">+ Série de aquecimento</button>`;
}

function viewRoutine(id) {
  const r = state.routines.find((x) => x.id === id);
  if (!r) return `${header('Rotina', { back: 'rotinas' })}<p class="empty">Rotina não encontrada.</p>`;
  const itemHtml = (it, i, tag) => {
      const ex = exerciseById(it.exerciseId);
      const g = groupById(ex.group);
      const pr = prOf(it.exerciseId);
      const above = pr && S.beatsPr({ weight: it.weight, reps: it.reps }, pr);
      return `<div class="item">
      <div class="item-head">${tag ? `<span class="ss-letter">${tag}</span>` : ''}${thumb(ex)}
        ${exTitle(ex, `${esc(g.name)}${ex.equipment ? ` · ${esc(ex.equipment)}` : ''}`)}
        <div class="item-tools">
          <button class="icon-btn sm" data-act="item-move" data-item="${it.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${ICON.up}</button>
          <button class="icon-btn sm" data-act="item-move" data-item="${it.id}" data-dir="1" ${i === r.items.length - 1 ? 'disabled' : ''} aria-label="Descer">${ICON.down}</button>
          <button class="icon-btn sm danger" data-act="item-remove" data-item="${it.id}" aria-label="Remover">${ICON.trash}</button>
        </div></div>
      ${prBadge(it.exerciseId)}
      <div class="steppers">${stepper('Séries', it.sets, 'sets', it.id)}${stepper('Reps', it.reps, 'reps', it.id)}${stepper('Carga (kg)', it.weight, 'weight', it.id, showNum(it.weight))}</div>
      ${progressionPicker(it, ex)}
      ${warmupList(it)}
      ${tag ? '' : restSelect(it.rest, `data-input="item-rest" data-item="${it.id}"`, true)}
      ${above ? `<p class="hint gold">Acima do seu PR. Bate isso no treino e ganha a medalha 🏅</p>` : ''}
    </div>`;
  };
  const blocks = SS.blocksOf(r.items);
  const items = blocks
    .map((b, bi) => {
      const first = b[0].item;
      const card =
        b.length === 1
          ? `<div class="card">${itemHtml(first, b[0].index, '')}</div>`
          : `<div class="card ss">${blockHead(b.length, 'item-split', `data-item="${first.id}"`)}${b.map((x, k) => itemHtml(x.item, x.index, letter(k))).join('')}
      ${restSelect(first.rest, `data-input="item-rest" data-item="${first.id}"`, true, blockRestLabel(b.length))}</div>`;
      return card + (blocks[bi + 1] ? joinButton(b.length + blocks[bi + 1].length, 'item-join', `data-item="${first.id}"`) : '');
    })
    .join('');
  return `${header('Editar rotina', { back: 'rotinas' })}
  <label class="field"><span>Nome da rotina</span><input data-input="routine-name" data-id="${r.id}" value="${esc(r.name)}" maxlength="40"></label>
  ${items || '<p class="empty">Nenhum exercício ainda. Adicione do acervo.</p>'}
  <button class="btn ghost big" data-act="routine-add" data-id="${r.id}">+ Adicionar exercícios</button>
  <div class="row-btns"><button class="btn danger" data-act="routine-delete" data-id="${r.id}">Excluir rotina</button>
  <button class="btn primary" data-act="start-workout" data-id="${r.id}" ${r.items.length ? '' : 'disabled'}>Iniciar treino</button></div>`;
}

// No biset as voltas são as mesmas para todos os exercícios.
function setRounds(r, it, n) {
  for (const { item } of SS.blockAt(r.items, r.items.indexOf(it))) item.sets = clamp(n, 1, 20);
}

const currentRoutine = () => state.routines.find((x) => x.id === route().id);

// ---------- Seletor de exercícios ----------
let picker = null;
// swapId: exercício que vai ser substituído; nesse caso só dá para escolher um.
function openPicker(onDone, preselected = [], swapId = null) {
  picker = { selected: new Set(preselected), q: '', group: swapId ? exerciseById(swapId).group : '', onDone, swapId };
  openModal(
    `<div class="sheet tall"><div class="sheet-head"><h3>${swapId ? `Substituir ${esc(exerciseById(swapId).name)}` : 'Acervo de exercícios'}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${ICON.close}</button></div>
    <div class="sheet-body"><input class="search" placeholder="Buscar exercício..." data-input="picker-q" autocomplete="off">
    <div class="chips" id="picker-chips"></div><div id="picker-list"></div></div>
    <div class="sheet-foot wrap"><button class="btn ghost" data-act="picker-ss" id="picker-ss" hidden></button><button class="btn ghost" data-act="custom-new" data-from="picker">Criar exercício</button><button class="btn primary" data-act="picker-done" id="picker-done">Adicionar</button></div></div>`,
    { onClose: () => (picker = null) },
  );
  renderPicker();
  $('#picker-chips .on').scrollIntoView({ inline: 'center', block: 'nearest' });
}

function filterExercises(q, group) {
  const words = normalizeText(q).split(/\s+/).filter(Boolean);
  const phrase = words.join(' ');
  // nome igual ao digitado primeiro, depois nome com as mesmas palavras, por último outros nomes/equipamento
  const rank = (e) => {
    const name = normalizeText(e.name);
    return name.includes(phrase) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2;
  };
  const found = allExercises().filter((e) => {
    if (group && e.group !== group) return false;
    if (!words.length) return true;
    // "polia" e "cabo" são o mesmo equipamento; busca por palavras, em qualquer ordem
    const hay = normalizeText(`${e.name} ${e.equipment || ''} ${e.aliases || ''} ${groupById(e.group).name}`).replace(/\bcabo\b/g, 'cabo polia').replace(/\bpolia\b/g, 'polia cabo');
    return words.every((w) => hay.includes(w));
  });
  return words.length ? found.sort((a, b) => rank(a) - rank(b)) : found;
}
function normalizeText(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function chipsHtml(active, act) {
  return [`<button class="chip ${!active ? 'on' : ''}" data-act="${act}" data-group="">Todos</button>`]
    .concat(GROUPS.map((g) => `<button class="chip ${active === g.id ? 'on' : ''}" data-act="${act}" data-group="${g.id}" style="--c:${g.color}">${g.name}</button>`))
    .join('');
}

function renderPicker() {
  if (!picker) return;
  $('#picker-chips').innerHTML = chipsHtml(picker.group, 'picker-group');
  const list = filterExercises(picker.q, picker.group).filter((e) => e.id !== picker.swapId);
  $('#picker-list').innerHTML = list.length
    ? list
        .map((e) => {
          const g = groupById(e.group);
          const on = picker.selected.has(e.id);
          const pr = prOf(e.id);
          return `<button class="pick ${on ? 'on' : ''}" data-act="picker-toggle" data-ex="${esc(e.id)}">${thumb(e, 46, false)}
          <span class="pick-txt"><b>${esc(e.name)}</b><small>${esc(g.name)}${pr ? ` · PR ${esc(S.formatPr(pr))}` : ''}${medalOf(e.id) ? ' 🏅' : ''}</small></span><span class="pick-check">${on ? ICON.check : ''}</span></button>`;
        })
        .join('')
    : `<p class="empty">Nada encontrado. Use "Criar exercício" pra adicionar o seu.</p>`;
  const n = picker.selected.size;
  const btn = $('#picker-done');
  btn.textContent = picker.swapId ? 'Substituir' : n ? `Adicionar (${n})` : 'Adicionar';
  btn.disabled = !n;
  const ssBtn = $('#picker-ss');
  ssBtn.hidden = n < 2;
  ssBtn.innerHTML = `${ICON.link} Adicionar como ${SS.blockName(n).toLowerCase()}`;
}

function finishPicker(asBlock) {
  const ids = [...picker.selected];
  const cb = picker.onDone;
  closeModal();
  cb(ids, asBlock);
}

function addToRoutine(routineId, ids, asBlock) {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r) return;
  const ss = asBlock ? { ss: uid() } : {};
  for (const exId of ids) {
    r.items.push({ id: uid(), exerciseId: exId, sets: 3, ...startingTarget(exId), goal: null, ...ss });
  }
  save();
  render();
}

function addToWorkout(ids, asBlock) {
  const w = state.activeWorkout;
  if (!w) return;
  const ss = asBlock ? { ss: uid() } : {};
  for (const exId of ids) {
    const { weight, reps } = startingTarget(exId);
    w.entries.push({ exerciseId: exId, sets: Array.from({ length: 3 }, () => newSet(weight, reps)), ...ss });
  }
  save();
  render();
}

// Vale só para o treino de hoje: a rotina continua como está.
function swapInWorkout(entry, exId) {
  const { entries } = state.activeWorkout;
  const { weight, reps } = startingTarget(exId);
  const kept = SS.swapExercise(entries, entries.indexOf(entry), exId, (s) => (s.warmup ? newSet(S.warmupWeight(weight), s.reps, true) : newSet(weight, reps)));
  save();
  render();
  toast(`Trocado por ${exerciseById(exId).name}.${kept ? ` ${kept === 1 ? 'A série já marcada continua' : `As ${kept} séries já marcadas continuam`} no exercício anterior.` : ''}`);
}

function openCustomForm(fromPicker) {
  const saved = picker;
  const q = saved ? saved.q : '';
  const opts = GROUPS.map((g) => `<option value="${g.id}" ${saved && saved.group === g.id ? 'selected' : ''}>${g.name}</option>`).join('');
  openModal(
    sheet(
      'Novo exercício',
      `<label class="field"><span>Nome</span><input id="cx-name" maxlength="50" value="${esc(q)}" placeholder="Ex.: Remada articulada"></label>
       <label class="field"><span>Grupo muscular</span><select id="cx-group">${opts}</select></label>
       <label class="field"><span>Equipamento (opcional)</span><input id="cx-eq" maxlength="30" placeholder="Máquina, cabo, halteres..."></label>`,
      `<button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn primary" data-act="custom-save">Salvar</button>`,
    ),
  );
  customCtx = fromPicker && saved ? saved : null;
  setTimeout(() => $('#cx-name')?.focus(), 50);
}
let customCtx = null;

function saveCustom() {
  const name = $('#cx-name').value.trim();
  if (!name) return toast('Dê um nome ao exercício');
  if (allExercises().some((e) => normalizeText(e.name) === normalizeText(name))) return toast('Já existe um exercício com esse nome');
  const ex = { id: `custom-${uid()}`, name, group: $('#cx-group').value, equipment: $('#cx-eq').value.trim(), custom: true };
  state.customExercises.push(ex);
  save();
  const ctx = customCtx;
  customCtx = null;
  if (ctx) {
    openPicker(ctx.onDone, ctx.swapId ? [ex.id] : [...ctx.selected, ex.id], ctx.swapId);
  } else {
    closeModal();
    render();
  }
  toast('Exercício criado');
}

// ---------- Treino em andamento ----------
function viewWorkout() {
  const w = state.activeWorkout;
  if (!w) return `${header('Treino')}<p class="empty">Nenhum treino em andamento.</p><button class="btn primary big" data-act="start-pick">Iniciar treino</button>`;
  const sets = w.entries.flatMap((e) => e.sets).filter((s) => !s.warmup);
  const total = sets.length;
  const done = sets.filter((s) => s.done).length;
  const failed = sets.filter((s) => s.failed).length;
  const mins = Math.max(0, Math.floor((now() - new Date(w.startedAt)) / 60000));

  const head = (e, ei, tag) => {
    const ex = exerciseById(e.exerciseId);
    const last = S.lastAttempt(state.workouts, e.exerciseId);
    const prToday = e.sets.some((s) => s.done && s.pr);
    return `<div class="item-head">${tag ? `<span class="ss-letter">${tag}</span>` : ''}${thumb(ex)}
        ${exTitle(ex, last ? `Última vez: ${last.sets.map(setText).join(', ')}` : 'Primeira vez nesse exercício')}
        <button class="icon-btn sm danger" data-act="entry-remove" data-e="${ei}" aria-label="Remover exercício">${ICON.trash}</button></div>
      ${prToday ? '<div class="pr-line has-medal">' + medalSvg(22) + '<span><b>PR batido hoje!</b></span></div>' : prBadge(e.exerciseId)}${goalLine(e.goal)}
      <div class="entry-tools"><button class="icon-btn sm" data-act="entry-move" data-e="${ei}" data-dir="-1" ${ei === 0 ? 'disabled' : ''} aria-label="Subir">${ICON.up}</button><button class="icon-btn sm" data-act="entry-move" data-e="${ei}" data-dir="1" ${ei === w.entries.length - 1 ? 'disabled' : ''} aria-label="Descer">${ICON.down}</button><button class="btn ghost sm" data-act="entry-swap" data-e="${ei}">${ICON.swap} Substituir</button></div>`;
  };
  const row = (e, ei, si, label, isNext = false) => {
    const s = e.sets[si];
    return `<div class="set-row ${s.warmup ? 'warm' : ''} ${s.done ? 'done' : ''} ${s.failed ? 'failed' : ''} ${s.pr ? 'is-pr' : ''} ${isNext ? 'next' : ''}">
        <button class="set-n" data-act="set-warmup" data-e="${ei}" data-s="${si}" aria-label="Série de aquecimento" aria-pressed="${s.warmup ? 'true' : 'false'}">${s.pr ? medalSvg(22) : label}</button>
        <input class="set-in" inputmode="decimal" data-input="set-weight" data-e="${ei}" data-s="${si}" value="${showNum(s.weight)}" aria-label="Carga em kg">
        <input class="set-in" inputmode="numeric" data-input="set-reps" data-e="${ei}" data-s="${si}" value="${s.reps}" aria-label="Repetições">
        ${s.warmup ? '<span></span>' : `<button class="check fail ${s.failed ? 'on' : ''}" data-act="set-fail" data-e="${ei}" data-s="${si}" aria-label="Falhei nessa série" aria-pressed="${s.failed ? 'true' : 'false'}">${ICON.fail}</button>`}
        <button class="check ${s.done ? 'on' : ''}" data-act="set-done" data-e="${ei}" data-s="${si}" aria-label="Série feita" aria-pressed="${s.done ? 'true' : 'false'}">${ICON.check}</button></div>`;
  };
  const setHead = '<div class="set-head"><span></span><span>kg</span><span>reps</span><span>falhei</span><span>feita</span></div>';

  const blocks = SS.blocksOf(w.entries);
  const entries = blocks
    .map((b, bi) => {
      const { item: first, index: fi } = b[0];
      const isBlock = b.length > 1;
      const rounds = SS.roundsOf(b);
      let rows = '';
      let nextFound = false;
      for (const { warmup, n, cells } of rounds) {
        if (isBlock) rows += `<div class="round ${warmup ? 'warm' : ''}">${warmup ? 'Aquecimento' : 'Série'} ${n + 1}</div>`;
        for (const { index, k, si } of cells) {
          const e = w.entries[index];
          const isNext = isBlock && !nextFound && SS.isPending(e.sets[si]);
          if (isNext) nextFound = true;
          rows += row(e, index, si, isBlock ? letter(k) : warmup ? 'AQ' : n + 1, isNext);
        }
      }
      const prToday = b.some((x) => x.item.sets.some((s) => s.done && s.pr));
      const card = `<div class="card entry ${isBlock ? 'ss' : ''} ${prToday ? 'pr-today' : ''}">
      ${isBlock ? blockHead(b.length, 'entry-split', `data-e="${fi}"`) : ''}
      ${b.map((x, k) => `<div class="item">${head(x.item, x.index, isBlock ? letter(k) : '')}</div>`).join('')}
      ${restSelect(first.rest, `data-input="entry-rest" data-e="${fi}"`, true, isBlock ? blockRestLabel(b.length) : undefined)}
      <div class="set-list">${setHead}${rows}</div>
      <div class="row-btns tight"><button class="btn ghost sm" data-act="set-remove" data-e="${fi}" ${rounds.filter((r) => !r.warmup).length <= 1 ? 'disabled' : ''}>− Série</button><button class="btn ghost sm" data-act="set-add" data-e="${fi}">+ Série</button><button class="btn ghost sm warm" data-act="warmup-add" data-e="${fi}">+ Aquecimento</button></div>
    </div>`;
      return card + (blocks[bi + 1] ? joinButton(b.length + blocks[bi + 1].length, 'entry-join', `data-e="${fi}"`) : '');
    })
    .join('');

  return `${header(esc(w.routineName), { back: '' })}
  <div class="workout-meta"><span id="elapsed">${mins} min</span><span>${done}/${total} séries${failText(failed)}</span></div>
  <div class="progress"><div style="width:${total ? (done / total) * 100 : 0}%"></div><div class="failed" style="width:${total ? (failed / total) * 100 : 0}%"></div></div>
  ${entries ? `<p class="muted small warm-tip">Toque no número da série pra marcar como aquecimento ${WARM_TAG}</p>${entries}` : '<p class="empty">Adicione exercícios pra começar.</p>'}
  <button class="btn ghost big" data-act="workout-add">+ Adicionar exercício</button>
  <div class="row-btns"><button class="btn danger" data-act="workout-discard">Descartar</button><button class="btn primary" data-act="workout-finish">Finalizar treino</button></div>`;
}

function readSetInputs(ei, si) {
  const s = state.activeWorkout.entries[ei].sets[si];
  const wIn = document.querySelector(`[data-input="set-weight"][data-e="${ei}"][data-s="${si}"]`);
  const rIn = document.querySelector(`[data-input="set-reps"][data-e="${ei}"][data-s="${si}"]`);
  if (wIn) s.weight = clamp(num(wIn.value), 0, 1000);
  if (rIn) s.reps = clamp(Math.round(num(rIn.value)), 0, 1000);
  return s;
}

// status: 'done' (série completa) ou 'failed' (tentou e não fechou). Tocar de novo no mesmo botão desmarca.
function markSet(ei, si, status) {
  const { entries } = state.activeWorkout;
  const e = entries[ei];
  const s = readSetInputs(ei, si);
  if (s[status]) {
    s[status] = false;
    s.pr = false;
    save();
    return render();
  }
  if (status === 'done' && s.reps <= 0) return toast('Coloque quantas repetições você fez');
  const wasPending = SS.isPending(s);
  const prBefore = prOf(e.exerciseId);
  const isPr = status === 'done' && S.isLivePr(prBefore, e.sets.filter((x) => x.done), s);
  s.done = status === 'done';
  s.failed = status === 'failed';
  s.pr = isPr;
  save();
  render();
  // trocar feita por falha (ou o contrário) é só correção: não mexe no descanso
  if (wasPending) {
    const next = SS.nextInRound(entries, ei, si);
    const restSec = S.restSecondsFor(e, state.settings.restSeconds);
    if (next === null && restSec > 0) startRest(restSec);
    else stopRest();
    const nextMsg = next === null ? '' : `Sem descanso: ${exerciseById(entries[next].exerciseId).name}`;
    if (s.failed) toast(nextMsg ? `Falha anotada. ${nextMsg}` : 'Falha anotada. Ajuste as reps que conseguiu.');
    else if (nextMsg) toast(nextMsg);
  }
  if (isPr) celebrate(exerciseById(e.exerciseId), s, prBefore);
}

// Aquecimento não tem falha nem PR. Voltando a ser série normal já feita, ela pode valer PR.
function toggleWarmup(ei, si) {
  const e = state.activeWorkout.entries[ei];
  const s = readSetInputs(ei, si);
  const prBefore = prOf(e.exerciseId);
  s.warmup = !s.warmup;
  s.failed = false;
  s.pr = s.done && S.isLivePr(prBefore, e.sets.filter((x) => x !== s), s);
  save();
  render();
  toast(s.warmup ? 'Aquecimento: não conta em séries, volume nem PR' : 'Voltou a ser série normal');
  if (s.pr) celebrate(exerciseById(e.exerciseId), s, prBefore);
}

async function finishWorkout() {
  const w = state.activeWorkout;
  const sets = w.entries.flatMap((e) => e.sets);
  if (!sets.some((s) => s.done && !s.warmup)) return toast(sets.some((s) => s.done) ? 'Só o aquecimento não vale: complete uma série normal' : 'Marque pelo menos uma série como feita');
  const pending = sets.filter(SS.isPending).length;
  const failed = sets.filter((s) => s.failed).length;
  const routine = state.routines.find((x) => x.id === w.routineId);
  const auto = (it) => !!dynamicRange(it, exerciseById(it.exerciseId));
  const fixed = !!routine && routine.items.some((it) => !auto(it) && w.entries.some((e) => e.itemId === it.id));
  const res = await confirmModal(
    'Finalizar treino?',
    [
      failed ? `${failed} série${failed > 1 ? 's' : ''} com falha não ${failed > 1 ? 'contam como completas' : 'conta como completa'}.` : '',
      pending ? `${pending} série${pending > 1 ? 's' : ''} sem marcar ${pending > 1 ? 'serão descartadas' : 'será descartada'}.` : '',
    ]
      .filter(Boolean)
      .join(' ') || 'Todas as séries feitas. Mandou bem!',
    'Finalizar',
    { checkbox: fixed ? (state.settings.dynamicLoad ? 'Atualizar as cargas dos exercícios sem carga dinâmica' : 'Atualizar as cargas da rotina com as de hoje') : null },
  );
  if (!res) return;
  const updateRoutine = res === true ? false : res.checked;
  const finished = {
    id: w.id,
    routineId: w.routineId,
    routineName: w.routineName,
    startedAt: w.startedAt,
    finishedAt: new Date().toISOString(),
    entries: w.entries
      .map((e) => ({
        exerciseId: e.exerciseId,
        ss: e.ss,
        skipped: e.sets.filter((s) => !s.warmup && SS.isPending(s)).length + (e.moved || 0),
        sets: e.sets
          .filter((s) => !SS.isPending(s))
          .sort((a, b) => !!b.warmup - !!a.warmup)
          .map((s) => ({ weight: s.weight, reps: s.reps, done: !s.failed, ...(s.failed && { failed: true }), ...(s.warmup && { warmup: true }) })),
      }))
      .filter((e) => e.sets.length),
  };
  SS.dropSingles(finished.entries);
  const medals = S.medalsForWorkout(finished, state.workouts);
  state.workouts.push(finished);
  for (const m of medals) state.medals.push({ ...m, id: uid(), date: finished.finishedAt, workoutId: finished.id });
  const next = [];
  for (const it of routine?.items || []) {
    const e = w.entries.find((x) => x.itemId === it.id);
    if (!e || (!auto(it) && !updateRoutine)) continue;
    if (auto(it)) {
      const ex = exerciseById(it.exerciseId);
      // séries que passaram para o exercício substituto contam como puladas neste
      const moved = Array.from({ length: e.moved || 0 }, () => newSet(it.weight, it.reps));
      const goal = P.nextTarget([...e.sets, ...moved], ex, it, P.bestRecord(state.workouts, ex, it, routine.id));
      if (goal) {
        Object.assign(it, { weight: goal.weight, reps: goal.reps, goal });
        next.push({ exerciseId: it.exerciseId, goal });
      }
    } else {
      const best = S.bestSetOf(e.sets);
      if (best) it.weight = best.weight;
    }
    const warm = e.sets.filter((s) => s.warmup && s.done);
    (it.warmups || []).forEach((s, i) => warm[i] && (s.weight = warm[i].weight));
  }
  state.activeWorkout = null;
  raiseGoals(); // o mesmo exercício pode estar em outra rotina
  save();
  stopRest();
  go('');
  showSummary(finished, medals, next);
}

function showSummary(wk, medals, next = []) {
  const t = S.workoutTotals(wk);
  const mins = Math.max(1, Math.round((new Date(wk.finishedAt) - new Date(wk.startedAt)) / 60000));
  const st = S.weeklyStreak(state.workouts, state.settings.weeklyGoal, now());
  openModal(
    sheet(
      'Treino concluído 💪',
      `<div class="tiles"><div class="tile"><b>${mins}</b><small>min</small></div><div class="tile"><b>${t.sets}</b><small>séries</small></div>${t.failed ? `<div class="tile failed"><b>${t.failed}</b><small>falha${t.failed > 1 ? 's' : ''}</small></div>` : ''}<div class="tile"><b>${fmtInt(t.volume)}</b><small>kg de volume</small></div></div>
      <p class="streak-msg center">${ICON.fire.replace('width="56" height="56"', 'width="22" height="22"')} ${st.thisWeekCount}/${st.goal} treinos na semana${
        st.thisWeekMet ? ` · sequência de ${st.current} semana${st.current === 1 ? '' : 's'}!` : ` · falta${st.goal - st.thisWeekCount > 1 ? 'm' : ''} ${st.goal - st.thisWeekCount} pra bater a meta`
      }</p>
      ${
        medals.length
          ? `<h3 class="sec">Medalhas conquistadas</h3>${medals
              .map(
                (m) =>
                  `<div class="medal-line">${medalSvg(40)}<div><b>${esc(exerciseById(m.exerciseId).name)}</b><small>${esc(S.formatPr(m))} · antes ${esc(S.formatPr({ weight: m.prevWeight, reps: m.prevReps }))}</small></div></div>`,
              )
              .join('')}`
          : ''
      }
      ${
        next.length
          ? `<h3 class="sec">Meta do próximo treino</h3><div class="next-list">${next
              .map(({ exerciseId, goal }) => `<div><span>${esc(exerciseById(exerciseId).name)}<small>${goal.kind === 'hold' ? 'mantém a carga' : goal.kind === 'reps' ? 'sobem as repetições' : goal.weight < goal.from.weight ? 'menos ajuda' : 'sobe a carga'}</small></span><span>${loadText(goal)}</span></div>`)
              .join('')}</div>`
          : ''
      }`,
      `<button class="btn primary" data-act="close-modal">Fechar</button>`,
    ),
  );
  if (medals.length) setTimeout(() => runConfetti(), 50);
}

function workoutDetail(id) {
  const wk = state.workouts.find((x) => x.id === id);
  if (!wk) return;
  const exHtml = (e) => {
      const hasMedal = state.medals.some((m) => m.workoutId === wk.id && m.exerciseId === e.exerciseId);
      return `<div class="detail-ex"><b>${hasMedal ? medalSvg(18) + ' ' : ''}${esc(exerciseById(e.exerciseId).name)}</b><small>${e.sets.map((s) => (s.failed ? `<s class="failed">${showNum(s.weight)} kg × ${s.reps}</s> falhou` : `${s.warmup ? `${WARM_TAG} ` : ''}${showNum(s.weight)} kg × ${s.reps}`)).join(' · ')}</small></div>`;
  };
  const body = SS.blocksOf(wk.entries)
    .map((b) => (b.length > 1 ? `<div class="detail-ss"><span class="ss-tag">${ICON.link}${SS.blockName(b.length)}</span>${b.map((x) => exHtml(x.item)).join('')}</div>` : exHtml(b[0].item)))
    .join('');
  openModal(
    sheet(
      `${esc(wk.routineName)} · ${fmtDay(wk.finishedAt)}`,
      body || '<p class="muted">Sem séries.</p>',
      `<button class="btn danger" data-act="workout-delete" data-id="${wk.id}">Excluir treino</button><button class="btn primary" data-act="close-modal">Fechar</button>`,
    ),
  );
}

// ---------- Comemoração de PR ----------
function celebrate(ex, set, prev) {
  if (navigator.vibrate) navigator.vibrate([80, 60, 80, 60, 220]);
  playSound('pr', state.settings.volume);
  const gain = set.weight > 0 ? `+${showNum(set.weight - prev.weight)} kg` : `+${set.reps - prev.reps} reps`;
  const main = set.weight > 0 ? `${S.formatKg(set.weight)} <small>× ${set.reps}</small>` : `${set.reps} <small>reps</small>`;
  openModal(`<div class="celebrate" data-act="close-modal">
    <div class="rays"></div>
    <div class="celebrate-card">
      <div class="medal-big">${medalSvg(132)}</div>
      <h2>NOVO PR!</h2>
      <p class="c-ex">${esc(ex.name)}</p>
      <p class="c-num">${main}</p>
      <p class="c-prev">Antes: ${esc(S.formatPr(prev))} <span class="c-gain">${gain}</span></p>
      <p class="muted small">Finalize o treino e a medalha fica no exercício por ${state.settings.medalDays} dias.</p>
      <button class="btn primary big">Bora!</button>
    </div></div>`);
  runConfetti();
}

function runConfetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#ffd43b', '#ff7a1a', '#ff6b6b', '#38d9a9', '#4dabf7', '#b197fc'];
  const parts = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.38,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 15 - 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    w: 6 + Math.random() * 6,
    h: 8 + Math.random() * 8,
    col: colors[(Math.random() * colors.length) | 0],
  }));
  const start = performance.now();
  (function frame(t) {
    const el = t - start;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - el / 2800);
      ctx.fillStyle = p.col;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (el < 2800) requestAnimationFrame(frame);
    else c.remove();
  })(start);
}

// ---------- Timer de descanso ----------
// No app instalado quem conta, mostra na barra de notificações e apita é o Android (RestTimerService): a página
// congela quando o app sai da frente. Aqui a tela só acompanha. No navegador a própria página faz o aviso.
let rest = null;
let notifyOn = true; // o app pode mostrar notificações?
let askedNotify = false;
let sentSound = '';

function showRest(end, total, native) {
  if (rest) clearInterval(rest.int);
  rest = { end, total, native, int: setInterval(tickRest, 250) };
  renderRestBar();
}
function clearRest() {
  if (rest) clearInterval(rest.int);
  rest = null;
  renderRestBar();
}
function startRest(sec) {
  wakeAudio(); // estamos num toque: libera o som para quando o descanso acabar
  showRest(now() + sec * 1000, sec * 1000, !!RestTimer);
  sendRest();
}
function stopRest() {
  if (rest?.native) RestTimer.stop();
  clearRest();
}
function restOver() {
  const { native } = rest;
  clearRest();
  if (!native) {
    if (navigator.vibrate) navigator.vibrate([250, 120, 250]);
    playSound(state.settings.restSound, state.settings.volume);
  }
  toast('Descanso acabou. Próxima série!');
}
function tickRest() {
  if (rest.end - now() <= 0) restOver();
  else renderRestBar();
}

async function sendRest() {
  if (!rest.native) return;
  const sent = rest;
  try {
    await RestTimer.start({ left: Math.round(sent.end - now()), total: Math.round(sent.total) });
  } catch {
    sent.native = false; // o Android recusou: a página avisa, como no navegador
    return;
  }
  sendRestSound();
  if (askedNotify) return;
  askedNotify = true;
  setNotify((await RestTimer.askNotifications()).notifications);
}
// O Android toca um arquivo pronto, com o som e o volume escolhidos.
async function sendRestSound() {
  const { restSound, volume } = state.settings;
  const key = `${restSound} ${volume}`;
  if (!RestTimer || key === sentSound) return;
  sentSound = key;
  try {
    const wav = volume ? await renderWav(restSound, volume) : '';
    if (key === sentSound) await RestTimer.setSound({ wav });
  } catch {
    if (key === sentSound) sentSound = ''; // tenta de novo no próximo descanso
  }
}
function setNotify(on) {
  if (on === notifyOn) return;
  notifyOn = on;
  if (['ajustes', 'peso'].includes(route().name)) render();
}
// O descanso pode mudar fora daqui: pelos botões da notificação ou com o app fechado e aberto de novo.
function followRest(s) {
  setNotify(s.notifications);
  if (s.running) showRest(s.end, s.total, true);
  else if (rest?.native) {
    if (s.ended) restOver();
    else clearRest();
  }
}
async function startRestSync() {
  if (!RestTimer) return;
  const sync = async () => followRest(await RestTimer.state());
  RestTimer.addListener('change', followRest);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync();
  });
  sync();
}
function renderRestBar() {
  const bar = $('#rest-bar');
  if (!rest) {
    bar.classList.remove('show');
    return;
  }
  const left = Math.max(0, Math.ceil((rest.end - now()) / 1000));
  if (!bar.classList.contains('show')) {
    bar.innerHTML = `<div class="rest-fill"></div><span class="rest-lbl">Descanso</span><b class="rest-time"></b>
      <button class="btn ghost sm" data-act="rest-adj" data-d="-15">−15</button><button class="btn ghost sm" data-act="rest-adj" data-d="15">+15</button><button class="btn primary sm" data-act="rest-skip">Pular</button>`;
    bar.classList.add('show');
  }
  bar.querySelector('.rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  bar.querySelector('.rest-fill').style.width = `${(1 - (rest.end - now()) / rest.total) * 100}%`;
}

// ---------- Exercícios ----------
let exFilter = { q: '', group: '' };
function viewExercises() {
  return `${header('Exercícios', { right: `<button class="btn primary sm" data-act="custom-new">+ Criar</button>` })}
  <input class="search" placeholder="Buscar no acervo (${allExercises().length} exercícios)..." data-input="ex-q" value="${esc(exFilter.q)}" autocomplete="off">
  <div class="chips">${chipsHtml(exFilter.group, 'ex-group')}</div>
  <div id="ex-list">${exListHtml()}</div>`;
}
function exListHtml() {
  const list = filterExercises(exFilter.q, exFilter.group);
  if (!list.length) return '<p class="empty">Nenhum exercício encontrado.</p>';
  let html = '';
  for (const g of GROUPS) {
    const items = list.filter((e) => e.group === g.id);
    if (!items.length) continue;
    html += `<h2 class="sec" style="--c:${g.color}"><span class="dot" style="background:${g.color}"></span>${g.name} <small>${items.length}</small></h2>`;
    html += items
      .map((e) => {
        const pr = prOf(e.id);
        const m = medalOf(e.id);
        return `<button class="ex-item" data-act="go" data-to="exercicio/${esc(e.id)}">${thumb(e, 48, false)}<span class="pick-txt"><b>${esc(e.name)}${e.custom ? ' <em class="tag">seu</em>' : ''}</b><small>${esc(e.equipment || '')}</small></span>
        ${pr ? `<span class="ex-pr">${m ? medalSvg(22) : ''}${esc(S.formatPr(pr))}</span>` : ''}</button>`;
      })
      .join('');
  }
  return html;
}

// ---------- Detalhe do exercício (execução) ----------
let detailTab = { id: null, tab: null };

function viewExercise(id) {
  const ex = exerciseById(id);
  const g = groupById(ex.group);
  const media = mediaFor(id);
  const user = parseUserVideo(state.exerciseVideos[id]);
  const [prim, sec] = musclesFor(ex);
  const pr = prOf(id);
  const m = medalOf(id);

  const tabs = [];
  if (user) tabs.push(['meu', 'Meu vídeo']);
  if (media.video) tabs.push(['video', 'Vídeo']);
  if (media.images.length) tabs.push(['fotos', 'Fotos']);
  if (detailTab.id !== id || !tabs.some(([k]) => k === detailTab.tab)) detailTab = { id, tab: tabs.length ? tabs[0][0] : null };
  const tab = detailTab.tab;

  let box = '';
  let credit = '';
  if (tab === 'meu') {
    if (user.kind === 'youtube') {
      box = `<iframe src="https://www.youtube-nocookie.com/embed/${user.id}?rel=0&playsinline=1&loop=1&playlist=${user.id}" title="Vídeo do exercício" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    } else if (user.kind === 'file') {
      box = `<video src="${esc(user.url)}" controls playsinline muted loop autoplay preload="metadata"></video>`;
    } else {
      box = `<div class="media-fallback">${bodyMapSvg(ex, { size: 150 })}<a class="btn primary sm" href="${esc(user.url)}" target="_blank" rel="noopener">Abrir meu vídeo</a></div>`;
    }
    credit = 'Vídeo escolhido por você';
  } else if (tab === 'video') {
    box = `<video src="${media.video}" ${media.images[0] ? `poster="${media.images[0]}"` : ''} controls playsinline muted loop autoplay preload="metadata"></video>`;
    credit = `Vídeo: ${esc(media.author || 'wger')} · <a href="https://wger.de" target="_blank" rel="noopener">wger.de</a> · CC BY-SA 4.0 · <a href="${media.videoSource}" target="_blank" rel="noopener">original</a> cortado no trecho da execução`;
  } else if (tab === 'fotos') {
    box = `<div class="flip"><img src="${media.images[0]}" alt="Posição 1" loading="lazy"><img class="b" src="${media.images[1]}" alt="Posição 2" loading="lazy"><span class="flip-lbl">Posição 1</span><span class="flip-lbl b">Posição 2</span></div>`;
    credit = 'Fotos alternando as duas posições do movimento · free-exercise-db (domínio público)';
  } else {
    box = `<div class="media-fallback white">${bodyMapSvg(ex, { size: 190 })}</div>`;
    credit = 'Sem vídeo no acervo pra esse exercício. Use "Ver no YouTube" ou cole o link de um vídeo seu.';
  }

  const chips = (list, cls) => muscleNames(list).map((n) => `<span class="mchip ${cls}">${esc(n)}</span>`).join('');

  return `${header(esc(ex.name), { back: 'back' })}
  ${tabs.length > 1 ? `<div class="seg">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="media-tab" data-t="${k}">${l}</button>`).join('')}</div>` : ''}
  <div class="media-box ${tab === 'fotos' || !tab ? 'white' : ''}">${box}</div>
  <p class="credit">${credit}</p>
  <div class="row-btns">
    <a class="btn ghost" href="${youtubeSearchUrl(ex.name)}" target="_blank" rel="noopener">Ver no YouTube</a>
    <button class="btn ghost" data-act="user-video" data-id="${esc(id)}">${user ? 'Trocar meu vídeo' : 'Usar meu vídeo'}</button>
  </div>

  <div class="card">
    <h3 class="sec first">Músculos trabalhados</h3>
    <div class="bm-big">${bodyMapSvg(ex, { size: 260, labels: true })}</div>
    <div class="mlegend"><span class="lg-dot primary"></span><b>Principal</b> ${chips(prim, 'primary')}</div>
    ${sec.length ? `<div class="mlegend"><span class="lg-dot secondary"></span><b>Secundário</b> ${chips(sec, 'secondary')}</div>` : ''}
    <p class="muted small">${esc(g.name)}${ex.equipment ? ` · ${esc(ex.equipment)}` : ''}${ex.custom ? ' · exercício criado por você' : ''}</p>
  </div>

  <div class="card">
    ${
      pr
        ? `<div class="pr-hero ${m ? 'gold' : ''}">${m ? medalSvg(48) : '<span class="pr-tag big">PR</span>'}<div><b>${esc(S.formatPr(pr))}</b><small>${fmtDay(pr.date)}${m ? ` · medalha some em ${S.medalExpiresInDays(m, now(), state.settings.medalDays)} dia(s)` : ''}</small></div></div>`
        : '<p class="muted">Nenhuma série completa desse exercício ainda.</p>'
    }
    <button class="btn ghost big" data-act="go" data-to="evolucao/${esc(id)}">Ver evolução</button>
  </div>`;
}

function openUserVideoSheet(id) {
  const current = state.exerciseVideos[id] || '';
  openModal(
    sheet(
      'Meu vídeo',
      `<p class="muted small">Cole o link de um vídeo do YouTube (ou de um arquivo .mp4). Ele passa a aparecer nesse exercício.</p>
       <label class="field"><span>Link</span><input id="uv-url" inputmode="url" placeholder="https://youtube.com/watch?v=..." value="${esc(current)}"></label>`,
      `${current ? `<button class="btn danger" data-act="user-video-remove" data-id="${esc(id)}">Remover</button>` : '<button class="btn ghost" data-act="close-modal">Cancelar</button>'}
       <button class="btn primary" data-act="user-video-save" data-id="${esc(id)}">Salvar</button>`,
    ),
  );
}

// ---------- Evolução ----------
let evoMetric = 'maxWeight';
const METRICS = { maxWeight: ['Carga máxima', 'kg'], est1rm: ['1RM estimado', 'kg'], volume: ['Volume', 'kg'] };

function viewEvolution(id) {
  const fin = finishedWorkouts();
  const trained = [...new Set(fin.flatMap((w) => w.entries.filter((e) => S.bestSetOf(e.sets)).map((e) => e.exerciseId)))];
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonth = fin.filter((w) => new Date(w.finishedAt) >= monthStart).length;
  const volume = fin.reduce((a, w) => a + S.workoutTotals(w).volume, 0);

  const options = trained
    .map((x) => exerciseById(x))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((e) => `<option value="${esc(e.id)}" ${e.id === id ? 'selected' : ''}>${esc(e.name)}</option>`)
    .join('');

  let detail = '';
  if (id) {
    const ex = exerciseById(id);
    const g = groupById(ex.group);
    const hist = S.exerciseHistory(state.workouts, id);
    const pr = prOf(id);
    const m = medalOf(id);
    const used = state.workouts.some((w) => w.entries.some((e) => e.exerciseId === id)) || state.routines.some((r) => r.items.some((it) => it.exerciseId === id));
    const [mLabel, unit] = METRICS[evoMetric];
    detail = `<div class="card">
      <div class="item-head">${thumb(ex)}${exTitle(ex, `${esc(g.name)}${ex.equipment ? ` · ${esc(ex.equipment)}` : ''} · ver execução ›`)}</div>
      ${
        hist.length
          ? `<div class="pr-hero ${m ? 'gold' : ''}">${m ? medalSvg(48) : '<span class="pr-tag big">PR</span>'}<div><b>${esc(S.formatPr(pr))}</b><small>${fmtDay(pr.date)}${m ? ` · medalha some em ${S.medalExpiresInDays(m, now(), state.settings.medalDays)} dia(s)` : ''}</small></div></div>
        <div class="chips">${Object.entries(METRICS)
          .map(([k, [l]]) => `<button class="chip ${k === evoMetric ? 'on' : ''}" data-act="evo-metric" data-m="${k}">${l}</button>`)
          .join('')}</div>
        ${lineChart(
          hist.map((h) => ({ t: new Date(h.date).getTime(), y: S.round1(h[evoMetric]) })),
          { color: chartColor(g.color), unit },
        )}
        <p class="muted small center">${mLabel} por treino · ponto amarelo = melhor marca</p>
        <h3 class="sec">Histórico</h3>
        ${[...hist]
          .reverse()
          .map((h) => `<div class="hist-row"><span>${fmtDay(h.date)}</span><span>${h.sets.map(setText).join(', ')}</span></div>`)
          .join('')}`
          : '<p class="empty">Nenhuma série completa desse exercício ainda. Quando completar a primeira, o PR e o gráfico aparecem aqui.</p>'
      }
      ${ex.custom && !used ? `<button class="btn danger sm" data-act="custom-delete" data-id="${esc(ex.id)}">Excluir exercício</button>` : ''}
    </div>`;
  }

  return `${header('Evolução', { back: id ? 'evolucao' : null })}
  <div class="tiles"><div class="tile"><b>${fin.length}</b><small>treinos</small></div><div class="tile"><b>${thisMonth}</b><small>este mês</small></div>
  <div class="tile"><b>${state.medals.length}</b><small>PRs batidos</small></div><div class="tile"><b>${volume >= 10000 ? `${S.round1(volume / 1000).toString().replace('.', ',')}t` : fmtInt(volume)}</b><small>${volume >= 10000 ? 'volume total' : 'kg de volume'}</small></div></div>
  ${trained.length ? `<label class="field"><span>Exercício</span><select data-input="evo-ex"><option value="">Escolha um exercício...</option>${options}</select></label>` : ''}
  ${detail}
  ${
    !id
      ? trained.length
        ? trained
            .map((x) => ({ ex: exerciseById(x), last: S.lastSession(state.workouts, x), pr: prOf(x), m: medalOf(x) }))
            .sort((a, b) => new Date(b.last.date) - new Date(a.last.date))
            .map(
              (o) =>
                `<button class="card row-card" data-act="go" data-to="evolucao/${esc(o.ex.id)}"><div><b>${esc(o.ex.name)}</b><small>PR ${esc(S.formatPr(o.pr))} · último ${fmtDay(o.last.date)}</small></div>${o.m ? medalSvg(28) : '<span class="cta-go">›</span>'}</button>`,
            )
            .join('')
        : '<p class="empty">Finalize seu primeiro treino pra ver os gráficos de evolução.</p>'
      : ''
  }`;
}

// ---------- Peso ----------
function viewWeight() {
  const sum = S.bodyweightSummary(state.bodyweights);
  const today = S.dateKey(new Date());
  const list = sum ? [...sum.sorted].reverse() : [];
  return `${header('Peso corporal')}
  <div class="card weight-form">
    <label class="field"><span>Peso (kg)</span><input id="bw-kg" inputmode="decimal" placeholder="${sum ? showNum(sum.last.kg) : '75,0'}"></label>
    <label class="field"><span>Data</span><input id="bw-date" type="date" value="${today}" max="${today}"></label>
    <button class="btn primary" data-act="bw-save">Salvar</button>
  </div>
  ${photoSection()}
  ${
    sum
      ? `<div class="tiles"><div class="tile"><b>${showNum(sum.last.kg)}</b><small>atual (kg)</small></div>
      <div class="tile ${sum.change < 0 ? 'down' : sum.change > 0 ? 'upc' : ''}"><b>${sum.change > 0 ? '+' : ''}${showNum(sum.change)}</b><small>desde o início</small></div>
      <div class="tile"><b>${showNum(sum.min)}</b><small>mínimo</small></div><div class="tile"><b>${showNum(sum.max)}</b><small>máximo</small></div></div>
      <div class="card">${lineChart(
        sum.sorted.map((e) => ({ t: S.parseDateKey(e.date).getTime(), y: e.kg })),
        { color: chartColor('#38d9a9'), unit: 'kg', highlightMax: false },
      )}</div>
      <h2 class="sec">Registros</h2>
      ${list
        .map((e, i) => {
          const prev = list[i + 1];
          const d = prev ? S.round1(e.kg - prev.kg) : null;
          return `<div class="hist-row"><span>${fmtDay(e.date + 'T12:00')}</span><span><b>${showNum(e.kg)} kg</b> ${d !== null ? `<em class="${d < 0 ? 'down' : d > 0 ? 'upc' : ''}">${d > 0 ? '+' : ''}${showNum(d)}</em>` : ''}</span>
          <button class="icon-btn sm danger" data-act="bw-delete" data-id="${e.id}" aria-label="Apagar">${ICON.trash}</button></div>`;
        })
        .join('')}`
      : '<p class="empty">Registre seu peso pra acompanhar a evolução.</p>'
  }`;
}

function saveWeight() {
  const kg = S.round1(num($('#bw-kg').value));
  const date = $('#bw-date').value;
  if (!(kg >= 20 && kg <= 400)) return toast('Digite um peso válido (ex.: 78,5)');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('Data inválida');
  const existing = state.bodyweights.find((e) => e.date === date);
  if (existing) existing.kg = kg;
  else state.bodyweights.push({ id: uid(), date, kg });
  save();
  render();
  toast(existing ? 'Peso do dia atualizado' : 'Peso registrado');
}

// ---------- Fotos de progresso ----------
let photos = null; // null enquanto não carregou, para não lembrar à toa
let newPhoto = null; // foto escolhida e ainda não salva: { blob, url }

async function startPhotos() {
  // Toque na notificação do lembrete
  PhotoReminder?.addListener('open', () => go('peso'));
  try {
    photos = await Photos.loadPhotos();
    syncPhotoReminder();
    if (['', 'peso'].includes(route().name)) render();
  } catch {
    // sem armazenamento de fotos neste navegador: o resto do app segue normal
  }
}

// No APK quem avisa com o app fechado é o Android; aqui só se informa a data.
function syncPhotoReminder() {
  if (!PhotoReminder) return;
  if (photos.length) PhotoReminder.set({ due: Photos.reminderAt(photos) });
  else PhotoReminder.clear();
}

function photoBanner() {
  const r = photos && Photos.photoReminder(photos, S.dateKey(new Date()));
  if (!r || !r.due) return '';
  return `<button class="card cta live" data-act="go" data-to="peso"><span class="pulse"></span><div><b>${r.days === null ? 'Tire sua primeira foto de progresso' : 'Hora da foto de progresso'}</b>
    <small>${r.days === null ? `Depois o app lembra a cada ${Photos.PHOTO_EVERY_DAYS} dias.` : `A última foi há ${r.days} dias.`}</small></div><span class="cta-go">Abrir</span></button>`;
}

const photoCaption = (p) => {
  const kg = Photos.weightNear(state.bodyweights, p.date);
  return `${S.parseDateKey(p.date).toLocaleDateString('pt-BR')}${kg ? ` · ${showNum(kg)} kg` : ''}`;
};

function photoSection() {
  if (!photos) return '';
  const r = Photos.photoReminder(photos, S.dateKey(new Date()));
  const when = r.days === null ? `Tire a primeira foto e o app lembra você a cada ${Photos.PHOTO_EVERY_DAYS} dias.` : r.due ? `Está na hora: a última foi há ${r.days} dias.` : `Próxima foto em ${r.left} dia${r.left === 1 ? '' : 's'}.`;
  return `<h2 class="sec">Fotos de progresso</h2>
  <div class="card">
    <p class="${r.due && r.days !== null ? '' : 'muted'} small">${when}</p>
    ${PhotoReminder && !notifyOn ? '<p class="muted small">As notificações do app estão desligadas: o lembrete só aparece aqui dentro.</p><button class="btn ghost sm" data-act="rest-notify">Ligar notificações</button>' : ''}
    ${photos.length ? `<div class="photo-row">${photos.map((p) => `<button class="photo" data-act="photo-open" data-id="${esc(p.id)}"><img src="${p.url}" alt="Foto de ${photoCaption(p)}" loading="lazy"><small>${photoCaption(p)}</small></button>`).join('')}</div>` : ''}
    <div class="row-btns tight"><label class="btn ghost">Adicionar foto<input type="file" accept="image/*" data-input="photo" hidden></label></div>
    <p class="muted small">As fotos ficam só neste celular e não entram no backup. Guarde as originais na galeria.</p>
  </div>`;
}

async function pickPhoto(file) {
  let blob;
  try {
    blob = await Photos.shrinkPhoto(file);
  } catch {
    return toast('Não consegui abrir essa foto. Tente uma em JPG ou PNG.');
  }
  const url = URL.createObjectURL(blob);
  const today = S.dateKey(new Date());
  openModal(
    sheet(
      'Nova foto',
      `<img class="photo-big" src="${url}" alt="Foto escolhida"><label class="field"><span>Data da foto</span><input id="photo-date" type="date" value="${today}" max="${today}"></label>`,
      '<button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn primary" data-act="photo-save">Salvar</button>',
    ),
    {
      onClose: () => {
        newPhoto = null;
        URL.revokeObjectURL(url);
      },
    },
  );
  newPhoto = { blob, url };
}

async function savePhoto() {
  if (!newPhoto) return;
  const date = $('#photo-date').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > S.dateKey(new Date())) return toast('Data inválida');
  const { blob } = newPhoto;
  newPhoto = null; // um segundo toque não salva de novo
  try {
    photos = Photos.sortPhotos([...photos, await Photos.addPhoto({ id: uid(), date, addedAt: now(), blob })]);
  } catch {
    closeModal();
    return toast('Não consegui salvar a foto. Veja se há espaço no celular.');
  }
  closeModal();
  render();
  toast('Foto salva');
  syncPhotoReminder();
  if (PhotoReminder) setNotify((await RestTimer.askNotifications()).notifications);
}

function openPhoto(id) {
  const p = photos.find((x) => x.id === id);
  openModal(
    sheet(
      photoCaption(p),
      `<img class="photo-big" src="${p.url}" alt="Foto de ${photoCaption(p)}">`,
      `<button class="btn danger" data-act="photo-delete" data-id="${esc(id)}">Apagar</button><button class="btn ghost" data-act="close-modal">Fechar</button>`,
    ),
  );
}

async function removePhoto(id) {
  if (!(await confirmModal('Apagar foto?', 'Ela sai do app e não dá pra desfazer. A original na galeria não muda.', 'Apagar', { danger: true }))) return;
  try {
    await Photos.deletePhoto(id);
  } catch {
    return toast('Não consegui apagar a foto');
  }
  URL.revokeObjectURL(photos.find((p) => p.id === id).url);
  photos = photos.filter((p) => p.id !== id);
  syncPhotoReminder();
  render();
  toast('Foto apagada');
}

// ---------- Ajustes ----------
function swatches(key, list) {
  const value = state.settings[key];
  const isCustom = !list.some(([hex]) => hex === value);
  const dot = (hex, name, on, extra) =>
    `<button class="swatch ${on ? 'on' : ''} ${extra.cls || ''}" data-act="${extra.act}" data-k="${key}" data-c="${hex}" ${hex ? `style="background:${hex}; color:${Theme.ensureContrast(hex, [hex], 4.5)}"` : ''} aria-label="${name}" aria-pressed="${on ? 'true' : 'false'}">${on ? ICON.check : hex ? '' : '+'}</button>`;
  return `<div class="swatches">${list.map(([hex, name]) => dot(hex, name, hex === value, { act: 'color-pick' })).join('')}${dot(isCustom ? value : '', 'Outra cor', isCustom, { act: 'color-custom', cls: 'custom' })}</div>`;
}

function viewSettings() {
  const st = state.settings;
  const row = (label, key, val, unit) => `<div class="set-opt"><span>${label}</span><div class="stepper-row">
    <button class="step-btn" data-act="setting" data-k="${key}" data-d="-1">−</button><b class="opt-val">${val}${unit}</b><button class="step-btn" data-act="setting" data-k="${key}" data-d="1">+</button></div></div>`;
  return `${header('Ajustes', { back: '' })}
  <div class="card">
    ${row('Meta de treinos por semana (streak)', 'weeklyGoal', st.weeklyGoal, '×')}
    ${row('Medalha de PR fica visível por', 'medalDays', st.medalDays, ' dias')}
    <div class="set-opt">${restSelect(st.restSeconds, 'data-input="default-rest"', false)}</div>
    <p class="muted small">Vale para os exercícios sem descanso próprio. Para mudar um só, escolha na rotina ou durante o treino.</p>
    ${notifyOn ? '' : '<p class="muted small">As notificações do app estão desligadas: o fim do descanso avisa, mas a contagem não aparece na barra.</p><button class="btn ghost sm" data-act="rest-notify">Ligar notificações</button>'}
  </div>
  <h2 class="sec">Carga dinâmica</h2>
  <div class="card">
    <button class="switch-row" role="switch" aria-checked="${st.dynamicLoad}" data-act="dynamic-load"><span>Subir repetições e carga sozinho</span><i class="switch"></i></button>
    <p class="muted small">${st.dynamicLoad ? 'Fechou todas as séries sem falhar, a meta do próximo treino sobe. Pra mudar ou desligar num exercício só, use Editar rotina.' : 'Desligada: as repetições e a carga das rotinas só mudam quando você mudar.'}</p>
  </div>
  <h2 class="sec">Cores</h2>
  <div class="card">
    <p class="opt-title">Cor de destaque</p>
    ${swatches('accent', Theme.ACCENTS)}
    <p class="opt-title">Cor de fundo</p>
    ${swatches('bg', Theme.BACKGROUNDS)}
    <p class="muted small">Toque no + pra montar a sua cor. Os textos se ajustam sozinhos pra continuar legíveis.</p>
    ${st.accent === Theme.DEFAULT_ACCENT && st.bg === Theme.DEFAULT_BG ? '' : '<button class="btn ghost sm" data-act="color-reset">Voltar às cores originais</button>'}
  </div>
  <h2 class="sec">Som</h2>
  <div class="card">
    <p class="opt-title">Volume</p>
    <div class="vol-row"><button class="step-btn" data-act="volume" data-d="-10" aria-label="Diminuir volume">−</button>
      <input class="slider" type="range" min="0" max="100" step="5" value="${st.volume}" data-input="volume" aria-label="Volume" style="${volumeTrack(st.volume)}">
      <button class="step-btn" data-act="volume" data-d="10" aria-label="Aumentar volume">+</button><b id="vol-val">${st.volume}%</b></div>
    <p class="opt-title">Aviso do fim do descanso</p>
    <div class="sound-grid">${SOUND_LIST.map((s) => `<button class="sound ${s.id === st.restSound ? 'on' : ''}" data-act="sound" data-id="${s.id}" aria-pressed="${s.id === st.restSound ? 'true' : 'false'}">${ICON.sound}<span>${s.name}</span></button>`).join('')}</div>
    <p class="muted small">Toque num som pra ouvir e escolher. O volume vale também pro som de PR e soma com o volume de mídia do celular.</p>
  </div>
  <h2 class="sec">Backup</h2>
  <div class="card">
    <p class="muted small">Seus dados ficam salvos só neste aparelho. Exporte um backup de vez em quando. As fotos de progresso não entram nele.</p>
    <div class="row-btns"><button class="btn ghost" data-act="export">Exportar backup</button><label class="btn ghost">Importar backup<input type="file" ${Backup ? '' : 'accept="application/json,.json"'} data-input="import" hidden></label></div>
  </div>
  ${updateSection()}
  <button class="btn danger big" data-act="reset">Apagar todos os dados</button>`;
}

const volumeTrack = (v) => `--track: linear-gradient(90deg, var(--accent) ${v}%, var(--surface-2) ${v}%)`;
function showVolume(v) {
  state.settings.volume = v;
  $('#vol-val').textContent = `${v}%`;
  const el = $('[data-input="volume"]');
  el.value = v;
  el.style.cssText = volumeTrack(v);
}
// Grava e toca uma amostra no volume novo.
function commitVolume() {
  save();
  playSound(state.settings.restSound, state.settings.volume);
  sendRestSound();
  if (!state.settings.volume) toast('Som desligado: o aviso será só a vibração');
}

function setColors(colors) {
  Object.assign(state.settings, colors);
  save();
  applyTheme();
  render();
}

// ---------- seletor de cor livre ----------
let colorEdit = null; // { key, hex, h, s, l }; os controles são arredondados, quem vale é o hex
const COLOR_SLIDERS = [['h', 'Cor', 359], ['s', 'Intensidade', 100], ['l', 'Claridade', 100]];
function openColorSheet(key) {
  colorEdit = { key, hex: state.settings[key], ...Theme.hexToHsl(state.settings[key]) };
  openModal(
    sheet(
      key === 'accent' ? 'Cor de destaque' : 'Cor de fundo',
      `<div class="color-now" id="color-now"></div>
      ${COLOR_SLIDERS.map(([k, label, max]) => `<label><span class="color-lbl">${label}</span><input class="slider" type="range" min="0" max="${max}" value="${colorEdit[k]}" data-input="color-part" data-k="${k}"></label>`).join('')}
      <label class="field"><span>Código da cor</span><input id="color-hex" data-input="color-hex" maxlength="7" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`,
      `<button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn primary" data-act="color-save">Usar essa cor</button>`,
    ),
    {
      onClose: () => {
        colorEdit = null;
        applyTheme(); // cancelou: volta para o que está salvo
      },
    },
  );
  showColorEdit();
}
function showColorEdit() {
  const { key, hex, h, s, l } = colorEdit;
  applyTheme({ [key]: hex });
  const box = $('#color-now');
  box.style.background = hex;
  box.style.color = Theme.ensureContrast(hex, [hex], 4.5);
  box.textContent = 'Prévia no app inteiro';
  $('#color-hex').value = hex;
  const at = (o) => Theme.hslToHex({ h, s, l, ...o });
  const tracks = {
    h: [0, 60, 120, 180, 240, 300, 359].map((x) => at({ h: x, s: 90, l: 55 })),
    s: [at({ s: 0 }), at({ s: 100 })],
    l: [at({ l: 0 }), at({ l: 50 }), at({ l: 100 })],
  };
  for (const [k] of COLOR_SLIDERS) {
    const el = $(`[data-input="color-part"][data-k="${k}"]`);
    el.value = colorEdit[k];
    el.style.setProperty('--track', `linear-gradient(90deg, ${tracks[k].join(', ')})`);
  }
}

const SETTING_RULES = { weeklyGoal: [1, 7, 1], medalDays: [1, 30, 1] };

async function exportBackup() {
  const name = `academia-backup-${S.dateKey(new Date())}.json`;
  if (Backup) {
    try {
      const { saved } = await Backup.save({ name, text: exportJson() });
      if (saved) toast('Backup salvo');
    } catch (err) {
      toast(err.message || 'Não consegui salvar o backup');
    }
    return;
  }
  const blob = new Blob([exportJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- eventos ----------
// ---------- Dieta ----------
const diet = createDietUi({ $, esc, num, showNum, fmtInt, fmtDay, header, sheet, openModal, closeModal, confirmModal, toast, render, go, chartColor, ICON, APK_URL, CameraAccess });

const ACTIONS = {
  ...diet.actions,
  'photo-save': () => savePhoto(),
  'photo-open': (el) => openPhoto(el.dataset.id),
  'photo-delete': (el) => removePhoto(el.dataset.id),
  go: (el) => {
    closeModal();
    go(el.dataset.to);
  },
  backdrop: (el, ev) => {
    if (ev.target === el) closeModal();
  },
  'close-modal': () => closeModal(),
  back: () => {
    if (history.length > 1) history.back();
    else go('exercicios');
  },
  'media-tab': (el) => {
    detailTab.tab = el.dataset.t;
    render();
  },
  'user-video': (el) => openUserVideoSheet(el.dataset.id),
  'user-video-save': (el) => {
    const url = $('#uv-url').value.trim();
    const parsed = parseUserVideo(url);
    if (!parsed) return toast('Cole um link começando com https://');
    state.exerciseVideos[el.dataset.id] = parsed.url;
    detailTab = { id: el.dataset.id, tab: 'meu' };
    save();
    closeModal();
    render();
    toast(parsed.kind === 'link' ? 'Link salvo (abre fora do app)' : 'Vídeo salvo nesse exercício');
  },
  'user-video-remove': (el) => {
    delete state.exerciseVideos[el.dataset.id];
    detailTab = { id: null, tab: null };
    save();
    closeModal();
    render();
  },
  'confirm-yes': () => {
    const box = $('#confirm-check');
    const r = confirmResolve;
    confirmResolve = null;
    closeModal();
    if (r) r(box ? { checked: box.checked } : true);
  },
  'confirm-no': () => closeModal(),
  'start-pick': () => openStartSheet(),
  'start-workout': (el) => {
    if (state.activeWorkout) {
      closeModal();
      toast('Você já tem um treino em andamento');
      return go('treino');
    }
    startWorkout(el.dataset.id);
  },
  'new-routine': () => newRoutine(),
  'routine-add': (el) => {
    const rid = el.dataset.id;
    openPicker((ids, asBlock) => addToRoutine(rid, ids, asBlock));
  },
  'routine-delete': async (el) => {
    const r = state.routines.find((x) => x.id === el.dataset.id);
    if (!r) return;
    if (!(await confirmModal('Excluir rotina?', `"${r.name}" será apagada. Seu histórico de treinos continua.`, 'Excluir', { danger: true }))) return;
    state.routines = state.routines.filter((x) => x.id !== r.id);
    save();
    go('rotinas');
  },
  'dynamic-load': () => {
    state.settings.dynamicLoad = !state.settings.dynamicLoad;
    raiseGoals();
    save();
    render();
    toast(state.settings.dynamicLoad ? 'Carga dinâmica ligada' : 'Carga dinâmica desligada');
  },
  step: (el) => {
    const r = currentRoutine();
    const it = r && r.items.find((x) => x.id === el.dataset.item);
    if (!it) return;
    const d = Number(el.dataset.delta);
    const f = el.dataset.field;
    if (f === 'sets') setRounds(r, it, it.sets + d);
    else manualTarget(it);
    if (f === 'reps') it.reps = clamp(it.reps + d, 1, 100);
    if (f === 'weight') it.weight = clamp(S.round1(it.weight + d), 0, 1000);
    save();
    render();
  },
  'item-warmup-add': (el) => {
    const it = currentRoutine().items.find((x) => x.id === el.dataset.item);
    const list = it.warmups || (it.warmups = []);
    const last = list[list.length - 1];
    list.push(last ? { ...last } : { weight: S.warmupWeight(it.weight), reps: it.reps });
    save();
    render();
  },
  'item-warmup-remove': (el) => {
    const it = currentRoutine().items.find((x) => x.id === el.dataset.item);
    it.warmups.splice(Number(el.dataset.s), 1);
    save();
    render();
  },
  'item-move': (el) => {
    const r = currentRoutine();
    const i = r.items.findIndex((x) => x.id === el.dataset.item);
    SS.moveInList(r.items, i, Number(el.dataset.dir));
    save();
    render();
  },
  'item-join': (el) => {
    const r = currentRoutine();
    const joined = SS.joinWithNext(r.items, r.items.findIndex((x) => x.id === el.dataset.item), uid());
    const rounds = Math.max(...joined.map((x) => x.sets));
    for (const it of joined) it.sets = rounds;
    save();
    render();
  },
  'item-split': (el) => {
    const r = currentRoutine();
    SS.splitBlock(r.items, r.items.findIndex((x) => x.id === el.dataset.item));
    save();
    render();
  },
  'item-remove': (el) => {
    const r = currentRoutine();
    r.items = r.items.filter((x) => x.id !== el.dataset.item);
    SS.dropSingles(r.items);
    save();
    render();
  },
  'picker-toggle': (el) => {
    const id = el.dataset.ex;
    if (picker.selected.has(id)) picker.selected.delete(id);
    else {
      if (picker.swapId) picker.selected.clear();
      picker.selected.add(id);
    }
    renderPicker();
  },
  'picker-group': (el) => {
    picker.group = el.dataset.group;
    renderPicker();
  },
  'picker-done': () => finishPicker(false),
  'picker-ss': () => finishPicker(true),
  'custom-new': (el) => openCustomForm(el.dataset.from === 'picker'),
  'custom-save': () => saveCustom(),
  'custom-delete': async (el) => {
    if (!(await confirmModal('Excluir exercício?', 'Ele sai do acervo.', 'Excluir', { danger: true }))) return;
    state.customExercises = state.customExercises.filter((e) => e.id !== el.dataset.id);
    save();
    go('exercicios');
  },
  'set-done': (el) => markSet(Number(el.dataset.e), Number(el.dataset.s), 'done'),
  'set-fail': (el) => markSet(Number(el.dataset.e), Number(el.dataset.s), 'failed'),
  'set-warmup': (el) => toggleWarmup(Number(el.dataset.e), Number(el.dataset.s)),
  'warmup-add': (el) => {
    for (const { item: e } of SS.blockAt(state.activeWorkout.entries, Number(el.dataset.e))) {
      const at = e.sets.map((s) => !!s.warmup).lastIndexOf(true);
      const base = at >= 0 ? e.sets[at] : { weight: S.warmupWeight(e.sets[0].weight), reps: e.sets[0].reps };
      e.sets.splice(at + 1, 0, newSet(base.weight, base.reps, true));
    }
    save();
    render();
  },
  'set-add': (el) => {
    for (const { item: e } of SS.blockAt(state.activeWorkout.entries, Number(el.dataset.e))) {
      const lastSet = e.sets.filter((s) => !s.warmup).pop() || e.sets[e.sets.length - 1];
      e.sets.push(newSet(lastSet.weight, lastSet.reps));
    }
    save();
    render();
  },
  'set-remove': (el) => {
    const block = SS.blockAt(state.activeWorkout.entries, Number(el.dataset.e));
    const lastRound = SS.roundsOf(block).pop();
    if (!lastRound.warmup && lastRound.n > 0)
      for (const { index, si } of lastRound.cells) {
        const { sets } = state.activeWorkout.entries[index];
        if (sets.filter((s) => !s.warmup).length > 1) sets.splice(si, 1);
      }
    save();
    render();
  },
  'entry-join': (el) => {
    SS.joinWithNext(state.activeWorkout.entries, Number(el.dataset.e), uid());
    save();
    render();
  },
  'entry-split': (el) => {
    SS.splitBlock(state.activeWorkout.entries, Number(el.dataset.e));
    save();
    render();
  },
  'entry-move': (el) => {
    const { entries } = state.activeWorkout;
    const { dir } = el.dataset;
    const e = entries[Number(el.dataset.e)];
    const { top } = el.getBoundingClientRect();
    SS.moveInList(entries, entries.indexOf(e), Number(dir));
    save();
    render();
    // a tela acompanha o exercício, para dar para tocar várias vezes seguidas
    const btn = $(`[data-act="entry-move"][data-e="${entries.indexOf(e)}"][data-dir="${dir}"]`);
    window.scrollBy(0, btn.getBoundingClientRect().top - top);
  },
  'entry-swap': (el) => {
    const e = state.activeWorkout.entries[Number(el.dataset.e)];
    if (!e.sets.some((s) => SS.isPending(s) && !s.warmup)) return toast('Todas as séries desse já foram marcadas. Use "Adicionar exercício".');
    openPicker(([exId]) => swapInWorkout(e, exId), [], e.exerciseId);
  },
  'entry-remove': async (el) => {
    const ei = Number(el.dataset.e);
    const e = state.activeWorkout.entries[ei];
    if (e.sets.some((s) => !SS.isPending(s)) && !(await confirmModal('Remover exercício?', 'As séries marcadas dele serão perdidas.', 'Remover', { danger: true }))) return;
    state.activeWorkout.entries.splice(ei, 1);
    SS.dropSingles(state.activeWorkout.entries);
    save();
    render();
  },
  'workout-add': () => openPicker((ids, asBlock) => addToWorkout(ids, asBlock)),
  'workout-finish': () => finishWorkout(),
  'workout-discard': async () => {
    if (!(await confirmModal('Descartar treino?', 'Nada desse treino será salvo.', 'Descartar', { danger: true }))) return;
    state.activeWorkout = null;
    save();
    stopRest();
    go('');
  },
  'workout-detail': (el) => workoutDetail(el.dataset.id),
  'workout-delete': async (el) => {
    const id = el.dataset.id;
    if (!(await confirmModal('Excluir treino?', 'O treino e as medalhas dele serão apagados. Os PRs são recalculados.', 'Excluir', { danger: true }))) return;
    state.workouts = state.workouts.filter((w) => w.id !== id);
    state.medals = state.medals.filter((m) => m.workoutId !== id);
    save();
    render();
  },
  'rest-adj': (el) => {
    if (!rest) return;
    const d = Number(el.dataset.d) * 1000;
    rest.end = Math.max(now() + 1000, rest.end + d);
    rest.total = Math.max(1000, rest.total + d);
    renderRestBar();
    sendRest();
  },
  'rest-skip': () => stopRest(),
  'rest-notify': () => RestTimer.openNotificationSettings(),
  'ex-group': (el) => {
    exFilter.group = el.dataset.group;
    render();
  },
  'evo-metric': (el) => {
    evoMetric = el.dataset.m;
    render();
  },
  'bw-save': () => saveWeight(),
  'bw-delete': (el) => {
    state.bodyweights = state.bodyweights.filter((e) => e.id !== el.dataset.id);
    save();
    render();
  },
  setting: (el) => {
    const k = el.dataset.k;
    const [min, max, step] = SETTING_RULES[k];
    state.settings[k] = clamp(state.settings[k] + Number(el.dataset.d) * step, min, max);
    save();
    render();
  },
  'update-check': () => checkUpdate(),
  'update-apply': () => LiveUpdate.apply(),
  'color-pick': (el) => setColors({ [el.dataset.k]: el.dataset.c }),
  'color-reset': () => setColors({ accent: Theme.DEFAULT_ACCENT, bg: Theme.DEFAULT_BG }),
  'color-custom': (el) => openColorSheet(el.dataset.k),
  'color-save': () => {
    const { key, hex } = colorEdit;
    closeModal();
    setColors({ [key]: hex });
  },
  sound: (el) => {
    state.settings.restSound = el.dataset.id;
    save();
    render();
    playSound(el.dataset.id, state.settings.volume);
    sendRestSound();
    if (!state.settings.volume) toast('O volume está em 0%');
  },
  volume: (el) => {
    showVolume(clamp(state.settings.volume + Number(el.dataset.d), 0, 100));
    commitVolume();
  },
  export: () => exportBackup(),
  reset: async () => {
    if (!(await confirmModal('Apagar tudo?', 'Rotinas, treinos, PRs, medalhas, pesos, fotos e dieta serão apagados deste aparelho. Não dá pra desfazer.', 'Apagar tudo', { danger: true }))) return;
    try {
      await Photos.clearPhotos();
      photos = [];
      syncPhotoReminder();
    } catch {
      if (photos?.length) return toast('Não consegui apagar as fotos. Tente de novo.');
    }
    resetAll();
    applyTheme();
    stopRest();
    go('');
    render();
    toast('Dados apagados');
  },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el, ev);
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (diet.onInput(el)) return;
  if (el.dataset.input === 'picker-q' && picker) {
    picker.q = el.value;
    renderPicker();
  } else if (el.dataset.input === 'ex-q') {
    exFilter.q = el.value;
    $('#ex-list').innerHTML = exListHtml();
  } else if (el.dataset.input === 'volume') {
    showVolume(Number(el.value));
  } else if (el.dataset.input === 'color-part' && colorEdit) {
    colorEdit[el.dataset.k] = Number(el.value);
    colorEdit.hex = Theme.hslToHex(colorEdit);
    showColorEdit();
  }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target;
  const kind = el.dataset.input;
  if (kind === 'routine-name') {
    const r = state.routines.find((x) => x.id === el.dataset.id);
    if (r) r.name = el.value.trim() || r.name;
    save();
  } else if (kind === 'item-field') {
    const r = currentRoutine();
    const it = r && r.items.find((x) => x.id === el.dataset.item);
    if (!it) return;
    const f = el.dataset.field;
    if (f === 'sets') setRounds(r, it, Math.round(num(el.value)) || 1);
    else manualTarget(it);
    if (f === 'reps') it.reps = clamp(Math.round(num(el.value)) || 1, 1, 100);
    if (f === 'weight') it.weight = clamp(S.round1(num(el.value)), 0, 1000);
    save();
    render();
  } else if (kind === 'item-warmup') {
    const s = currentRoutine().items.find((x) => x.id === el.dataset.item).warmups[Number(el.dataset.s)];
    if (el.dataset.field === 'reps') s.reps = clamp(Math.round(num(el.value)) || 1, 1, 100);
    else s.weight = clamp(S.round1(num(el.value)), 0, 1000);
    save();
    render();
  } else if (kind === 'item-range' || kind === 'item-load-step') {
    const it = currentRoutine()?.items.find((x) => x.id === el.dataset.item);
    if (!it) return;
    const key = kind === 'item-range' ? 'range' : 'loadStep';
    if (!el.value) delete it[key];
    else it[key] = key === 'loadStep' ? Number(el.value) : el.value;
    it.goal = null;
    save();
    render();
  } else if (kind === 'item-rest') {
    const r = currentRoutine();
    const it = r && r.items.find((x) => x.id === el.dataset.item);
    if (!it) return;
    for (const { item } of SS.blockAt(r.items, r.items.indexOf(it))) setRest(item, el.value);
    save();
  } else if (kind === 'entry-rest') {
    const w = state.activeWorkout;
    const items = state.routines.find((r) => r.id === w.routineId)?.items || [];
    for (const { item: e } of SS.blockAt(w.entries, Number(el.dataset.e))) {
      setRest(e, el.value);
      // a escolha feita no treino fica na rotina para a próxima vez
      const it = items.find((x) => x.id === e.itemId);
      if (it) setRest(it, el.value);
    }
    save();
  } else if (kind === 'volume') {
    commitVolume();
  } else if (kind === 'color-hex' && colorEdit) {
    const hex = `#${el.value.trim().replace(/^#/, '').toLowerCase()}`;
    if (Theme.isHex(hex)) Object.assign(colorEdit, { hex }, Theme.hexToHsl(hex));
    else toast('Use um código como #ff7a1a');
    showColorEdit();
  } else if (kind === 'default-rest') {
    state.settings.restSeconds = Number(el.value);
    save();
  } else if (kind === 'set-weight' || kind === 'set-reps') {
    readSetInputs(Number(el.dataset.e), Number(el.dataset.s));
    save();
  } else if (kind === 'evo-ex') {
    go(el.value ? `evolucao/${encodeURIComponent(el.value)}` : 'evolucao');
  } else if (kind === 'photo') {
    const file = el.files && el.files[0];
    if (!file) return;
    await pickPhoto(file);
    el.value = '';
  } else if (kind === 'import') {
    const file = el.files && el.files[0];
    if (!file) return;
    const text = await file.text();
    el.value = '';
    if (!(await confirmModal('Importar backup?', 'Os dados atuais deste aparelho serão substituídos pelos do arquivo.', 'Importar', { danger: true }))) return;
    try {
      importJson(text);
      raiseGoals();
      applyTheme();
      stopRest();
      go('');
      render();
      toast('Backup importado');
    } catch (err) {
      toast(err.message || 'Arquivo inválido');
    }
  }
});

// Tocar num campo de número seleciona tudo, pra digitar a carga nova direto.
// O mouseup/touchend logo depois do foco desfaz a seleção, por isso ele é cancelado uma vez.
let selectOnUp = null;
document.addEventListener('focusin', (ev) => {
  if (!ev.target.matches('.set-in, .step-in')) return;
  ev.target.select();
  selectOnUp = ev.target;
});
document.addEventListener('mouseup', (ev) => {
  if (selectOnUp && ev.target === selectOnUp) ev.preventDefault();
  selectOnUp = null;
});
document.addEventListener('touchend', () => {
  const el = selectOnUp;
  selectOnUp = null;
  if (el) setTimeout(() => el.setSelectionRange(0, el.value.length), 0);
});

setInterval(() => {
  const el = $('#elapsed');
  if (el && state.activeWorkout) el.textContent = `${Math.max(0, Math.floor((now() - new Date(state.activeWorkout.startedAt)) / 60000))} min`;
}, 15000);

const VIEWS = {
  '': viewHome,
  rotinas: viewRoutines,
  rotina: viewRoutine,
  treino: viewWorkout,
  exercicios: viewExercises,
  exercicio: viewExercise,
  evolucao: viewEvolution,
  peso: viewWeight,
  ...diet.views,
  ajustes: viewSettings,
};

window.addEventListener('hashchange', render);
applyTheme();
raiseGoals();
render();
startUpdates();
startRestSync();
startPhotos();

// No APK os arquivos já vêm dentro do app; o service worker só serve para a versão web.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
