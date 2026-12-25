// Telas da dieta. As peças comuns (modal, aviso, confirmação...) vêm de app.js.
import { state, save, uid } from './store.js';
import * as S from './stats.js';
import * as D from './diet.js';
import { baseFood, searchFoods } from './foods.js';
import { cleanCode, isStoreCode } from './barcode.js';
import { findProduct } from './products.js';
import { readPhoto, startCamera } from './scanner.js';
import { lineChart } from './charts.js';

export function createDietUi({ $, esc, num, showNum, fmtInt, fmtDay, header, sheet, openModal, closeModal, confirmModal, toast, render, go, chartColor, ICON, APK_URL, CameraAccess }) {
  const today = () => S.dateKey(new Date());
  const lastKg = () => S.bodyweightSummary(state.bodyweights)?.last.kg || 0;
  const targets = () => D.targetsOf(state.diet, lastKg(), new Date().getFullYear());
  const customFood = (id) => state.diet.foods.find((f) => f.id === id);
  const foodOf = (it) => customFood(it.food) || baseFood(it.food) || D.foodFromItem(it);
  const mealName = (id) => D.MEALS.find((m) => m.id === id).name;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  let pickedDay = null; // null = hoje, inclusive depois da meia-noite
  const day = () => pickedDay || today();
  const entries = () => state.diet.log[day()] || [];
  function setEntries(list) {
    if (list.length) state.diet.log[day()] = list;
    else delete state.diet.log[day()];
    save();
    render();
  }
  const dayName = (d) => (d === today() ? 'Hoje' : d === D.shiftDay(today(), -1) ? 'Ontem' : fmtDay(`${d}T12:00`));

  // Campos de número inteiro: "2.500" é dois mil e quinhentos.
  const whole = (v) => Math.round(num(v.replace(/\.(?=\d{3}(\D|$))/g, '')));
  const round2 = (n) => Math.round(n * 100) / 100;
  const showQtyNum = (n) => String(round2(n)).replace('.', ',');
  const qtyText = (it) => (it.measure ? `${showQtyNum(it.qty)} × ${esc(it.measure)} · ${showNum(it.g)} g` : `${showNum(it.g)} g`);
  const macroText = (t) => `P ${showNum(t.p)} · C ${showNum(t.c)} · G ${showNum(t.f)}`;

  function bar(value, target, color) {
    return `<div class="diet-bar"><div style="width:${Math.min(100, target ? (value / target) * 100 : 0)}%;background:${color}"></div></div>`;
  }
  function summary(t, target) {
    const macro = (label, k, color) =>
      `<div class="macro"><small>${label}</small><b>${fmtInt(t[k])}${target ? `<i>/${fmtInt(target[k])}</i>` : ''} g</b>${target ? bar(t[k], target[k], color) : ''}</div>`;
    const left = target ? target.kcal - t.kcal : 0;
    return `<div class="card diet-sum">
      <div class="diet-kcal"><b>${fmtInt(t.kcal)}</b><span>${target ? `de ${fmtInt(target.kcal)} kcal` : 'kcal'}</span>
        ${target ? `<em>${left >= 0 ? `faltam <b>${fmtInt(left)}</b>` : `<b>${fmtInt(-left)}</b> acima`}</em>` : ''}</div>
      ${target ? bar(t.kcal, target.kcal, 'var(--accent)') : ''}
      <div class="macros">${macro('Proteína', 'p', 'var(--blue-ink)')}${macro('Carboidrato', 'c', 'var(--gold-ink)')}${macro('Gordura', 'f', 'var(--red-ink)')}</div>
    </div>`;
  }

  // ---------- dia atípico ----------
  function freeCard() {
    if (!D.isFreeDay(state.diet, day())) return '<div class="row-btns tight free-btn"><button class="btn ghost" data-act="diet-free">Marcar como dia atípico</button></div>';
    return `<div class="card">
      <div class="meal-head"><h2>Dia atípico</h2></div>
      <p class="muted small">Sem meta de calorias neste dia. Anotar o que comeu é opcional e não entra nas médias.</p>
      <button class="btn ghost sm" data-act="diet-free">Voltar ao dia normal</button>
    </div>`;
  }

  // ---------- água ----------
  const liters = (ml) => String(round2(ml / 1000)).replace('.', ',');
  function waterCard() {
    const ml = D.waterOf(state.diet, day());
    const goal = D.waterGoalOf(state.diet, lastKg());
    return `<div class="card">
      <div class="meal-head"><h2>Água</h2><span>${liters(ml)} <small class="muted">de ${liters(goal)} L</small></span></div>
      ${bar(ml, goal, 'var(--blue-ink)')}
      <p class="muted small">${ml >= goal ? 'Meta de água batida!' : `Faltam ${liters(goal - ml)} L`}</p>
      <div class="water-btns">${[200, 300, 500].map((n) => `<button class="btn ghost sm" data-act="water-add" data-ml="${n}">+${n} ml</button>`).join('')}<button class="btn ghost sm" data-act="water-other">Outro</button></div>
      ${ml ? '<button class="btn ghost sm water-undo" data-act="water-undo">Desfazer último</button>' : ''}
    </div>`;
  }
  function addWater(ml) {
    if (!(ml >= D.LIMITS.water[0] && ml <= D.LIMITS.water[1])) return toast('Digite entre 10 e 3.000 ml');
    const goal = D.waterGoalOf(state.diet, lastKg());
    const before = D.waterOf(state.diet, day());
    state.diet.water[day()] = [...(state.diet.water[day()] || []), ml];
    save();
    closeModal();
    render();
    if (before < goal && before + ml >= goal) toast('Meta de água batida!');
  }

  // ---------- diário ----------
  function itemRow(it, act, check = '') {
    return `<div class="food-row">${check}<button class="food-open" data-act="${act}" data-id="${esc(it.id)}"><span><b>${esc(it.name)}</b><small>${qtyText(it)}</small></span><em>${fmtInt(it.kcal)}</em></button></div>`;
  }
  const checkBtn = (act, id, on) => `<button class="check ${on ? 'on' : ''}" data-act="${act}" data-id="${esc(id)}" aria-label="Comi" aria-pressed="${on}">${ICON.check}</button>`;

  function mealCard(meal, list, waiting, yesterday) {
    const mine = list.filter((it) => it.meal === meal.id);
    const todo = waiting.filter((it) => it.meal === meal.id);
    const t = D.totals(mine);
    const again = !mine.length && !todo.length && yesterday.some((it) => it.meal === meal.id);
    const small = [
      todo.length > 1 ? `<button class="btn ghost sm" data-act="diet-plan-all" data-meal="${meal.id}">Comi tudo do plano</button>` : '',
      again ? `<button class="btn ghost sm" data-act="diet-again" data-meal="${meal.id}">Repetir dia anterior</button>` : '',
      mine.length > 1 ? `<button class="btn ghost sm" data-act="diet-meal-save" data-meal="${meal.id}">Salvar refeição</button>` : '',
    ].join('');
    return `<div class="card meal">
      <div class="meal-head"><h2>${meal.name}</h2>${mine.length ? `<span>${fmtInt(t.kcal)} kcal</span>` : ''}</div>
      ${mine.length ? `<p class="muted small">${macroText(t)}</p>` : ''}
      ${mine.map((it) => itemRow(it, 'diet-edit', it.plan ? checkBtn('diet-uncheck', it.id, true) : '')).join('')}
      ${todo.map((it) => `<div class="todo">${itemRow(it, 'diet-check', checkBtn('diet-check', it.id, false))}</div>`).join('')}
      <div class="meal-btns"><button class="btn ghost sm add" data-act="diet-add" data-meal="${meal.id}">+ Adicionar</button>${small}</div>
    </div>`;
  }

  function viewDiary() {
    const d = day();
    const list = entries();
    const waiting = D.pendingPlan(state.diet, d);
    const before = state.diet.log[D.shiftDay(d, -1)] || [];
    const free = D.isFreeDay(state.diet, d);
    const target = free ? null : targets();
    const link = (to, title, text) => `<button class="card row-card" data-act="go" data-to="${to}"><div><b>${title}</b><small>${text}</small></div><span class="cta-go">›</span></button>`;
    return `${header('Dieta', { right: `<button class="icon-btn" data-act="diet-scan-day" aria-label="Ler código de barras">${ICON.barcode}</button><button class="icon-btn" data-act="go" data-to="dieta-meta" aria-label="Meta diária">${ICON.gear}</button>` })}
    <div class="day-nav"><button class="icon-btn" data-act="diet-day" data-d="-1" aria-label="Dia anterior">${ICON.back}</button><b>${dayName(d)}</b>
      <button class="icon-btn next" data-act="diet-day" data-d="1" aria-label="Próximo dia" ${d >= today() ? 'disabled' : ''}>${ICON.back}</button></div>
    ${target || free ? '' : `<button class="card cta live" data-act="go" data-to="dieta-meta"><span class="pulse"></span><div><b>Defina sua meta diária</b><small>Calorias e proteína pelo seu peso e objetivo.</small></div><span class="cta-go">Definir</span></button>`}
    ${free && !list.length ? '' : summary(D.totals(list), target)}
    ${freeCard()}
    ${waterCard()}
    ${D.MEALS.map((m) => mealCard(m, list, waiting, before)).join('')}
    ${link('dieta-plano', 'Plano do dia', state.diet.plan.length ? `${plural(state.diet.plan.length, 'item', 'itens')} · ${fmtInt(D.totals(state.diet.plan).kcal)} kcal` : 'Monte sua dieta e só marque o que comeu')}
    ${link('dieta-evolucao', 'Evolução da dieta', 'Calorias e proteína junto com o peso')}
    <p class="muted small center">Alimentos: Tabela TACO, 4ª edição (NEPA/Unicamp), completada com a USDA. Itens com “(estimativa)” são calculados pelos ingredientes. Código de barras: Open Food Facts (licença ODbL). Medidas caseiras são aproximadas.</p>`;
  }

  function homeCard() {
    const target = targets();
    const t = D.totals(state.diet.log[today()] || []);
    const text = D.isFreeDay(state.diet, today())
      ? `<b>Dia atípico</b><small>${t.kcal ? `${fmtInt(t.kcal)} kcal anotadas, sem meta hoje` : 'Sem meta de calorias hoje'}</small>`
      : target
        ? `<b>${fmtInt(t.kcal)} de ${fmtInt(target.kcal)} kcal</b><small>Proteína ${fmtInt(t.p)} de ${fmtInt(target.p)} g</small>${bar(t.kcal, target.kcal, 'var(--accent)')}`
        : t.kcal
          ? `<b>${fmtInt(t.kcal)} kcal hoje</b><small>Defina uma meta para acompanhar</small>`
          : '<b>Contar calorias</b><small>Defina sua meta e registre o que comeu</small>';
    const water = `<small>Água ${liters(D.waterOf(state.diet, today()))} de ${liters(D.waterGoalOf(state.diet, lastKg()))} L</small>`;
    return `<h2 class="sec">Dieta de hoje</h2><button class="card row-card" data-act="diet-today"><div>${text}${water}</div><span class="cta-go">›</span></button>`;
  }

  // ---------- plano ----------
  function viewPlan() {
    const { plan } = state.diet;
    const canCopy = !plan.length && (state.diet.log[today()] || []).length;
    return `${header('Plano do dia', { back: 'dieta' })}
    <p class="muted">Monte o que você come num dia normal. No diário, é só marcar o que comeu; troca e extra entram pelo + Adicionar.</p>
    ${canCopy ? '<button class="btn primary big" data-act="diet-plan-copy">Usar o que comi hoje</button>' : ''}
    ${summary(D.totals(plan), targets())}
    ${D.MEALS.map((m) => {
      const mine = plan.filter((it) => it.meal === m.id);
      return `<div class="card meal"><div class="meal-head"><h2>${m.name}</h2>${mine.length ? `<span>${fmtInt(D.totals(mine).kcal)} kcal</span>` : ''}</div>
        ${mine.map((it) => itemRow(it, 'diet-plan-edit')).join('')}
        <div class="meal-btns"><button class="btn ghost sm add" data-act="diet-plan-add" data-meal="${m.id}">+ Adicionar</button></div></div>`;
    }).join('')}`;
  }

  // ---------- meta ----------
  function viewTargets() {
    const p = state.diet.profile;
    const kg = lastKg();
    const year = new Date().getFullYear();
    const target = targets();
    const { manual } = state.diet;
    const young = p && year - p.born < 18;
    const options = (list, id) => list.map((x) => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${x.name}</option>`).join('');
    const field = (label, id, value, extra = '') => `<label class="field"><span>${label}</span><input id="${id}" inputmode="decimal" value="${value}" ${extra}></label>`;
    return `${header('Meta diária', { back: 'dieta' })}
    <div class="card">
      <div class="two">
        <label class="field"><span>Sexo</span><select id="dt-sex">${options([{ id: 'm', name: 'Masculino' }, { id: 'f', name: 'Feminino' }], p?.sex)}</select></label>
        ${field('Idade', 'dt-age', p ? year - p.born : '', 'placeholder="25"')}
        ${field('Altura (cm)', 'dt-height', p ? p.height : '', 'placeholder="175"')}
        ${field('Peso (kg)', 'dt-kg', kg ? showNum(kg) : '', 'placeholder="75,0"')}
      </div>
      <label class="field"><span>Rotina</span><select id="dt-activity">${options(D.ACTIVITIES, p?.activity || 'medio')}</select></label>
      <label class="field"><span>Objetivo</span><select id="dt-goal">${options(D.GOALS, p?.goal || 'manter')}</select></label>
      <button class="btn primary big" data-act="diet-calc">Calcular meta</button>
      <p class="muted small">Estimativa pela fórmula de Mifflin-St Jeor. Ela acompanha o peso que você registra. Se tiver plano de nutricionista, use os números dele abaixo.</p>
    </div>
    ${
      target
        ? `<h2 class="sec">Sua meta</h2><div class="card">
      ${!manual && target.spend ? `<p class="muted small">Gasto estimado: ${fmtInt(target.spend)} kcal por dia.${young && ['perder', 'recompor'].includes(p.goal) ? ' Para menores de 18 anos o app não calcula meta abaixo do gasto; procure um nutricionista.' : ''}</p>${p.goal === 'recompor' ? `<p class="muted small">Recompor é perder gordura e ganhar músculo ao mesmo tempo. A meta usa ${young ? '' : '10% menos calorias que o gasto e '}proteína alta, e só funciona junto com treino de força. O peso muda pouco: acompanhe pelas fotos e pelas cargas.</p>` : ''}` : ''}
      ${manual ? '<p class="muted small">Meta definida por você.</p>' : ''}`
        : '<h2 class="sec">Ou digite a sua</h2><div class="card">'
    }
      <div class="two">${field('Calorias (kcal)', 'dm-kcal', target?.kcal ?? '')}${field('Proteína (g)', 'dm-p', target?.p ?? '')}${field('Carboidrato (g)', 'dm-c', target?.c ?? '')}${field('Gordura (g)', 'dm-f', target?.f ?? '')}</div>
      <div class="row-btns tight">${manual && p ? '<button class="btn ghost" data-act="diet-auto">Voltar à estimativa</button>' : ''}<button class="btn ghost" data-act="diet-manual">Salvar estes números</button></div>
    </div>
    <h2 class="sec">Água</h2>
    <div class="card">
      <p class="muted small">${state.diet.waterGoal ? 'Meta definida por você.' : kg ? 'Estimativa de 35 ml por quilo. Acompanha o peso que você registra.' : 'Registre seu peso para o app estimar a sua meta.'}</p>
      ${field('Meta por dia (ml)', 'dm-water', D.waterGoalOf(state.diet, kg))}
      <div class="row-btns tight">${state.diet.waterGoal ? '<button class="btn ghost" data-act="water-auto">Voltar à estimativa</button>' : ''}<button class="btn ghost" data-act="water-goal">Salvar meta de água</button></div>
    </div>`;
  }

  function calcTargets() {
    const year = new Date().getFullYear();
    const age = Math.round(num($('#dt-age').value));
    const height = Math.round(num($('#dt-height').value));
    const kg = S.round1(num($('#dt-kg').value));
    if (!(age >= D.LIMITS.age[0] && age <= D.LIMITS.age[1])) return toast('Digite uma idade entre 14 e 100');
    if (!(height >= D.LIMITS.height[0] && height <= D.LIMITS.height[1])) return toast('Digite a altura em centímetros (ex.: 175)');
    if (!(kg >= 20 && kg <= 400)) return toast('Digite um peso válido (ex.: 78,5)');
    if (kg !== lastKg()) {
      const now = state.bodyweights.find((e) => e.date === today());
      if (now) now.kg = kg;
      else state.bodyweights.push({ id: uid(), date: today(), kg });
    }
    state.diet.profile = { sex: $('#dt-sex').value, born: year - age, height, activity: $('#dt-activity').value, goal: $('#dt-goal').value };
    state.diet.manual = null;
    save();
    render();
    toast(`Meta: ${fmtInt(targets().kcal)} kcal por dia`);
  }
  function saveManual() {
    const [kcal, p, c, f] = ['kcal', 'p', 'c', 'f'].map((k) => whole($(`#dm-${k}`).value));
    if (!(kcal >= D.LIMITS.kcal[0] && kcal <= D.LIMITS.kcal[1])) return toast('Digite entre 1.000 e 7.000 kcal');
    if ([p, c, f].some((v) => v < 0 || v > 1500)) return toast('Confira os gramas');
    state.diet.manual = { kcal, p, c, f };
    save();
    render();
    toast('Meta salva');
  }

  // ---------- evolução ----------
  let period = 30;
  function viewTrend() {
    const list = D.dailySeries(state.diet, today(), period);
    const avg = D.averages(list);
    const target = targets();
    const from = D.shiftDay(today(), -period);
    const freeDays = state.diet.free.filter((d) => d >= from && d < today()).length;
    const weights = (S.bodyweightSummary(state.bodyweights)?.sorted || []).filter((e) => e.date >= from);
    const t = (d) => S.parseDateKey(d).getTime();
    const chart = (title, points, opts) => `<h2 class="sec">${title}</h2><div class="card">${lineChart(points, { highlightMax: false, ...opts })}</div>`;
    return `${header('Evolução da dieta', { back: 'dieta' })}
    <div class="chips">${[7, 30, 90].map((n) => `<button class="chip ${n === period ? 'on' : ''}" data-act="diet-period" data-n="${n}">${n} dias</button>`).join('')}</div>
    ${
      avg
        ? `<div class="tiles"><div class="tile"><b>${fmtInt(avg.kcal)}</b><small>kcal por dia</small></div><div class="tile"><b>${avg.p} g</b><small>proteína</small></div><div class="tile"><b>${list.length}</b><small>${list.length === 1 ? 'dia anotado' : 'dias anotados'}</small></div></div>
      ${chart('Calorias', list.map((x) => ({ t: t(x.day), y: x.kcal })), { color: chartColor('#ff974c'), unit: 'kcal', target: target?.kcal })}
      ${chart('Proteína (g)', list.map((x) => ({ t: t(x.day), y: x.p })), { color: chartColor('#4dabf7'), unit: 'g', target: target?.p })}`
        : '<p class="empty">Os gráficos começam amanhã, com o primeiro dia completo de registro.</p>'
    }
    ${freeDays ? `<p class="muted small center">${plural(freeDays, 'dia atípico ficou', 'dias atípicos ficaram')} fora das médias e dos gráficos.</p>` : ''}
    ${weights.length ? chart('Peso (kg)', weights.map((e) => ({ t: t(e.date), y: e.kg })), { color: chartColor('#38d9a9'), unit: 'kg' }) : ''}
    ${avg && target ? '<p class="muted small center">A linha tracejada é a sua meta de hoje. O dia atual só entra depois que acabar.</p>' : ''}`;
  }

  // ---------- adicionar alimento ----------
  // sel: { plan, meal, tab, q } na lista; mais { food, measure, qty, editing } na escolha da quantidade.
  // askMeal: veio do leitor no alto do diário, sem refeição escolhida.
  let sel = null;
  function openAdd(meal, plan = false) {
    sel = { plan, meal, tab: 'recentes', q: '' };
    showList();
  }
  function showList() {
    openModal(
      `<div class="sheet tall"><div class="sheet-head"><h3>${mealName(sel.meal)}</h3><button class="icon-btn" data-act="close-modal" aria-label="Fechar">${ICON.close}</button></div>
      <div class="sheet-body"><div class="search-row"><input class="search" placeholder="Buscar alimento..." data-input="diet-q" value="${esc(sel.q)}" autocomplete="off"><button class="icon-btn" data-act="diet-scan" aria-label="Ler código de barras">${ICON.barcode}</button></div><div id="diet-list"></div></div>
      <div class="sheet-foot"><button class="btn ghost" data-act="diet-food-new">Criar alimento</button><button class="btn primary" data-act="close-modal">Pronto</button></div></div>`,
    );
    showResults();
  }
  function foodPick(f) {
    return `<button class="pick" data-act="diet-pick" data-id="${esc(f.id)}"><span class="pick-txt"><b>${esc(f.name)}</b><small>${fmtInt(f.kcal)} kcal em 100 g · ${macroText({ p: S.round1(f.p), c: S.round1(f.c), f: S.round1(f.f) })}</small></span><span class="cta-go">+</span></button>`;
  }
  function showResults() {
    const box = $('#diet-list');
    if (sel.q.trim()) {
      const found = searchFoods(sel.q, state.diet.foods);
      box.innerHTML = found.length
        ? `${found.slice(0, 40).map(foodPick).join('')}${found.length > 40 ? '<p class="muted small center">Digite mais uma palavra pra refinar.</p>' : ''}`
        : '<p class="empty">Não achei. Toque em "Criar alimento" e copie os números do rótulo.</p>';
      return;
    }
    const tabs = { recentes: 'Recentes', refeicoes: 'Refeições salvas', meus: 'Meus alimentos' };
    let list = '';
    if (sel.tab === 'recentes') {
      list = D.recentItems(state.diet.log)
        .map((it) => `<button class="pick" data-act="diet-recent" data-id="${esc(it.food)}"><span class="pick-txt"><b>${esc(it.name)}</b><small>${qtyText(it)} · ${fmtInt(it.kcal)} kcal</small></span><span class="cta-go">+</span></button>`)
        .join('');
    } else if (sel.tab === 'refeicoes') {
      list = state.diet.meals
        .map((m) => `<div class="pick"><button class="pick-txt" data-act="diet-meal-use" data-id="${esc(m.id)}"><b>${esc(m.name)}</b><small>${plural(m.items.length, 'item', 'itens')} · ${fmtInt(D.totals(m.items).kcal)} kcal</small></button><button class="icon-btn sm danger" data-act="diet-meal-delete" data-id="${esc(m.id)}" aria-label="Apagar">${ICON.trash}</button></div>`)
        .join('');
    } else {
      list = state.diet.foods.map((f) => `<div class="pick-line">${foodPick(f)}<button class="btn ghost sm" data-act="diet-food-edit" data-id="${esc(f.id)}">Editar</button></div>`).join('');
    }
    const empty = { recentes: 'Busque pelo nome, por exemplo "arroz branco". O que você usar aparece aqui.', refeicoes: 'No diário, toque em "Salvar refeição" pra guardar uma combinação que você repete.', meus: 'Crie aqui o seu whey, a sua marmita e o que não achar na busca.' };
    box.innerHTML = `<div class="chips">${Object.entries(tabs).map(([k, l]) => `<button class="chip ${k === sel.tab ? 'on' : ''}" data-act="diet-tab" data-t="${k}">${l}</button>`).join('')}</div>${list || `<p class="empty">${empty[sel.tab]}</p>`}`;
  }

  function pick(food, last = null) {
    const measure = last ? food.measures.find((m) => m.label === last.measure) || null : food.measures[0] || null;
    Object.assign(sel, { food, measure, qty: last && (measure || !last.measure) ? last.qty : measure ? 1 : last ? last.g : 100 });
    showQty();
  }
  const currentItem = () => D.makeItem(sel.food, sel.meal, sel.qty, sel.measure);
  function showQty() {
    const { food, measure, qty, editing } = sel;
    const chip = (m, i) => `<button class="chip ${m === measure ? 'on' : ''}" data-act="diet-measure" data-i="${i}">${m ? `${esc(m.label)} · ${showNum(m.g)} g` : 'gramas'}</button>`;
    openModal(
      sheet(
        esc(food.name),
        `<p class="muted small">${fmtInt(food.kcal)} kcal em 100 g</p>
        <div class="chips wrap">${food.measures.map(chip).join('')}${chip(null, -1)}</div>
        <div class="stepper-row qty"><button class="step-btn" data-act="diet-qty" data-d="-1" aria-label="Menos">−</button>
          <input class="step-in" id="diet-qty" inputmode="decimal" data-input="diet-qty" value="${showQtyNum(qty)}" aria-label="Quantidade">
          <button class="step-btn" data-act="diet-qty" data-d="1" aria-label="Mais">+</button></div>
        <div class="tiles" id="diet-preview"></div>
        ${editing || sel.askMeal ? `<label class="field"><span>Refeição</span><select data-input="diet-meal">${D.MEALS.map((m) => `<option value="${m.id}" ${m.id === sel.meal ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>` : ''}`,
        editing
          ? '<button class="btn danger" data-act="diet-remove">Remover</button><button class="btn primary" data-act="diet-save">Salvar</button>'
          : '<button class="btn ghost" data-act="diet-list">Voltar</button><button class="btn primary" data-act="diet-save">Adicionar</button>',
      ),
    );
    preview();
  }
  function preview() {
    const it = currentItem();
    const tile = (v, l) => `<div class="tile"><b>${v}</b><small>${l}</small></div>`;
    $('#diet-preview').innerHTML = tile(fmtInt(it.kcal), 'kcal') + tile(showNum(it.p), 'proteína') + tile(showNum(it.c), 'carbo') + tile(showNum(it.f), 'gordura');
  }
  function saveItem() {
    const it = currentItem();
    if (!(it.g >= D.LIMITS.grams[0] && it.g <= D.LIMITS.grams[1])) return toast('Confira a quantidade');
    const list = sel.plan ? state.diet.plan : entries();
    if (sel.editing) {
      Object.assign(list.find((x) => x.id === sel.editing), it);
      closeModal();
    } else {
      const next = { id: uid(), ...it, ...(sel.plan ? { since: today() } : {}) };
      if (sel.plan) state.diet.plan.push(next);
      else state.diet.log[day()] = [...list, next];
      toast(`${fmtInt(it.kcal)} kcal em ${mealName(sel.meal).toLowerCase()}`);
      Object.assign(sel, { q: '', askMeal: false });
      showList();
    }
    save();
    render();
  }
  function edit(list, id, plan) {
    const it = list.find((x) => x.id === id);
    if (!it) return;
    sel = { plan, meal: it.meal, editing: id };
    pick(foodOf(it), it);
  }

  // ---------- código de barras ----------
  // O APK antigo não tem permissão de câmera; no navegador quem pergunta é ele mesmo.
  const oldApk = !!window.Capacitor?.isNativePlatform?.() && !CameraAccess;
  const AIM = 'Aponte para o código, com ele inteiro no quadro.';
  let scan = null; // { cam, paused } enquanto o leitor está aberto
  function stopScan() {
    scan?.cam?.stop();
    scan = null;
  }
  function openScan() {
    openModal(
      sheet(
        'Código de barras',
        `${oldApk ? '' : `<div class="scan" id="scan-box"><video playsinline muted></video><i></i><button class="btn ghost sm" id="scan-torch" data-act="diet-torch" aria-pressed="false" hidden>Luz</button></div>`}
        <p id="scan-msg" class="small">${oldApk ? 'Fotografe o código com a câmera do celular e escolha a foto aqui, ou digite os números.' : AIM}</p>
        <div id="scan-help">${oldApk ? `<p class="muted small">Para ler direto pela câmera, instale uma vez o aplicativo novo por cima deste. Seus dados continuam.</p><div class="row-btns tight"><a class="btn ghost" href="${APK_URL}" target="_blank" rel="noopener">Baixar aplicativo novo</a></div>` : ''}</div>
        <div class="row-btns tight"><label class="btn ghost">${oldApk ? 'Escolher foto do código' : 'Usar uma foto'}<input type="file" accept="image/*" ${oldApk ? '' : 'capture="environment"'} data-input="diet-code-photo" hidden></label></div>
        <div class="field"><span>Ou digite os números</span><div class="search-row"><input id="scan-code" inputmode="numeric" maxlength="20" placeholder="7891000100103" autocomplete="off" aria-label="Números do código"><button class="btn primary" data-act="diet-code-typed">Buscar</button></div></div>
        <p class="muted small">O produto é procurado no Open Food Facts. Só o número do código é enviado.</p>`,
        sel.askMeal ? '' : '<button class="btn ghost" data-act="diet-list">Voltar</button>',
      ),
      { onClose: stopScan },
    );
    if (!oldApk) startScan();
  }
  async function startScan() {
    const mine = (scan = { cam: null, paused: false });
    try {
      const cam = await startCamera($('#scan-box video'), (code) => {
        if (scan !== mine) return;
        navigator.vibrate?.(60);
        lookup(code);
      });
      if (scan !== mine) return cam.stop();
      mine.cam = cam;
      $('#scan-torch').hidden = !cam.torch;
      if ($('#scan-box').hidden) $('#scan-msg').textContent = AIM; // a permissão acabou de ser liberada
      $('#scan-box').hidden = false;
      $('#scan-help').innerHTML = '';
    } catch (err) {
      if (scan !== mine) return;
      const blocked = err.name === 'NotAllowedError';
      $('#scan-box').hidden = true;
      $('#scan-msg').textContent = `${blocked ? 'A câmera está bloqueada para o app.' : 'Não consegui abrir a câmera.'} Você ainda pode usar uma foto ou digitar os números.`;
      $('#scan-help').innerHTML = blocked && CameraAccess ? '<div class="row-btns tight"><button class="btn ghost" data-act="diet-camera-settings">Liberar a câmera</button></div>' : '';
    }
  }
  // Fora da tela a câmera desliga; na volta ela religa se estava ligada ou se a permissão acabou de ser mexida.
  document.addEventListener('visibilitychange', () => {
    if (!scan) return;
    if (document.hidden && scan.cam) {
      scan.cam.stop();
      scan.cam = null;
      scan.paused = true;
    } else if (!document.hidden && scan.paused) startScan();
  });
  async function scanPhoto(file) {
    const msg = $('#scan-msg');
    msg.textContent = 'Lendo a foto...';
    let code = null;
    try {
      code = await readPhoto(file);
    } catch {
      // arquivo que não é imagem: mesma orientação
    }
    if (!msg.isConnected) return;
    if (code) lookup(code);
    else msg.textContent = 'Não achei o código nessa foto. Tente mais de perto, sem reflexo e com as barras inteiras, ou digite os números.';
  }
  async function lookup(code) {
    const known = state.diet.foods.find((f) => f.code === code);
    if (known) return pick(known);
    if (isStoreCode(code)) {
      return openModal(
        sheet('Etiqueta do mercado', '<p>Esse código é impresso na balança do mercado e muda a cada compra, então ele não identifica o alimento. Busque pelo nome.</p>', '<button class="btn primary" data-act="diet-list">Buscar pelo nome</button>'),
      );
    }
    let open = true;
    openModal(sheet('Código de barras', `<p class="empty">Procurando o produto ${code}...</p>`), { onClose: () => (open = false) });
    let found;
    try {
      found = await findProduct(code);
    } catch {
      if (!open) return;
      return openModal(
        sheet(
          'Código de barras',
          `<p>Não consegui procurar o produto ${code} agora. Confira a internet e tente de novo, ou copie os números do rótulo.</p>`,
          `<button class="btn ghost" data-act="diet-code-manual" data-code="${code}">Usar o rótulo</button><button class="btn primary" data-act="diet-code-retry" data-code="${code}">Tentar de novo</button>`,
        ),
      );
    }
    if (!open) return;
    let note = 'Dados do Open Food Facts, preenchidos por usuários. Confira com o rótulo.';
    if (!found) note = 'Esse produto não está na base. Copie do rótulo os números de uma porção; na próxima leitura ele aparece na hora.';
    else if (!found.food) note = 'Achei o produto, mas sem a tabela nutricional. Copie do rótulo os números de uma porção.';
    else if (D.labelLooksOff(found.food)) note = 'Achei o produto, mas as calorias não batem com os nutrientes. Corrija pelo rótulo.';
    openFoodForm(null, { ...found, code, note });
  }
  function mealNow() {
    const h = new Date().getHours();
    return h < 10 ? 'cafe' : h < 15 ? 'almoco' : h < 18 ? 'lanche' : 'jantar';
  }

  // ---------- alimento do usuário ----------
  // draft = { code, name, food, note } vem do leitor, com o que a base sabe do produto.
  function openFoodForm(food = null, draft = {}) {
    const from = food || draft.food;
    const m = from?.measures[0];
    const v = (k) => (from ? showNum((from[k] * m.g) / 100) : '');
    const field = (label, id, value, extra = '') => `<label class="field"><span>${label}</span><input id="${id}" value="${value}" ${extra}></label>`;
    const dec = 'inputmode="decimal"';
    openModal(
      sheet(
        food ? 'Editar alimento' : 'Novo alimento',
        `<p class="${draft.note ? '' : 'muted '}small">${draft.note || 'Copie do rótulo os números de uma porção.'}</p>
        ${field('Nome', 'df-name', esc(food ? food.name : draft.code ? draft.name || '' : sel.q), 'maxlength="60" placeholder="Ex.: Whey da minha marca"')}
        <div class="two">${field('Porção (g ou ml)', 'df-portion', m ? showNum(m.g) : '', `${dec} placeholder="30"`)}${field('Nome da porção', 'df-label', m && m.label !== 'porção' ? esc(m.label) : '', 'maxlength="24" placeholder="dosador"')}
        ${field('Calorias (kcal)', 'df-kcal', v('kcal'), dec)}${field('Proteína (g)', 'df-p', v('p'), dec)}${field('Carboidrato (g)', 'df-c', v('c'), dec)}${field('Gordura (g)', 'df-f', v('f'), dec)}</div>`,
        `${food ? `<button class="btn danger" data-act="diet-food-delete" data-id="${esc(food.id)}">Excluir</button>` : '<button class="btn ghost" data-act="diet-list">Voltar</button>'}<button class="btn primary" data-act="diet-food-save" data-id="${food ? esc(food.id) : ''}" data-code="${esc((food || draft).code || '')}">Salvar</button>`,
      ),
    );
  }
  let warned = '';
  function saveFood(id, code) {
    const val = (k) => $(`#df-${k}`).value.trim();
    const label = { id: id || `m-${uid()}`, name: val('name'), portion: num(val('portion')), label: val('label'), kcal: num(val('kcal')), p: num(val('p')), c: num(val('c')), f: num(val('f')), code };
    const { food, error } = D.foodFromLabel(label);
    if (error) return toast(error);
    // Avisa uma vez; tocar de novo em Salvar aceita como está.
    const key = JSON.stringify([label.kcal, label.p, label.c, label.f]);
    if (D.labelLooksOff(label) && warned !== key) {
      warned = key;
      return toast('As calorias não batem com os nutrientes. Confira, ou toque em Salvar de novo.');
    }
    const at = state.diet.foods.findIndex((f) => f.id === food.id);
    if (at >= 0) state.diet.foods[at] = food;
    else state.diet.foods.push(food);
    save();
    if (id) {
      Object.assign(sel, { q: '', tab: 'meus' });
      showList();
      toast('Alimento atualizado');
    } else pick(food);
  }

  function openMealSave(meal) {
    openModal(
      sheet(
        'Salvar refeição',
        `<label class="field"><span>Nome</span><input id="diet-meal-name" maxlength="40" value="${mealName(meal)}"></label><p class="muted small">Ela fica em "Refeições salvas" quando você tocar em + Adicionar.</p>`,
        `<button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn primary" data-act="diet-meal-store" data-meal="${meal}">Salvar</button>`,
      ),
    );
  }
  // Cópia de um item para outro dia ou lugar, sem as marcas de onde ele estava.
  const copy = ({ id, plan, since, ...it }, extra = {}) => ({ id: uid(), ...it, ...extra });
  const eatPlan = (items) => setEntries([...entries(), ...items.map((it) => copy(it, { plan: it.id }))]);

  const actions = {
    'water-add': (el) => addWater(Number(el.dataset.ml)),
    'water-other': () =>
      openModal(
        sheet(
          'Outra quantidade',
          '<label class="field"><span>Quantidade (ml)</span><input id="water-ml" inputmode="numeric" placeholder="750"></label>',
          '<button class="btn ghost" data-act="close-modal">Cancelar</button><button class="btn primary" data-act="water-save">Adicionar</button>',
        ),
      ),
    'water-save': () => addWater(whole($('#water-ml').value)),
    'water-undo': () => {
      const left = state.diet.water[day()].slice(0, -1);
      if (left.length) state.diet.water[day()] = left;
      else delete state.diet.water[day()];
      save();
      render();
    },
    'water-goal': () => {
      const ml = whole($('#dm-water').value);
      if (!(ml >= D.LIMITS.waterGoal[0] && ml <= D.LIMITS.waterGoal[1])) return toast('Digite entre 500 e 8.000 ml');
      state.diet.waterGoal = ml;
      save();
      render();
      toast('Meta de água salva');
    },
    'water-auto': () => {
      state.diet.waterGoal = null;
      save();
      render();
    },
    'diet-today': () => {
      pickedDay = null;
      go('dieta');
    },
    'diet-day': (el) => {
      const next = D.shiftDay(day(), Number(el.dataset.d));
      pickedDay = next >= today() ? null : next;
      render();
    },
    'diet-free': () => {
      const d = day();
      const on = !D.isFreeDay(state.diet, d);
      state.diet.free = on ? [...state.diet.free, d] : state.diet.free.filter((x) => x !== d);
      save();
      render();
      toast(on ? 'Dia atípico marcado' : 'A meta voltou a valer neste dia');
    },
    'diet-add': (el) => openAdd(el.dataset.meal),
    'diet-plan-add': (el) => openAdd(el.dataset.meal, true),
    'diet-edit': (el) => edit(entries(), el.dataset.id, false),
    'diet-plan-edit': (el) => edit(state.diet.plan, el.dataset.id, true),
    'diet-check': (el) => eatPlan(D.pendingPlan(state.diet, day()).filter((it) => it.id === el.dataset.id)),
    'diet-plan-all': (el) => eatPlan(D.pendingPlan(state.diet, day()).filter((it) => it.meal === el.dataset.meal)),
    'diet-uncheck': (el) => setEntries(entries().filter((it) => it.id !== el.dataset.id)),
    'diet-again': (el) => setEntries([...entries(), ...state.diet.log[D.shiftDay(day(), -1)].filter((it) => it.meal === el.dataset.meal).map((it) => copy(it))]),
    'diet-plan-copy': () => {
      // Já marca o que foi comido hoje, para não aparecer de novo como pendente.
      for (const it of state.diet.log[today()]) {
        const item = copy(it, { since: today() });
        state.diet.plan.push(item);
        it.plan = item.id;
      }
      save();
      render();
      toast('Plano criado');
    },
    'diet-calc': () => calcTargets(),
    'diet-manual': () => saveManual(),
    'diet-auto': () => {
      state.diet.manual = null;
      save();
      render();
    },
    'diet-period': (el) => {
      period = Number(el.dataset.n);
      render();
    },
    'diet-tab': (el) => {
      sel.tab = el.dataset.t;
      showResults();
    },
    'diet-list': () => showList(),
    'diet-pick': (el) => pick(customFood(el.dataset.id) || baseFood(el.dataset.id)),
    'diet-recent': (el) => {
      const it = D.recentItems(state.diet.log).find((x) => x.food === el.dataset.id);
      pick(foodOf(it), it);
    },
    'diet-measure': (el) => {
      const next = sel.food.measures[Number(el.dataset.i)] || null;
      // Para gramas mantém o mesmo peso; para outra medida começa em 1.
      sel.qty = next ? 1 : currentItem().g;
      sel.measure = next;
      showQty();
    },
    'diet-qty': (el) => {
      const step = sel.measure ? 0.5 : 10;
      sel.qty = Math.max(step, round2(sel.qty + Number(el.dataset.d) * step));
      $('#diet-qty').value = showQtyNum(sel.qty);
      preview();
    },
    'diet-save': () => saveItem(),
    'diet-remove': () => {
      const id = sel.editing;
      closeModal();
      if (sel.plan) {
        state.diet.plan = state.diet.plan.filter((it) => it.id !== id);
        save();
        render();
      } else setEntries(entries().filter((it) => it.id !== id));
    },
    'diet-scan': () => openScan(),
    'diet-scan-day': () => {
      sel = { plan: false, meal: mealNow(), tab: 'recentes', q: '', askMeal: true };
      openScan();
    },
    'diet-torch': (el) => {
      const on = el.getAttribute('aria-pressed') !== 'true';
      scan?.cam?.torch(on).then(() => el.setAttribute('aria-pressed', on), () => toast('Não consegui ligar a luz'));
    },
    'diet-camera-settings': () => {
      scan.paused = true;
      CameraAccess.settings();
    },
    'diet-code-typed': () => {
      const code = cleanCode($('#scan-code').value);
      if (!code) return toast('Confira os números: são 8, 12 ou 13, logo abaixo das barras');
      lookup(code);
    },
    'diet-code-retry': (el) => lookup(el.dataset.code),
    'diet-code-manual': (el) => openFoodForm(null, { code: el.dataset.code }),
    'diet-food-new': () => openFoodForm(),
    'diet-food-edit': (el) => openFoodForm(customFood(el.dataset.id)),
    'diet-food-save': (el) => saveFood(el.dataset.id, el.dataset.code),
    'diet-food-delete': async (el) => {
      const food = customFood(el.dataset.id);
      if (!(await confirmModal('Excluir alimento?', `"${food.name}" sai da busca. O que você já registrou continua.`, 'Excluir', { danger: true }))) return showList();
      state.diet.foods = state.diet.foods.filter((f) => f !== food);
      save();
      showList();
    },
    'diet-meal-save': (el) => openMealSave(el.dataset.meal),
    'diet-meal-store': (el) => {
      const name = $('#diet-meal-name').value.trim();
      if (!name) return toast('Dê um nome à refeição');
      state.diet.meals.push({ id: uid(), name, items: entries().filter((it) => it.meal === el.dataset.meal).map((it) => copy(it)) });
      save();
      closeModal();
      toast('Refeição salva');
    },
    'diet-meal-use': (el) => {
      const m = state.diet.meals.find((x) => x.id === el.dataset.id);
      const items = m.items.map((it) => copy(it, { meal: sel.meal, ...(sel.plan ? { since: today() } : {}) }));
      if (sel.plan) {
        state.diet.plan.push(...items);
        save();
        render();
      } else setEntries([...entries(), ...items]);
      closeModal();
      toast(`${m.name}: ${fmtInt(D.totals(items).kcal)} kcal`);
    },
    'diet-meal-delete': async (el) => {
      const m = state.diet.meals.find((x) => x.id === el.dataset.id);
      if (await confirmModal('Apagar refeição salva?', `"${m.name}" sai da lista. O diário não muda.`, 'Apagar', { danger: true })) {
        state.diet.meals = state.diet.meals.filter((x) => x !== m);
        save();
      }
      showList();
    },
  };

  // Campos da dieta; devolve true quando o campo era daqui.
  function onInput(el) {
    if (el.dataset.input === 'diet-q') {
      sel.q = el.value;
      showResults();
    } else if (el.dataset.input === 'diet-qty') {
      sel.qty = num(el.value);
      preview();
    } else if (el.dataset.input === 'diet-meal') sel.meal = el.value;
    else if (el.dataset.input === 'diet-code-photo') {
      if (el.files[0]) scanPhoto(el.files[0]);
      el.value = '';
    }
    else return false;
    return true;
  }

  return { views: { dieta: viewDiary, 'dieta-plano': viewPlan, 'dieta-meta': viewTargets, 'dieta-evolucao': viewTrend }, actions, onInput, homeCard };
}
