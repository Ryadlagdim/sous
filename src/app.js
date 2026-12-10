import * as L from './logic.js';
import { T, MONTHS, MONTHS_SHORT, resolveLang } from './i18n.js';
import * as V from './vault.js';
import { demoData } from './demo.js';

const KEY = 'sous.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- state ----------
let S;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return L.sanitizeState(JSON.parse(raw));
  } catch { /* corrupted: fall through */ }
  return L.defaultState();
}
S = load();
let persistFailed = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); persistFailed = false; }
  catch { if (!persistFailed) toast(t('storageFull')); persistFailed = true; }
}
if (L.applyAllRecurring(S)) save();

const ui = { tab: 'overview', ym: L.ymOf(L.today()), day: L.today(), q: '', fcat: '', all: false, rq: '', rcat: '', rmonth: '', rsort: 'dateDesc', rview: 'gallery' };
let R = []; // receipts (with blobs)
let urls = []; // object URLs to revoke
let draft = null;

// ---------- i18n / format ----------
const lang = () => resolveLang(S.settings.lang);
const MANIFESTS = { fr: 'manifest.webmanifest', en: 'manifest.en.webmanifest' };
const t = (k, ...a) => { const v = (T[lang()] || T.en)[k]; return typeof v === 'function' ? v(...a) : v ?? k; };
const fmtCache = {};
function fmt(n, opts = {}) {
  const key = `${lang()}|${S.settings.currency}|${opts.compact ? 1 : 0}`;
  fmtCache[key] ||= new Intl.NumberFormat(lang() === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: S.settings.currency, maximumFractionDigits: opts.compact ? 0 : 2, minimumFractionDigits: 0 });
  return fmtCache[key].format(n);
}
const pct = (x) => Math.round(x * 100);
const monthName = (ym) => `${MONTHS[lang()][Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
const dayLabel = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(lang() === 'fr' ? 'fr-FR' : 'en-GB', o).format(new Date(`${d}T12:00:00`));
const cat = (id) => S.categories.find((c) => c.id === id) || S.categories.find((c) => c.id === 'other') || S.categories[0];
const cname = (c) => c[lang()] || c.en;
const catTag = (id) => { const c = cat(id); return `${c.icon} ${esc(cname(c))}`; };

function toast(msg, action) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button data-act="toastAction">${esc(action.label)}</button>` : ''}`;
  el.classList.add('on'); toast.action = action;
  clearTimeout(toast.tm); toast.tm = setTimeout(() => el.classList.remove('on'), action ? 6000 : 2600);
}

// ---------- charts (inline SVG, no libraries) ----------
function donut(parts, total) {
  const r = 70, c = 2 * Math.PI * r; let off = 0;
  const segs = parts.filter((p) => p.v > 0).map((p) => {
    const len = (p.v / total) * c;
    const s = `<circle r="${r}" cx="90" cy="90" fill="none" stroke="${p.color}" stroke-width="28" stroke-dasharray="${Math.max(0, len - 1.5)} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"/>`;
    off += len; return s;
  }).join('');
  return `<svg viewBox="0 0 180 180" width="170" height="170" role="img" aria-label="${esc(t('byCategory'))}"><circle r="${r}" cx="90" cy="90" fill="none" stroke="var(--chip)" stroke-width="28"/>${segs}<text x="90" y="86" text-anchor="middle" font-size="11" style="fill:var(--mut)">${esc(t('total'))}</text><text x="90" y="106" text-anchor="middle" font-size="17" font-weight="800">${esc(fmt(total, { compact: true }))}</text></svg>`;
}
function dailyBars(daily, allowance, dayNow, selected) {
  const n = daily.length, W = 640, H = 150, pad = 18, bw = W / n;
  const max = Math.max(...daily, allowance || 0, 1) * 1.12;
  let g = '';
  daily.forEach((v, i) => {
    const h = (v / max) * (H - pad), x = i * bw + bw * 0.15;
    const over = allowance != null && v > allowance;
    const fill = i + 1 === selected ? '#f59e0b' : over ? 'var(--bad)' : 'var(--pri2)';
    g += `<rect x="${x.toFixed(1)}" y="${(H - pad - h).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${Math.max(h, v > 0 ? 2 : 0).toFixed(1)}" rx="3" fill="${fill}" opacity="${i + 1 > dayNow && dayNow > 0 ? 0.25 : 1}"/>`;
    if ((i + 1) % 5 === 0 || i === 0) g += `<text x="${(x + bw * 0.35).toFixed(1)}" y="${H - 3}" text-anchor="middle" font-size="10" style="fill:var(--mut)">${i + 1}</text>`;
  });
  if (allowance != null) { const y = H - pad - (allowance / max) * (H - pad); g += `<line x1="0" x2="${W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--warn)" stroke-dasharray="5 4" stroke-width="1.5"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('dailyTrend'))}">${g}</svg>`;
}
function trendBars(rows) {
  const W = 640, H = 170, pad = 22, gw = W / rows.length;
  const max = Math.max(...rows.flatMap((r) => [r.spent, r.income]), 1) * 1.1;
  let g = '';
  rows.forEach((r, i) => {
    const x = i * gw + gw * 0.14, bw = gw * 0.34;
    const hi = (r.income / max) * (H - pad), hs = (r.spent / max) * (H - pad);
    g += `<rect x="${x}" y="${H - pad - hi}" width="${bw}" height="${hi}" rx="4" fill="var(--ok)" opacity=".55"/><rect x="${x + bw + 3}" y="${H - pad - hs}" width="${bw}" height="${hs}" rx="4" fill="var(--pri2)"/>`;
    g += `<text x="${i * gw + gw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" style="fill:var(--mut)">${esc(MONTHS_SHORT[lang()][Number(r.ym.slice(5)) - 1])}</text>`;
    if (r.spent > 0) g += `<text x="${x + bw + 3 + bw / 2}" y="${H - pad - hs - 4}" text-anchor="middle" font-size="10">${esc(fmt(r.spent, { compact: true }))}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('trend6'))}">${g}</svg>`;
}
const bar = (ratio, cls = '') => `<div class="bar"><i class="${cls}" style="width:${Math.min(100, Math.max(0, ratio * 100)).toFixed(1)}%"></i></div>`;

// ---------- insight text ----------
function insightText(i) {
  const p = { ...i.p };
  if (p.cat) p.cat = `${cat(p.cat).icon} ${cname(cat(p.cat))}`;
  for (const k of ['amount', 'over', 'left', 'projected', 'income', 'diff']) if (k in p) p[k] = fmt(p[k]);
  for (const k of ['pct', 'rate']) if (k in p) p[k] = pct(p[k]);
  return t(`i_${i.k}`, p);
}
const INSIGHT_ICON = { top: '🥇', left: '💰', over_income: '⚠️', safe: '🧭', pace: '📈', over_budget: '🚨', near_budget: '🟡', up: '⬆️', down: '⬇️', peak: '📍', fixed: '🔒' };

// ---------- views ----------
function monthNav() {
  const cur = L.ymOf(L.today());
  return `<div class="monthnav"><button data-act="prevMonth" aria-label="${esc(t('prev'))}">‹</button><b>${esc(monthName(ui.ym))}</b><button data-act="nextMonth" aria-label="${esc(t('next'))}" ${ui.ym >= cur ? 'disabled' : ''}>›</button></div>`;
}
function banners() {
  let h = '';
  const todayStr = L.today();
  if (ui.ym === L.ymOf(todayStr) && !S.expenses.some((e) => e.date === todayStr) && new Date().getHours() >= 18 && S.expenses.length)
    h += `<div class="banner"><span>📝 ${esc(t('remindLog'))}</span><button data-act="add">${esc(t('add'))}</button></div>`;
  const last = S.settings.lastBackup;
  if (!localStorage.getItem('sous.first')) localStorage.setItem('sous.first', L.today());
  const ageDays = (Date.now() - Date.parse(localStorage.getItem('sous.first'))) / 864e5;
  if (S.expenses.length > 20 && ageDays > 14 && (!last || (Date.now() - Date.parse(last)) / 864e5 > 30))
    h += `<div class="banner"><span>💾 ${esc(t('backupDue'))}</span><button data-act="exportJson">${esc(t('backupNow'))}</button></div>`;
  return h;
}

function viewOverview() {
  const s = L.monthStats(S, ui.ym);
  const empty = !s.count && !s.income;
  const cur = ui.ym === L.ymOf(L.today());
  const allowance = L.dailyAllowance(S, ui.ym);
  const ratio = s.income > 0 ? s.spent / s.income : s.totalBudget > 0 ? s.spent / s.totalBudget : 0;
  const parts = s.byCat.filter((c) => c.spent > 0).sort((a, b) => b.spent - a.spent);
  const ins = L.insights(S, ui.ym).slice(0, 4);
  const budgeted = s.byCat.filter((c) => c.budget > 0).sort((a, b) => b.spent / b.budget - a.spent / a.budget);
  return `${monthNav()}${banners()}<div class="grid two">
  <section class="card hero span2">
    <div class="lbl">${esc(t('left'))}</div>
    <div class="big ${s.left < 0 ? 'neg' : ''}">${esc(fmt(s.left))}</div>
    <small>${esc(t('income'))} ${esc(fmt(s.income))} · ${esc(t('spent'))} ${esc(fmt(s.spent))}</small>
    ${bar(ratio)}
    <div class="stats">
      <div class="stat"><b>${esc(fmt(s.avgPerDay, { compact: true }))}</b><span>${esc(t('avgDay'))}</span></div>
      <div class="stat"><b>${esc(fmt(s.projected, { compact: true }))}</b><span>${esc(t('projected'))}</span></div>
      <div class="stat"><b>${esc(cur && s.daysLeft > 0 ? fmt(s.safePerDay, { compact: true }) : allowance != null ? fmt(allowance, { compact: true }) : '-')}</b><span>${esc(t('safeDay'))}</span></div>
    </div>
  </section>
  ${empty ? `<section class="card span2 empty">${esc(t('noData'))}</section>` : `
  ${ins.length ? `<section class="card span2"><h2>${esc(t('insights'))}</h2>${ins.map((i) => `<div class="insight"><span class="ic">${INSIGHT_ICON[i.k] || '💡'}</span><span>${esc(insightText(i))}</span></div>`).join('')}</section>` : ''}
  <section class="card"><h2>${esc(t('byCategory'))}</h2><div class="donutwrap">${donut(parts.map((c) => ({ v: c.spent, color: cat(c.id).color })), s.spent)}<div class="legend">${parts.slice(0, 8).map((c) => `<div class="lg"><span class="dot" style="background:${cat(c.id).color}"></span><span class="nm">${cat(c.id).icon} ${esc(cname(cat(c.id)))}</span><b>${esc(fmt(c.spent, { compact: true }))}</b><span class="mut small">${pct(c.pct)}%</span></div>`).join('')}</div></div></section>
  <section class="card"><h2>${esc(t('dailyTrend'))}</h2>${dailyBars(s.daily, allowance, s.dayNow, cur ? s.dayNow : 0)}<div class="small mut">${allowance != null ? `- - ${esc(t('allowance'))}: ${esc(fmt(allowance))}` : ''}</div></section>
  ${(() => { const sm = L.savingsSummary(S, ui.ym); return sm.target > 0 || sm.saved !== 0 || sm.overall > 0 ? `<section class="card span2" data-act="tab" data-v="savings" style="cursor:pointer"><div class="row between"><h2 style="margin:0">💰 ${esc(t('savings'))}</h2><b>${esc(fmt(sm.saved))}${sm.target > 0 ? ` <span class="mut small">${esc(t('of'))} ${esc(fmt(sm.target))}</span>` : ''}</b></div>${sm.pct != null ? bar(sm.pct) : ''}<div class="small mut" style="margin-top:6px">${esc(t('totalSaved'))}: ${esc(fmt(sm.overall))}</div></section>` : ''; })()}
  <section class="card span2"><h2>${esc(t('vsBudget'))}</h2>${budgeted.length ? budgeted.map((c) => { const r = c.spent / c.budget; return `<div style="margin:10px 0"><div class="row between small"><span>${cat(c.id).icon} ${esc(cname(cat(c.id)))}</span><span class="${r > 1 ? 'bad' : r >= 0.8 ? 'warn' : 'mut'}">${esc(fmt(c.spent, { compact: true }))} ${esc(t('of'))} ${esc(fmt(c.budget, { compact: true }))}</span></div>${bar(r, r > 1 ? 'over' : r >= 0.8 ? 'warn' : '')}</div>`; }).join('') : `<div class="mut">${esc(t('noBudget'))}</div>`}</section>`}
  </div>`;
}

function entryRow(e, kind = 'exp') {
  if (kind === 'inc') return `<div class="item" data-act="editIncome" data-id="${esc(e.id)}"><div class="ico" style="background:rgba(22,163,74,.15)">💵</div><div class="mid"><b>${esc(e.source || t('incomeOne'))}</b><span class="mut small">${esc(e.note || (e.auto ? t('salary') : ''))}</span></div><div class="amt in">+${esc(fmt(e.amount))}</div></div>`;
  const c = cat(e.cat); const hasR = R.some((r) => r.expenseId === e.id);
  return `<div class="item" data-act="editExpense" data-id="${esc(e.id)}"><div class="ico" style="background:${c.color}26">${c.icon}</div><div class="mid"><b>${esc(e.note || cname(c))}</b><span class="mut small">${esc(cname(c))}${e.rec ? ` · 🔁 ${esc(t('fromRec'))}` : ''}${hasR ? ' · 🧾' : ''}</span></div><div class="amt">-${esc(fmt(e.amount))}</div></div>`;
}

function viewSpending() {
  let list = L.search(S, ui.q, ui.all ? null : ui.ym);
  if (ui.fcat) list = list.filter((e) => e.cat === ui.fcat);
  const incs = ui.all || ui.q || ui.fcat ? [] : L.inMonth(S.incomes, ui.ym);
  const rows = [...list.map((e) => ({ ...e, k: 'exp' })), ...incs.map((e) => ({ ...e, k: 'inc' }))].sort((a, b) => b.date.localeCompare(a.date));
  const byDay = new Map(); for (const r of rows) (byDay.get(r.date) || byDay.set(r.date, []).get(r.date)).push(r);
  const total = L.sum(list);
  return `${ui.all ? '' : monthNav()}<div class="grid"><section class="card">
    <div class="filters"><input class="full" id="q" type="search" placeholder="${esc(t('searchPh'))}" value="${esc(ui.q)}" autocomplete="off">
    <select id="fcat"><option value="">${esc(t('allCats'))}</option>${S.categories.map((c) => `<option value="${esc(c.id)}" ${ui.fcat === c.id ? 'selected' : ''}>${c.icon} ${esc(cname(c))}</option>`).join('')}</select>
    <label class="row small" style="margin:0"><input type="checkbox" id="allm" style="width:auto" ${ui.all ? 'checked' : ''}> ${esc(t('allMonths'))}</label></div>
    <div class="row between" style="margin-top:10px"><span class="mut small">${list.length} · ${esc(t('total'))}</span><b>${esc(fmt(total))}</b></div></section>
    <section class="card">${rows.length ? [...byDay].map(([d, items]) => `<div class="daysep"><span>${esc(dayLabel(d))}</span><span>${esc(fmt(L.sum(items.filter((x) => x.k === 'exp'))))}</span></div>${items.map((r) => entryRow(r, r.k)).join('')}`).join('') : `<div class="empty">${esc(ui.q || ui.fcat ? t('noResults') : t('noData'))}</div>`}</section></div>`;
}

function viewDay() {
  const d = ui.day, ds = L.dayStats(S, d), st = L.streaks(S);
  const todayStr = L.today();
  const week = Array.from({ length: 7 }, (_, i) => { const x = new Date(`${todayStr}T12:00:00`); x.setDate(x.getDate() - 6 + i); return L.today(x); });
  const ratio = ds.allowance ? ds.spent / ds.allowance : 0;
  return `<div class="monthnav"><button data-act="prevDay" aria-label="${esc(t('prevDay'))}">‹</button><b>${esc(d === todayStr ? t('today') : dayLabel(d, { weekday: 'long', day: 'numeric', month: 'long' }))}</b><button data-act="nextDay" aria-label="${esc(t('nextDay'))}" ${d >= todayStr ? 'disabled' : ''}>›</button></div>${banners()}
  <div class="grid two">
  <section class="card hero"><div class="lbl">${esc(ds.allowance == null ? t('spent') : ds.over ? t('overBy') : t('dayLeft'))}</div>
    <div class="big ${ds.over ? 'neg' : ''}">${esc(ds.allowance == null ? fmt(ds.spent) : fmt(Math.abs(ds.left)))}</div>
    <small>${esc(t('spent'))} ${esc(fmt(ds.spent))}${ds.allowance != null ? ` · ${esc(t('allowance'))} ${esc(fmt(ds.allowance))}` : ''}</small>
    ${ds.allowance != null ? bar(ratio, ds.over ? 'over' : '') : `<div class="small" style="margin-top:10px">${esc(t('noAllowance'))}</div>`}</section>
  <section class="card"><h2>🔥</h2><div class="streak"><div><b>${st.logging}</b><span class="small mut">${esc(t('streakLog', st.logging))}</span></div><div><b>${st.under}</b><span class="small mut">${esc(t('streakUnder', st.under))}</span></div></div>
    <div class="week" style="margin-top:12px">${week.map((x) => { const y = L.dayStats(S, x); return `<button data-act="pickDay" data-d="${x}" class="${x === d ? 'sel' : ''} ${y.allowance != null && y.spent > 0 ? (y.over ? 'over' : 'ok') : ''}"><span>${esc(dayLabel(x, { weekday: 'narrow' }))}</span><b>${Number(x.slice(8))}</b></button>`; }).join('')}</div></section>
  <section class="card span2">${ds.items.length ? ds.items.map((e) => entryRow(e)).join('') : `<div class="empty">${esc(t('nothingDay'))}</div>`}<div class="btns"><button class="btn" data-act="addOn" data-d="${d}">+ ${esc(t('add'))}</button></div></section></div>`;
}

function viewBudget() {
  const sal = S.settings.salary;
  const s = L.monthStats(S, ui.ym);
  const catRows = S.categories.map((c) => `<div class="item" style="cursor:default"><div class="ico" style="background:${c.color}26">${c.icon}</div><div class="mid"><b>${esc(cname(c))}</b><span class="mut small">${esc(t('spent'))}: ${esc(fmt(s.byCat.find((x) => x.id === c.id)?.spent || 0))} ${esc(t('thisMonth'))}</span></div><input style="width:110px;text-align:right" inputmode="decimal" data-chg="budget" data-id="${esc(c.id)}" value="${c.budget || ''}" placeholder="0" aria-label="${esc(cname(c))}"></div>`).join('');
  const recs = S.recurring.map((r) => `<div class="item" data-act="editRec" data-id="${esc(r.id)}"><div class="ico" style="background:${cat(r.cat).color}26">${cat(r.cat).icon}</div><div class="mid"><b>${esc(r.note || cname(cat(r.cat)))}</b><span class="mut small">${esc(t('every'))} ${r.day}${r.active ? '' : ` · ${esc(t('pause'))}`}</span></div><div class="amt">${esc(fmt(r.amount))}</div></div>`).join('');
  return `<div class="grid two">
  <section class="card"><h2>${esc(t('salarySetup'))}</h2><div class="mut small">${esc(t('salaryHint'))}</div>
    <label>${esc(t('salaryAmount'))}</label><input id="sal-amt" inputmode="decimal" value="${sal.amount || ''}" placeholder="0">
    <div class="row"><div style="flex:1"><label>${esc(t('salaryDay'))}</label><input id="sal-day" type="number" min="1" max="31" value="${sal.day || 1}"></div><div style="flex:2"><label>${esc(t('source'))}</label><input id="sal-src" maxlength="60" value="${esc(sal.source)}"></div></div>
    <div class="btns"><button class="btn" data-act="saveSalary">${esc(t('save'))}</button><button class="btn sec" data-act="addIncome">+ ${esc(t('extraIncome'))}</button></div></section>
  <section class="card"><h2>${esc(t('recurring'))}</h2><div class="mut small">${esc(t('recHint'))}</div>${recs || `<div class="empty">${esc(t('noRec'))}</div>`}<div class="btns"><button class="btn sec" data-act="addRec">+ ${esc(t('addRec'))}</button></div></section>
  <section class="card span2"><h2>${esc(t('budgetTitle'))}</h2><div class="mut small">${esc(t('budgetHint'))}</div>${catRows}<div class="row between" style="margin-top:10px"><b>${esc(t('totalBudget'))}</b><b>${esc(fmt(s.totalBudget))}</b></div></section></div>`;
}

function viewSavings() {
  const sm = L.savingsSummary(S, ui.ym);
  const cur = ui.ym === L.ymOf(L.today());
  const hist = [...S.savings].sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 30);
  const gname = (id) => S.goals.find((g) => g.id === id)?.name || '';
  const max = Math.max(1, ...sm.months.map((m) => Math.abs(m.saved)));
  const bars = sm.months.map((m) => `<div style="flex:1 1 0;min-width:0;text-align:center"><div style="height:70px;display:flex;align-items:flex-end;justify-content:center"><div style="width:70%;height:${Math.max(3, Math.round(Math.abs(m.saved) / max * 70))}px;background:${m.saved < 0 ? 'var(--bad)' : 'var(--ok)'};border-radius:6px 6px 0 0"></div></div><div class="small mut">${esc(MONTHS_SHORT[lang()][Number(m.ym.slice(5)) - 1])}</div><div class="small" style="overflow:hidden;text-overflow:ellipsis"><b>${esc(Math.round(m.saved).toLocaleString(lang() === 'fr' ? 'fr-FR' : 'en-US'))}</b></div></div>`).join('');
  const goals = S.goals.map((g) => { const p = L.goalProgress(g); return `<div style="margin:12px 0"><div class="row between"><b>🎯 ${esc(g.name)}</b><span class="small ${p.done ? 'ok' : 'mut'}">${p.done ? esc(t('goalDone')) : `${esc(t('remaining'))} ${esc(fmt(p.remaining, { compact: true }))}`}</span></div>${bar(p.pct)}<div class="row between small mut" style="margin-top:4px"><span>${esc(fmt(g.saved))} / ${esc(fmt(g.target))}</span><span><a href="#" data-act="saveAside" data-id="${esc(g.id)}" style="color:var(--pri)">+ ${esc(t('contribute'))}</a> · <a href="#" data-act="delGoal" data-id="${esc(g.id)}" class="bad">${esc(t('delete'))}</a></span></div></div>`; }).join('');
  const rows = hist.map((e) => `<div class="item" data-act="delSaving" data-id="${esc(e.id)}"><div class="ico" style="background:${e.amount > 0 ? 'rgba(22,163,74,.15)' : 'rgba(239,68,68,.15)'}">${e.amount > 0 ? '💰' : '↩️'}</div><div class="mid"><b>${esc(e.note || (e.goal ? gname(e.goal) : t('noGoalOpt')))}</b><span class="mut small">${esc(dayLabel(e.date))}${e.goal && e.note ? ` · 🎯 ${esc(gname(e.goal))}` : ''}</span></div><div class="amt ${e.amount > 0 ? 'in' : ''}">${e.amount > 0 ? '+' : '-'}${esc(fmt(Math.abs(e.amount)))}</div></div>`).join('');
  return `${monthNav()}<div class="grid two">
  <section class="card hero span2"><div class="lbl">${esc(t('savedMonth'))}</div>
    <div class="big">${esc(fmt(sm.saved))}</div>
    <small>${sm.target > 0 ? `${esc(t('monthlyTarget'))}: ${esc(fmt(sm.target))}${cur && sm.toGo > 0 ? ` · ${esc(t('toGo'))} ${esc(fmt(sm.toGo))}` : ''}` : esc(t('targetHint'))}${sm.rate != null && sm.saved > 0 ? ` · ${pct(sm.rate)}% ${esc(t('savedRate'))}` : ''}</small>
    ${sm.pct != null ? bar(sm.pct, sm.pct >= 1 ? '' : '') : ''}
    ${sm.target > 0 && sm.saved >= sm.target ? `<div class="small" style="margin-top:8px">${esc(t('targetReached'))}</div>` : ''}
    <div class="stats"><div class="stat"><b>${esc(fmt(sm.overall, { compact: true }))}</b><span>${esc(t('totalSaved'))}</span></div><div class="stat"><b>${esc(fmt(L.monthStats(S, ui.ym).free, { compact: true }))}</b><span>${esc(t('freeLeft'))}</span></div></div>
    <div class="btns"><button class="btn" data-act="saveAside">+ ${esc(t('saveAside'))}</button><button class="btn sec" data-act="withdraw">− ${esc(t('withdraw'))}</button></div></section>
  <section class="card"><h2>${esc(t('monthlyTarget'))}</h2><div class="mut small">${esc(t('targetHint'))}</div>
    <label>${esc(t('amount'))}</label><input id="sav-target" inputmode="decimal" value="${S.settings.savingsTarget || ''}" placeholder="0">
    <div class="btns"><button class="btn" data-act="saveTarget">${esc(t('save'))}</button></div></section>
  <section class="card"><h2>${esc(t('last6'))}</h2><div class="row" style="align-items:flex-end;gap:4px">${bars}</div></section>
  <section class="card span2"><h2>${esc(t('goals'))}</h2>${goals || `<div class="mut">${esc(t('noGoals'))}</div>`}<div class="btns"><button class="btn sec" data-act="addGoal">+ ${esc(t('addGoal'))}</button></div></section>
  <section class="card span2"><h2>${esc(t('savingsHistory'))}</h2>${rows || `<div class="empty">${esc(t('noSavings'))}</div>`}</section></div>`;
}

function viewInsights() {
  const ym = ui.ym, ins = L.insights(S, ym), c = L.compareMonths(S, ym), tr = L.trend(S, ym, 6), subs = L.detectSubscriptions(S);
  const dtxt = (r) => (r.pct == null ? '' : `${r.pct > 0 ? '+' : ''}${pct(r.pct)}%`);
  return `${monthNav()}<div class="grid two">
  <section class="card span2"><h2>${esc(t('insights'))}</h2>${ins.length ? ins.map((i) => `<div class="insight"><span class="ic">${INSIGHT_ICON[i.k] || '💡'}</span><span>${esc(insightText(i))}</span></div>`).join('') : `<div class="mut">${esc(t('noData'))}</div>`}<div class="btns noprint"><button class="btn sec" data-act="report">📄 ${esc(t('report'))}</button></div></section>
  <section class="card"><h2>${esc(t('compare'))}</h2><div class="row between"><span>${esc(monthName(L.shiftMonth(ym, -1)))}</span><b>${esc(fmt(c.b.spent))}</b></div><div class="row between"><span>${esc(monthName(ym))}</span><b>${esc(fmt(c.a.spent))}</b></div><div class="${c.diff > 0 ? 'bad' : 'ok'}" style="margin:6px 0 10px;font-weight:700">${c.diff === 0 ? esc(t('same')) : `${c.diff > 0 ? '+' : ''}${esc(fmt(c.diff))} ${esc(dtxt(c))}`}</div>
    ${c.rows.slice(0, 8).map((r) => `<div class="row between small" style="padding:4px 0"><span>${catTag(r.id)}</span><span class="${r.diff > 0 ? 'bad' : r.diff < 0 ? 'ok' : 'mut'}">${r.diff > 0 ? '+' : ''}${esc(fmt(r.diff, { compact: true }))} ${esc(dtxt(r))}</span></div>`).join('')}</section>
  <section class="card"><h2>${esc(t('trend6'))}</h2>${trendBars(tr)}<div class="small mut"><span style="color:var(--ok)">■</span> ${esc(t('income'))} &nbsp; <span style="color:var(--pri2)">■</span> ${esc(t('spent'))}</div></section>
  <section class="card span2"><h2>${esc(t('subsFound'))}</h2><div class="mut small">${esc(t('subsHint'))}</div>${subs.length ? subs.map((x, i) => `<div class="item" style="cursor:default"><div class="ico" style="background:${cat(x.cat).color}26">${cat(x.cat).icon}</div><div class="mid"><b>${esc(x.note)}</b><span class="mut small">${esc(t('monthsCount', x.months))} · ${esc(fmt(x.amount))}</span></div><button class="btn sm sec" data-act="subToRec" data-i="${i}">${esc(t('makeRec'))}</button></div>`).join('') : `<div class="mut" style="margin-top:8px">${esc(t('noSubs'))}</div>`}</section></div>`;
}

function viewReceipts() {
  let list = R.map((r) => ({ ...r }));
  const q = ui.rq.trim().toLowerCase();
  if (ui.rmonth) list = list.filter((r) => L.ymOf(r.date) === ui.rmonth);
  if (ui.rcat) list = list.filter((r) => r.cat === ui.rcat);
  if (q) list = list.filter((r) => `${r.merchant} ${cname(cat(r.cat))} ${r.amount} ${r.date}`.toLowerCase().includes(q));
  const cmp = { dateDesc: (a, b) => b.date.localeCompare(a.date), dateAsc: (a, b) => a.date.localeCompare(b.date), valDesc: (a, b) => b.amount - a.amount, valAsc: (a, b) => a.amount - b.amount, merchant: (a, b) => (a.merchant || '').localeCompare(b.merchant || '') }[ui.rsort];
  list.sort(cmp);
  const months = [...new Set(R.map((r) => L.ymOf(r.date)))].sort().reverse();
  const bytes = R.reduce((a, r) => a + (r.size || 0), 0);
  const img = (r) => { const u = URL.createObjectURL(r.blob); urls.push(u); return u; };
  const body = !list.length ? `<div class="empty">${esc(R.length ? t('noResults') : t('noReceipts'))}</div>`
    : ui.rview === 'gallery' ? `<div class="gallery">${list.map((r) => `<div class="rcard" data-act="openReceipt" data-id="${esc(r.id)}"><img alt="" loading="lazy" src="${img(r)}"><div><b>${esc(r.merchant || cname(cat(r.cat)))}</b><span class="mut">${esc(dayLabel(r.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</span><br><b>${esc(fmt(r.amount))}</b></div></div>`).join('')}</div>`
    : list.map((r) => `<div class="item" data-act="openReceipt" data-id="${esc(r.id)}"><img class="thumb" style="width:52px;height:52px" alt="" src="${img(r)}"><div class="mid"><b>${esc(r.merchant || cname(cat(r.cat)))}</b><span class="mut small">${esc(dayLabel(r.date))} · ${catTag(r.cat)}</span></div><div class="amt">${esc(fmt(r.amount))}</div></div>`).join('');
  return `<div class="grid"><section class="card"><h2>🧾 ${esc(t('receipts'))}</h2><div class="mut small">${esc(t('receiptsHint'))}</div>
    <div class="filters" style="margin-top:10px"><input class="full" id="rq" type="search" placeholder="${esc(t('searchReceiptsPh'))}" value="${esc(ui.rq)}" autocomplete="off">
    <select id="rmonth"><option value="">${esc(t('allMonths'))}</option>${months.map((m) => `<option value="${m}" ${ui.rmonth === m ? 'selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select>
    <select id="rcat"><option value="">${esc(t('allCats'))}</option>${S.categories.map((c) => `<option value="${esc(c.id)}" ${ui.rcat === c.id ? 'selected' : ''}>${c.icon} ${esc(cname(c))}</option>`).join('')}</select>
    <select id="rsort" aria-label="${esc(t('sortBy'))}">${[['dateDesc', 'sDateDesc'], ['dateAsc', 'sDateAsc'], ['valDesc', 'sValDesc'], ['valAsc', 'sValAsc'], ['merchant', 'sMerchant']].map(([v, k]) => `<option value="${v}" ${ui.rsort === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select>
    <div class="seg"><button class="${ui.rview === 'gallery' ? 'on' : ''}" data-act="rview" data-v="gallery">▦ ${esc(t('gallery'))}</button><button class="${ui.rview === 'list' ? 'on' : ''}" data-act="rview" data-v="list">☰ ${esc(t('list'))}</button></div></div>
    <div class="row between small mut" style="margin-top:10px"><span>${list.length} / ${R.length} ${esc(t('receiptCount', R.length))} · ${esc(fmt(L.sum(list.map((r) => ({ amount: r.amount })))))}</span><span>${esc(t('storageUsed'))}: ${bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`}</span></div></section>
    <section class="card">${body}</section>
    ${R.length ? `<section class="card"><h3>${esc(t('compressAll'))}</h3><div class="mut small">${esc(t('quality'))}</div><div class="btns"><button class="btn sec sm" data-act="compress" data-q="low">${esc(t('qLow'))}</button><button class="btn sec sm" data-act="compress" data-q="medium">${esc(t('qMed'))}</button></div></section>` : ''}</div>`;
}

function viewSettings() {
  const s = S.settings;
  return `<div class="grid two">
  <section class="card"><h2>${esc(t('settings'))}</h2>
    <label>${esc(t('language'))}</label><div class="seg">${[['fr', 'Français'], ['en', 'English']].map(([v, l]) => `<button class="${lang() === v ? 'on' : ''}" data-act="setLang" data-v="${v}">${esc(l)}</button>`).join('')}</div><div class="small mut">${esc(t('langHint'))}</div>
    <label>${esc(t('currency'))}</label><select id="cur">${L.CURRENCIES.map((c) => `<option ${c === s.currency ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <label>${esc(t('theme'))}</label><div class="seg">${['auto', 'light', 'dark'].map((x) => `<button class="${s.theme === x ? 'on' : ''}" data-act="setTheme" data-v="${x}">${esc(t(x))}</button>`).join('')}</div>
    <label>${esc(t('quality'))}</label><select id="rq-level">${[['low', 'qLow'], ['medium', 'qMed'], ['high', 'qHigh']].map(([v, k]) => `<option value="${v}" ${(localStorage.getItem('sous.q') || 'medium') === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select></section>
  <section class="card"><h2>${esc(t('data'))}</h2><div class="small mut">🔒 ${esc(t('privacy'))}</div><div class="small mut" style="margin-top:8px">⚠️ ${esc(t('privacyOrigin'))}</div>
    <div class="small mut" style="margin-top:8px">${esc(t('backup'))}: ${esc(s.lastBackup || t('never'))}</div>
    <div class="btns"><button class="btn" data-act="exportJson">${esc(t('exportJson'))}</button><button class="btn sec" data-act="exportFull">${esc(t('backupFull'))}</button><button class="btn sec" data-act="exportCsv">${esc(t('exportCsv'))}</button><button class="btn sec" data-act="importPick">${esc(t('importFile'))}</button><button class="btn sec" data-act="prefetch" id="prefetch">${esc(t('prefetch'))}</button><button class="btn sec" data-act="demo">${esc(t('loadDemo'))}</button><button class="btn bad" data-act="wipe">${esc(t('wipe'))}</button></div>
    <div class="small mut" style="margin-top:10px" id="storage"></div><div class="small mut" style="margin-top:6px">📲 ${esc(t('installHint'))}</div></section>
  <section class="card span2"><h2>${esc(t('manageCats'))}</h2><div class="chips">${S.categories.map((c) => `<button class="chip" data-act="editCat" data-id="${esc(c.id)}">${c.icon} ${esc(cname(c))}</button>`).join('')}<button class="chip" data-act="addCat">+ ${esc(t('newCat'))}</button></div></section></div>`;
}

// ---------- icons (inline SVG: same shape on every phone, no emoji font needed) ----------
const svg = (body) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const ICONS = {
  overview: svg('<path d="M3 10.6 12 3.5l9 7.1"/><path d="M5.5 9.2V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.2"/><path d="M10 21v-6h4v6"/>'),
  day: svg('<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10.5h17"/><path d="M8 14.5h3M8 17.5h6"/>'),
  spending: svg('<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>'),
  receipts: svg('<path d="M3.5 8.5h3l1.8-2.2h7.4L17.5 8.5h3V20a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1z"/><circle cx="12" cy="14" r="3.4"/>'),
  budget: svg('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>'),
  savings: svg('<ellipse cx="12" cy="6.5" rx="6.8" ry="2.8"/><path d="M5.2 6.5v11c0 1.6 3 2.9 6.8 2.9s6.8-1.3 6.8-2.9v-11"/><path d="M5.2 12c0 1.6 3 2.9 6.8 2.9s6.8-1.3 6.8-2.9"/>'),
  insights: svg('<path d="M3.5 20.5h17"/><path d="M7 20.5v-6M12 20.5v-10M17 20.5v-14"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
};

const TABS = [['overview', 'overview'], ['day', 'day'], ['spending', 'transactions'], ['receipts', 'receipts'], ['budget', 'budget'], ['savings', 'savings'], ['insights', 'insights']];
const VIEWS = { overview: viewOverview, day: viewDay, spending: viewSpending, receipts: viewReceipts, budget: viewBudget, savings: viewSavings, insights: viewInsights, settings: viewSettings };

function applyTheme() {
  const th = S.settings.theme;
  const dark = th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.lang = lang();
  document.title = t('title');
  const m = $('meta[name=theme-color]'); if (m) m.content = dark ? '#0b1220' : '#0f766e';
  const man = $('link[rel=manifest]'); if (man) man.href = MANIFESTS[lang()] || MANIFESTS.fr;
}
function render() {
  applyTheme();
  urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
  $('#top').innerHTML = `<div class="brand">Sous<small>${esc(t('tagline'))}</small></div><button class="iconbtn" data-act="tab" data-v="settings" aria-label="${esc(t('settings'))}">${ICONS.settings}</button>`;
  $('#nav').innerHTML = `<div class="in">${TABS.map(([id, k]) => `<button class="${ui.tab === id ? 'on' : ''}" data-act="tab" data-v="${id}"><span>${ICONS[id]}</span>${esc(t(k))}</button>`).join('')}</div>`;
  $('#nav').setAttribute('aria-label', t('navMain'));
  $('#fab').setAttribute('aria-label', t('add'));
  $('#view').innerHTML = VIEWS[ui.tab]();
  if (ui.tab === 'settings') updateStorage();
}
async function updateStorage() {
  const i = await V.storageInfo(); const el = $('#storage'); if (!el || !i) return;
  el.textContent = `${t('storageUsed')}: ${(i.usage / 1048576).toFixed(1)} MB / ${(i.quota / 1048576).toFixed(0)} MB`;
}
async function refreshReceipts() { try { R = await V.allReceipts(); } catch { R = []; } }

// ---------- sheet ----------
const sheetEl = () => $('#sheet');
function openSheet(html) { const el = sheetEl(); el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; el.hidden = false; return el; }
function closeSheet() { sheetEl().hidden = true; sheetEl().innerHTML = ''; draft = null; }

function genericForm({ title, fields, submit, onSubmit, danger }) {
  const html = `<h2>${esc(title)}</h2>${fields.map((f) => `<label>${esc(f.label)}</label>${f.type === 'select' ? `<select id="g-${f.id}">${f.options.map((o) => `<option value="${esc(o.v)}" ${String(o.v) === String(f.value) ? 'selected' : ''}>${esc(o.t)}</option>`).join('')}</select>` : `<input id="g-${f.id}" ${f.type === 'number' ? 'type="number" min="1" max="31"' : `inputmode="${f.dec ? 'decimal' : 'text'}"`} value="${esc(f.value ?? '')}" maxlength="60">`}`).join('')}<div class="btns"><button class="btn sec" data-act="closeSheet">${esc(t('cancel'))}</button>${danger ? `<button class="btn bad" data-act="gDanger">${esc(t('delete'))}</button>` : ''}<button class="btn" data-act="gSubmit">${esc(submit || t('save'))}</button></div>`;
  openSheet(html);
  genericForm.onSubmit = onSubmit; genericForm.onDanger = danger;
  const first = $('#sheet input'); if (first) first.focus();
}
const gval = (id) => $(`#g-${id}`)?.value ?? '';
const catOptions = () => S.categories.map((c) => ({ v: c.id, t: `${c.icon} ${cname(c)}` }));

// ----- add / edit sheet -----
function openAdd(o = {}) {
  const editing = o.exp || o.inc;
  const e = o.exp || o.inc || {};
  draft = { mode: o.inc || o.mode === 'income' ? 'income' : 'expense', id: e.id, cat: e.cat || null, catAuto: !e.cat, blob: null, meta: null, date: o.date || e.date || L.today() };
  const linked = o.exp ? R.find((r) => r.expenseId === o.exp.id) : null;
  draft.linked = linked || null;
  const recent = [...new Set([...S.expenses].reverse().map((x) => x.cat))].slice(0, 5);
  const ordered = [...recent.map((id) => S.categories.find((c) => c.id === id)).filter(Boolean), ...S.categories.filter((c) => !recent.includes(c.id))];
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  openSheet(`<div class="row between"><h2 id="sh-title">${esc(editing ? t('edit') : t('add'))}</h2><button class="iconbtn" style="background:var(--chip);color:var(--fg)" data-act="closeSheet" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="seg" id="seg"><button data-act="mode" data-v="expense" class="${draft.mode === 'expense' ? 'on' : ''}">${esc(t('expense'))}</button><button data-act="mode" data-v="income" class="${draft.mode === 'income' ? 'on' : ''}">${esc(t('incomeOne'))}</button></div>
  <input id="f-amount" class="amount" inputmode="decimal" autocomplete="off" placeholder="0" value="${e.amount ?? ''}" aria-label="${esc(t('amount'))}">
  <div id="catbox" ${draft.mode === 'income' ? 'hidden' : ''}><label>${esc(t('category'))}</label><div class="chips" id="chips">${ordered.map((c) => `<button type="button" class="chip ${draft.cat === c.id ? 'on' : ''}" data-act="pickCat" data-id="${esc(c.id)}">${c.icon} ${esc(cname(c))}</button>`).join('')}</div></div>
  <label id="note-l">${esc(draft.mode === 'income' ? t('source') : t('note'))}</label>
  <div class="note-in"><input id="f-note" maxlength="120" autocomplete="off" value="${esc(e.note ?? e.source ?? '')}" placeholder="${esc(t('quickHint'))}">${SR ? `<button class="btn sec" type="button" data-act="voice" id="mic" aria-label="${esc(t('voice'))}">🎤</button>` : ''}</div>
  ${SR ? `<div class="small mut" style="margin-top:4px">${esc(t('voiceNote'))}</div>` : ''}
  <label>${esc(t('date'))}</label><input id="f-date" type="date" value="${draft.date}" max="${L.today()}">
  <div id="scanbox" ${draft.mode === 'income' ? 'hidden' : ''}>
    <div class="tools"><button class="btn sec" type="button" data-act="scanCam">📷 ${esc(t('scan'))}</button><button class="btn sec" type="button" data-act="scanPick" aria-label="${esc(t('gallery'))}">🖼️</button></div>
    <input id="f-cam" type="file" accept="image/*" capture="environment" hidden><input id="f-img" type="file" accept="image/*" hidden>
    <div id="scanres"></div>
    ${linked ? `<div class="row" style="margin-top:8px"><span class="badge">🧾 ${esc(t('linked'))}</span><button class="btn sm sec" data-act="openReceipt" data-id="${esc(linked.id)}">${esc(t('viewReceipt'))}</button></div>` : ''}
  </div>
  <div class="btns sticky"><button class="btn" data-act="saveEntry" data-more="0">${esc(t('save'))}</button>${editing ? `<button class="btn bad" data-act="delEntry">${esc(t('delete'))}</button>` : `<button class="btn sec" data-act="saveEntry" data-more="1">${esc(t('saveAnother'))}</button>`}</div>`);
  setTimeout(() => $('#f-amount')?.focus(), 60);
  if (o.scan) setTimeout(() => $('#f-cam')?.click(), 120);
}

async function handleImage(file) {
  if (!file || !draft) return;
  const box = $('#scanres');
  box.innerHTML = `<div class="small mut" style="margin-top:8px" id="scanmsg">${esc(t('scanning'))}</div><div class="progress"><i id="scanbar"></i></div>`;
  try {
    const level = localStorage.getItem('sous.q') || 'medium';
    const { blob, width, height } = await V.compressImage(file, level);
    draft.blob = blob; draft.meta = { width, height };
    let text = '';
    try { text = await V.ocr(blob, 'fra+eng', (p) => { const b = $('#scanbar'); if (b) b.style.width = `${Math.round(p * 100)}%`; const m = $('#scanmsg'); if (m) m.textContent = `${t('scanning')} ${Math.round(p * 100)}%`; }); } catch (err) { console.warn('ocr failed', err); }
    if (!draft) return;
    const r = L.parseReceipt(text);
    draft.ocr = r;
    const u = URL.createObjectURL(blob); urls.push(u);
    const got = Number.isFinite(r.amount) || r.date || r.merchant;
    box.innerHTML = `<div class="row" style="margin-top:8px"><img class="thumb" alt="" src="${u}"><div class="small"><b>${esc(got ? t('scanOk') : t('scanFail'))}</b><br><label class="row small" style="margin:6px 0 0;color:var(--fg)"><input type="checkbox" id="f-keep" style="width:auto" checked> ${esc(t('keepReceipt'))}</label><span class="mut">${(blob.size / 1024).toFixed(0)} KB</span></div></div>`;
    if (Number.isFinite(r.amount)) $('#f-amount').value = String(r.amount);
    if (r.date) $('#f-date').value = r.date;
    if (r.merchant && !$('#f-note').value) $('#f-note').value = r.merchant;
    if (draft.catAuto) { const g = L.guessCategory(r.merchant, S) || L.guessCategory(text, S); if (g) setCat(g, true); }
  } catch (err) {
    console.warn(err);
    box.innerHTML = `<div class="small bad" style="margin-top:8px">${esc(t('scanFail'))}</div>`;
  }
}
function setCat(id, auto = false) {
  if (!draft) return;
  draft.cat = id; draft.catAuto = auto;
  document.querySelectorAll('#chips .chip').forEach((c) => c.classList.toggle('on', c.dataset.id === id));
}
function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  const rec = new SR(); rec.lang = lang() === 'fr' ? 'fr-FR' : 'en-US'; rec.interimResults = false; rec.maxAlternatives = 1;
  const mic = $('#mic'); mic.textContent = '⏺️';
  rec.onresult = (ev) => {
    const text = ev.results[0][0].transcript; const q = L.parseQuick(text, S);
    if (Number.isFinite(q.amount)) $('#f-amount').value = String(q.amount);
    $('#f-note').value = q.note; if (q.date) $('#f-date').value = q.date;
    if (q.cat && draft.mode === 'expense') setCat(q.cat, true);
  };
  rec.onend = () => { mic.textContent = '🎤'; }; rec.onerror = () => { mic.textContent = '🎤'; };
  try { rec.start(); } catch { mic.textContent = '🎤'; }
}

async function saveEntry(more) {
  const amount = L.round2(L.parseAmount($('#f-amount').value));
  if (!(amount > 0)) { toast(t('invalidAmount')); $('#f-amount').focus(); return; }
  const date = L.isDate($('#f-date').value) ? $('#f-date').value : L.today();
  const note = $('#f-note').value.trim().slice(0, 120);
  let alertMsg = null;
  if (draft.mode === 'income') {
    const row = { id: draft.id || L.uid(), date, amount, source: note, note: '' };
    const i = S.incomes.findIndex((x) => x.id === draft.id);
    if (i >= 0) S.incomes[i] = { ...S.incomes[i], ...row }; else S.incomes.push(row);
  } else {
    const c = draft.cat || L.guessCategory(note, S) || 'other';
    const before = L.budgetLevel(S, c, L.ymOf(date));
    const row = { id: draft.id || L.uid(), date, amount, cat: c, note };
    const i = S.expenses.findIndex((x) => x.id === draft.id);
    if (i >= 0) S.expenses[i] = { ...S.expenses[i], ...row }; else S.expenses.push(row);
    const after = L.budgetLevel(S, c, L.ymOf(date));
    if (draft.blob && $('#f-keep')?.checked !== false && V.vaultAvailable()) {
      try {
        const rid = draft.linked?.id || L.uid();
        await V.putReceipt({ id: rid, expenseId: row.id, blob: draft.blob, merchant: draft.ocr?.merchant || note, amount, date, cat: c, size: draft.blob.size, created: Date.now(), ...draft.meta });
        await refreshReceipts();
      } catch { toast(t('receiptNotSaved')); }
    } else if (draft.linked) {
      try { await V.putReceipt({ ...draft.linked, amount, date, cat: c, merchant: draft.linked.merchant || note }); await refreshReceipts(); } catch { /* ignore */ }
    }
    if (after && after !== before) alertMsg = `${after === 'over' ? '🚨' : '🟡'} ${after === 'over' ? t('alertOver', cname(cat(c))) : t('alertWarn', cname(cat(c)))}`;
  }
  save();
  if (L.ymOf(date) !== ui.ym && ui.tab !== 'day') ui.ym = L.ymOf(date);
  const wasEdit = !!draft.id; const mode = draft.mode;
  closeSheet(); render();
  toast(alertMsg || t('saved'));
  if (more && !wasEdit) openAdd({ mode });
}

function deleteEntry() {
  const id = draft.id, mode = draft.mode;
  const list = mode === 'income' ? S.incomes : S.expenses;
  const idx = list.findIndex((x) => x.id === id); if (idx < 0) return;
  const [removed] = list.splice(idx, 1);
  if (id.startsWith('rec:') || id.startsWith('sal:')) S.skipped.push(id);
  save(); closeSheet(); render();
  toast(t('deleted'), { label: t('undo'), fn: () => { list.push(removed); S.skipped = S.skipped.filter((x) => x !== id); save(); render(); } });
}

// ----- receipt detail -----
function openReceipt(id) {
  const r = R.find((x) => x.id === id); if (!r) return;
  const u = URL.createObjectURL(r.blob); urls.push(u);
  const exp = S.expenses.find((e) => e.id === r.expenseId);
  openSheet(`<div class="row between"><h2>🧾 ${esc(r.merchant || cname(cat(r.cat)))}</h2><button class="iconbtn" style="background:var(--chip);color:var(--fg)" data-act="closeSheet" aria-label="${esc(t('close'))}">✕</button></div>
  <div class="row between"><b style="font-size:22px">${esc(fmt(r.amount))}</b><span class="mut">${esc(dayLabel(r.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span></div>
  <div class="small mut">${catTag(r.cat)} · ${((r.size || 0) / 1024).toFixed(0)} KB</div>
  <div class="row" style="margin-top:8px"><span class="badge">${exp ? `🔗 ${esc(t('linked'))}` : esc(t('unlinked'))}</span></div>
  <img class="fullimg" alt="" src="${u}">
  <div class="btns">${exp ? `<button class="btn sec" data-act="editExpense" data-id="${esc(exp.id)}">${esc(t('edit'))}</button>` : `<button class="btn" data-act="receiptToExpense" data-id="${esc(r.id)}">${esc(t('makeExpense'))}</button>`}<button class="btn bad" data-act="delReceipt" data-id="${esc(r.id)}">${esc(t('removeReceipt'))}</button></div>`);
}

// ----- report -----
function reportText() {
  const { s, cmp, cats, top } = L.reportData(S, ui.ym);
  const lines = [`Sous - ${monthName(ui.ym)}`, '', `${t('income')}: ${fmt(s.income)}`, `${t('spent')}: ${fmt(s.spent)}`, `${t('left')}: ${fmt(s.left)}${s.savingsRate != null ? ` (${pct(s.savingsRate)}%)` : ''}`, `${t('avgDay')}: ${fmt(s.avgPerDay)}`, ...(s.saved || s.savingsTarget ? [`${t('savings')}: ${fmt(s.saved)}${s.savingsTarget ? ` / ${fmt(s.savingsTarget)}` : ''}`] : []), ''];
  lines.push(`${t('byCategory')}:`); for (const c of cats) lines.push(`  ${cat(c.id).icon} ${cname(cat(c.id))}: ${fmt(c.spent)} (${pct(c.pct)}%)${c.budget ? ` / ${t('budget')} ${fmt(c.budget)}` : ''}`);
  if (top.length) { lines.push('', `${t('topExp')}:`); for (const e of top) lines.push(`  ${e.date} ${fmt(e.amount)} ${e.note || cname(cat(e.cat))}`); }
  if (cmp.b.spent > 0) lines.push('', `${t('vsPrev')}: ${cmp.diff > 0 ? '+' : ''}${fmt(cmp.diff)}${cmp.pct != null ? ` (${cmp.pct > 0 ? '+' : ''}${pct(cmp.pct)}%)` : ''}`);
  const ins = L.insights(S, ui.ym); if (ins.length) { lines.push('', `${t('insights')}:`); for (const i of ins) lines.push(`  - ${insightText(i)}`); }
  return lines.join('\n');
}

// ---------- files ----------
function download(name, text, type = 'application/json') {
  const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
async function exportFull() {
  const data = JSON.parse(L.exportJSON(S));
  data.receipts = [];
  for (const r of R) { const { blob, ...meta } = r; data.receipts.push({ ...meta, dataUrl: await V.blobToDataURL(blob) }); }
  download(`sous-backup-full-${L.today()}.json`, JSON.stringify(data));
  S.settings.lastBackup = L.today(); save();
}
async function importFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    if (/\.csv$/i.test(file.name) || /^type,|^date,/i.test(text.trimStart())) {
      const r = L.importCSV(S, text); save(); render(); toast(`${t('imported')}: ${r.added} (${r.skipped} ${t('skippedRows', r.skipped)})`); return;
    }
    const raw = JSON.parse(text);
    const next = L.sanitizeState(raw);
    if (!confirm(t('importReplace'))) return;
    S = next;
    if (Array.isArray(raw.receipts) && V.vaultAvailable()) {
      await V.clearReceipts();
      for (const r of raw.receipts.slice(0, 5000)) {
        if (!r || typeof r.dataUrl !== 'string' || !r.dataUrl.startsWith('data:image/')) continue;
        const blob = V.dataURLToBlob(r.dataUrl);
        await V.putReceipt({ id: String(r.id || L.uid()).slice(0, 80), expenseId: r.expenseId ? String(r.expenseId).slice(0, 80) : null, blob, merchant: String(r.merchant || '').slice(0, 60), amount: L.round2(Number(r.amount) || 0), date: L.isDate(r.date) ? r.date : L.today(), cat: String(r.cat || 'other').slice(0, 40), size: blob.size, created: Number(r.created) || Date.now() });
      }
    }
    L.applyAllRecurring(S); save(); await refreshReceipts(); render(); toast(t('imported'));
  } catch (err) { console.warn(err); toast(t('importErr')); }
}
async function prefetchScanner() {
  const btn = $('#prefetch'); if (btn) { btn.disabled = true; btn.textContent = t('prefetching'); }
  try {
    const simd = await V.hasSimd();
    const b = new URL('../vendor/tesseract/', import.meta.url).href;
    for (const f of ['tesseract.min.js', 'worker.min.js', simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js', 'lang/eng.traineddata.gz', 'lang/fra.traineddata.gz']) { const r = await fetch(b + f); if (!r.ok) throw new Error(f); await r.arrayBuffer(); }
    toast(`✅ ${t('prefetchDone')}`);
  } catch { toast(t('downloadFailed')); }
  if (btn) { btn.disabled = false; btn.textContent = t('prefetch'); }
}

// ---------- actions ----------
const A = {
  tab: (el) => { ui.tab = el.dataset.v; render(); scrollTo(0, 0); if (ui.tab === 'receipts') refreshReceipts().then(render); },
  prevMonth: () => { ui.ym = L.shiftMonth(ui.ym, -1); render(); },
  nextMonth: () => { if (ui.ym < L.ymOf(L.today())) { ui.ym = L.shiftMonth(ui.ym, 1); render(); } },
  prevDay: () => { const d = new Date(`${ui.day}T12:00:00`); d.setDate(d.getDate() - 1); ui.day = L.today(d); render(); },
  nextDay: () => { const d = new Date(`${ui.day}T12:00:00`); d.setDate(d.getDate() + 1); if (L.today(d) <= L.today()) { ui.day = L.today(d); render(); } },
  pickDay: (el) => { ui.day = el.dataset.d; render(); },
  add: () => openAdd({ date: ui.tab === 'day' ? ui.day : undefined }),
  addOn: (el) => openAdd({ date: el.dataset.d }),
  addIncome: () => openAdd({ mode: 'income' }),
  closeSheet,
  mode: (el) => { draft.mode = el.dataset.v; document.querySelectorAll('#seg button').forEach((b) => b.classList.toggle('on', b === el)); $('#catbox').hidden = $('#scanbox').hidden = draft.mode === 'income'; $('#note-l').textContent = draft.mode === 'income' ? t('source') : t('note'); },
  pickCat: (el) => setCat(el.dataset.id, false),
  voice: startVoice,
  scanCam: () => $('#f-cam').click(), scanPick: () => $('#f-img').click(),
  saveEntry: (el) => saveEntry(el.dataset.more === '1'),
  delEntry: deleteEntry,
  editExpense: (el) => { const e = S.expenses.find((x) => x.id === el.dataset.id); if (e) openAdd({ exp: e }); },
  editIncome: (el) => { const e = S.incomes.find((x) => x.id === el.dataset.id); if (e) openAdd({ inc: e }); },
  openReceipt: (el) => openReceipt(el.dataset.id),
  delReceipt: async (el) => { if (!confirm(`${t('removeReceipt')}?`)) return; await V.deleteReceipt(el.dataset.id); await refreshReceipts(); closeSheet(); render(); toast(t('deleted')); },
  receiptToExpense: (el) => { const r = R.find((x) => x.id === el.dataset.id); if (!r) return; closeSheet(); openAdd({ date: r.date }); $('#f-amount').value = r.amount || ''; $('#f-note').value = r.merchant || ''; setCat(r.cat, false); draft.linked = r; },
  rview: (el) => { ui.rview = el.dataset.v; render(); },
  compress: async (el) => {
    const q = el.dataset.q; let before = 0, after = 0; toast(t('scanning'));
    for (const r of R) { before += r.size || 0; try { const { blob, width, height } = await V.compressImage(r.blob, q); if (blob.size < (r.size || Infinity)) { await V.putReceipt({ ...r, blob, size: blob.size, width, height }); after += blob.size; } else after += r.size || 0; } catch { after += r.size || 0; } }
    await refreshReceipts(); render(); toast(`${t('compressed')}: ${((before - after) / 1048576).toFixed(1)} MB ${t('saved2')}`);
  },
  saveSalary: () => {
    const amount = L.parseAmount($('#sal-amt').value);
    S.settings.salary = { amount: Number.isFinite(amount) && amount > 0 ? L.round2(amount) : 0, day: Math.min(31, Math.max(1, parseInt($('#sal-day').value, 10) || 1)), source: $('#sal-src').value.trim().slice(0, 60) };
    L.applyAllRecurring(S); save(); render(); toast(t('saved'));
  },
  addRec: () => recForm(null),
  editRec: (el) => recForm(S.recurring.find((r) => r.id === el.dataset.id)),
  addGoal: () => genericForm({ title: t('addGoal'), fields: [{ id: 'n', label: t('goalName') }, { id: 'a', label: t('goalTarget'), dec: true }], onSubmit: () => { const a = L.parseAmount(gval('a')); if (!(a > 0)) return toast(t('invalidAmount')); S.goals.push({ id: L.uid(), name: gval('n').trim().slice(0, 60) || t('goalDefault'), target: L.round2(a), saved: 0 }); save(); closeSheet(); render(); } }),
  contribute: (el) => A.saveAside(el),
  saveAside: (el) => savingForm(1, el?.dataset?.id || ''),
  withdraw: () => savingForm(-1, ''),
  delSaving: (el) => { const e = S.savings.find((x) => x.id === el.dataset.id); if (!e) return; if (!confirm(`${t('delete')}?`)) return; L.removeSaving(S, e.id); save(); render(); toast(t('deleted'), { label: t('undo'), fn: () => { S.savings.push(e); const g = S.goals.find((x) => x.id === e.goal); if (g) g.saved = Math.max(0, L.round2(g.saved + e.amount)); save(); render(); } }); },
  saveTarget: () => { const v = L.parseAmount($('#sav-target').value); S.settings.savingsTarget = Number.isFinite(v) && v > 0 ? L.round2(v) : 0; save(); render(); toast(t('saved')); },
  delGoal: (el) => { if (confirm(`${t('delete')}?`)) { S.goals = S.goals.filter((g) => g.id !== el.dataset.id); save(); render(); } },
  subToRec: (el) => { const x = L.detectSubscriptions(S)[Number(el.dataset.i)]; if (!x) return; S.recurring.push({ id: L.uid(), amount: x.amount, cat: x.cat, note: x.note, day: x.day, start: L.ymOf(L.today()), active: true }); L.applyAllRecurring(S); save(); render(); toast(t('recAdded')); },
  report: () => openSheet(`<h2>📄 ${esc(t('report'))}</h2><pre class="report" id="rep">${esc(reportText())}</pre><div class="btns noprint"><button class="btn sec" data-act="closeSheet">${esc(t('close'))}</button><button class="btn sec" data-act="copyRep">${esc(t('copy'))}</button><button class="btn" data-act="printRep">${esc(t('print'))}</button></div>`),
  copyRep: async () => { try { await navigator.clipboard.writeText($('#rep').textContent); toast(t('copied')); } catch { toast(t('copyFailed')); } },
  printRep: () => window.print(),
  setLang: (el) => { S.settings.lang = el.dataset.v || null; save(); render(); },
  setTheme: (el) => { S.settings.theme = el.dataset.v; save(); render(); },
  exportJson: () => { download(`sous-backup-${L.today()}.json`, L.exportJSON(S)); S.settings.lastBackup = L.today(); save(); render(); },
  exportFull, exportCsv: () => download(`sous-${L.today()}.csv`, L.exportCSV(S, lang()), 'text/csv'),
  importPick: () => $('#import').click(),
  prefetch: prefetchScanner,
  demo: () => { if (confirm(t('demoConfirm'))) { demoData(S, new Date(), lang()); save(); render(); toast(t('demoLoaded')); } },
  wipe: async () => { if (!confirm(t('wipeConfirm'))) return; S = L.defaultState(); save(); try { await V.clearReceipts(); } catch { /* none */ } R = []; render(); },
  editCat: (el) => catForm(S.categories.find((c) => c.id === el.dataset.id)),
  addCat: () => catForm(null),
  gSubmit: () => genericForm.onSubmit && genericForm.onSubmit(),
  gDanger: () => genericForm.onDanger && genericForm.onDanger(),
  toastAction: () => { toast.action?.fn(); $('#toast').classList.remove('on'); },
  setupSkip: () => { localStorage.setItem('sous.setup', '1'); closeSheet(); },
  setupGo: () => { const a = L.parseAmount($('#su-amt').value); localStorage.setItem('sous.setup', '1'); if (a > 0) { S.settings.salary = { amount: L.round2(a), day: 1, source: '' }; L.applyAllRecurring(S); save(); } closeSheet(); render(); },
};

function savingForm(sign, goalId) {
  const opts = [{ v: '', t: t('noGoalOpt') }, ...S.goals.map((g) => ({ v: g.id, t: `🎯 ${g.name}` }))];
  genericForm({
    title: sign > 0 ? t('saveAside') : t('withdraw'),
    fields: [{ id: 'a', label: t('amount'), dec: true }, { id: 'g', label: t('forGoal'), type: 'select', options: opts, value: goalId }, { id: 'n', label: t('note') }],
    submit: sign > 0 ? t('saveAside') : t('withdraw'),
    onSubmit: () => {
      const a = L.parseAmount(gval('a')); if (!(a > 0)) return toast(t('invalidAmount'));
      const goal = gval('g'); const g = S.goals.find((x) => x.id === goal);
      if (sign < 0 && g && a > g.saved) return toast(t('exceedsTotal'));
      L.addSaving(S, { date: L.today(), amount: sign * a, goal, note: gval('n').trim() });
      save(); closeSheet(); render(); toast(t('savedToast'));
    },
  });
}
function recForm(r) {
  genericForm({
    title: r ? t('edit') : t('addRec'),
    fields: [{ id: 'a', label: t('amount'), dec: true, value: r?.amount }, { id: 'c', label: t('category'), type: 'select', options: catOptions(), value: r?.cat || 'rent' }, { id: 'n', label: t('note'), value: r?.note }, { id: 'd', label: t('dayOfMonth'), type: 'number', value: r?.day || 1 }, { id: 'on', label: t('active'), type: 'select', options: [{ v: '1', t: '✔' }, { v: '0', t: '⏸' }], value: r?.active === false ? '0' : '1' }],
    danger: r ? () => { S.recurring = S.recurring.filter((x) => x.id !== r.id); save(); closeSheet(); render(); } : null,
    onSubmit: () => {
      const a = L.parseAmount(gval('a')); if (!(a > 0)) return toast(t('invalidAmount'));
      const row = { id: r?.id || L.uid(), amount: L.round2(a), cat: gval('c'), note: gval('n').trim().slice(0, 80), day: Math.min(31, Math.max(1, parseInt(gval('d'), 10) || 1)), start: r?.start || L.ymOf(L.today()), active: gval('on') === '1' };
      if (r) Object.assign(r, row); else S.recurring.push(row);
      L.applyAllRecurring(S); save(); closeSheet(); render();
    },
  });
}
function catForm(c) {
  genericForm({
    title: c ? t('edit') : t('newCat'),
    fields: [{ id: 'i', label: t('emoji'), value: c?.icon || '📦' }, { id: 'n', label: t('catName'), value: c ? cname(c) : '' }],
    danger: c && c.id !== 'other' ? () => { if (!confirm(t('catRemove'))) return; S.expenses.forEach((e) => { if (e.cat === c.id) e.cat = 'other'; }); S.recurring.forEach((e) => { if (e.cat === c.id) e.cat = 'other'; }); S.categories = S.categories.filter((x) => x.id !== c.id); save(); closeSheet(); render(); } : null,
    onSubmit: () => {
      const name = gval('n').trim().slice(0, 40); if (!name) return;
      const icon = gval('i').trim().slice(0, 8) || '📦';
      if (c) { c.icon = icon; c[lang()] = name; } else { const pal = ['#22c55e', '#f97316', '#3b82f6', '#8b5cf6', '#eab308', '#06b6d4', '#ec4899', '#ef4444']; S.categories.splice(S.categories.length - 1, 0, { id: `c${L.uid()}`, fr: name, en: name, icon, color: pal[S.categories.length % pal.length], budget: 0 }); }
      save(); closeSheet(); render();
    },
  });
}

// ---------- events ----------
document.addEventListener('click', (e) => {
  if (e.target === sheetEl()) { closeSheet(); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  if (el.tagName === 'A') e.preventDefault();
  const fn = A[el.dataset.act]; if (fn) fn(el);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheetEl().hidden) closeSheet();
  if (e.key === 'Enter' && !sheetEl().hidden && e.target.id === 'f-amount') { e.preventDefault(); A.saveEntry({ dataset: { more: '0' } }); }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'f-cam' || el.id === 'f-img') { handleImage(el.files[0]); el.value = ''; }
  else if (el.id === 'import') { importFile(el.files[0]); el.value = ''; }
  else if (el.id === 'cur') { S.settings.currency = el.value; save(); render(); }
  else if (el.id === 'rq-level') localStorage.setItem('sous.q', el.value);
  else if (el.id === 'fcat') { ui.fcat = el.value; render(); }
  else if (el.id === 'allm') { ui.all = el.checked; render(); }
  else if (el.id === 'rmonth') { ui.rmonth = el.value; render(); }
  else if (el.id === 'rcat') { ui.rcat = el.value; render(); }
  else if (el.id === 'rsort') { ui.rsort = el.value; render(); }
  else if (el.id === 'f-note' && draft) {
    const note = el.value;
    if (draft.mode === 'expense' && draft.catAuto) { const g = L.guessCategory(note, S); if (g) setCat(g, true); }
    const amt = $('#f-amount'); if (!amt.value) { const q = L.parseQuick(note, S); if (Number.isFinite(q.amount)) { amt.value = String(q.amount); el.value = q.note; if (q.date) $('#f-date').value = q.date; } }
  } else if (el.dataset.chg === 'budget') {
    const c = S.categories.find((x) => x.id === el.dataset.id); const v = L.parseAmount(el.value);
    if (c) { c.budget = Number.isFinite(v) && v > 0 ? L.round2(v) : 0; save(); render(); }
  }
});
let qt;
document.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'q' || id === 'rq') {
    clearTimeout(qt); const pos = e.target.selectionStart;
    qt = setTimeout(() => { if (id === 'q') ui.q = e.target.value; else ui.rq = e.target.value; render(); const n = $(`#${id}`); n.focus(); n.setSelectionRange(pos, pos); }, 180);
  } else if (id === 'f-note' && draft && draft.mode === 'expense' && draft.catAuto) { const g = L.guessCategory(e.target.value, S); if (g) setCat(g, true); }
});
$('#fab').addEventListener('click', () => A.add());
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

const imp = document.createElement('input'); imp.type = 'file'; imp.id = 'import'; imp.accept = '.json,.csv,application/json,text/csv'; imp.hidden = true; document.body.appendChild(imp);

// ---------- boot ----------
(async function boot() {
  try { navigator.storage?.persist?.(); } catch { /* optional */ }
  await refreshReceipts();
  render();
  const p = new URLSearchParams(location.search);
  if (p.has('add') || p.has('scan')) { openAdd({ scan: p.has('scan') }); history.replaceState(null, '', location.pathname); }
  else if (!S.settings.salary.amount && !S.expenses.length && !localStorage.getItem('sous.setup')) {
    openSheet(`<h2>${esc(t('setupTitle'))}</h2><div class="mut">${esc(t('setupText'))}</div><label>${esc(t('salaryAmount'))}</label><input id="su-amt" inputmode="decimal" class="amount" placeholder="0"><div class="btns"><button class="btn sec" data-act="setupSkip">${esc(t('skip'))}</button><button class="btn" data-act="setupGo">${esc(t('start'))}</button></div>`);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  let last = L.today();
  setInterval(() => { const d = L.today(); if (d !== last) { last = d; ui.day = d; ui.ym = L.ymOf(d); if (L.applyAllRecurring(S)) save(); if (sheetEl().hidden) render(); } }, 60000);
})();
