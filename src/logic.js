// Pure logic: no DOM, no network. Runs in the browser and in Node (tests).
export const SCHEMA = 1;

export const DEFAULT_CATEGORIES = [
  { id: 'food', fr: 'Courses', en: 'Groceries', icon: '🛒', color: '#22c55e' },
  { id: 'eat', fr: 'Restos & café', en: 'Eating out', icon: '🍔', color: '#f97316' },
  { id: 'transport', fr: 'Transport', en: 'Transport', icon: '🚌', color: '#3b82f6' },
  { id: 'rent', fr: 'Loyer', en: 'Rent', icon: '🏠', color: '#8b5cf6' },
  { id: 'bills', fr: 'Factures', en: 'Bills', icon: '💡', color: '#eab308' },
  { id: 'phone', fr: 'Téléphone & internet', en: 'Phone & internet', icon: '📱', color: '#06b6d4' },
  { id: 'subs', fr: 'Abonnements', en: 'Subscriptions', icon: '🔁', color: '#ec4899' },
  { id: 'school', fr: 'Études', en: 'School', icon: '🎓', color: '#6366f1' },
  { id: 'health', fr: 'Santé', en: 'Health', icon: '💊', color: '#ef4444' },
  { id: 'fun', fr: 'Loisirs', en: 'Fun', icon: '🎮', color: '#a855f7' },
  { id: 'shop', fr: 'Shopping', en: 'Shopping', icon: '🛍️', color: '#14b8a6' },
  { id: 'gifts', fr: 'Cadeaux & famille', en: 'Gifts & family', icon: '🎁', color: '#f43f5e' },
  { id: 'other', fr: 'Autre', en: 'Other', icon: '📦', color: '#64748b' },
];

export const CURRENCIES = ['MAD', 'EUR', 'USD', 'GBP', 'CAD', 'AED', 'SAR', 'CHF', 'XOF', 'TND', 'DZD'];

export function defaultState() {
  return {
    schema: SCHEMA,
    settings: { lang: null, currency: 'MAD', theme: 'auto', lastBackup: null, salary: { amount: 0, day: 1, source: '' }, savingsTarget: 0 },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, budget: 0 })),
    expenses: [], // {id,date:'YYYY-MM-DD',amount,cat,note,rec?}
    incomes: [], // {id,date,amount,source,note,auto?}
    recurring: [], // {id,amount,cat,note,day,start:'YYYY-MM',active}
    skipped: [], // generated ids the user deleted, so they are not regenerated
    goals: [], // {id,name,target,saved}
    savings: [], // {id,date,amount (+ put aside, - withdrawn),goal?,note}
  };
}

// ---------- dates (all local, string based, no timezone surprises) ----------
export const pad = (n) => String(n).padStart(2, '0');
export const ymOf = (d) => String(d).slice(0, 7);
export const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const daysIn = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
export const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const clampDay = (ym, day) => `${ym}-${pad(Math.min(Math.max(1, day | 0), daysIn(ym)))}`;
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const isYm = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

let seq = 0;
export const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Parse "12,5", "1 200.50", "12.5 dh" ... -> number or NaN. */
export function parseAmount(s) {
  if (typeof s === 'number') return s;
  let t = String(s ?? '').replace(/[^\d.,-]/g, '');
  if (!t) return NaN;
  const lastC = t.lastIndexOf(','), lastD = t.lastIndexOf('.');
  if (lastC > -1 && lastD > -1) {
    // the later one is the decimal separator
    if (lastC > lastD) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(/,/g, '');
  } else if (lastC > -1) {
    // "1,234" with 3 digits after a single comma is a thousands separator
    t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

// ---------- recurring + salary generation ----------
/** Make sure recurring expenses and the monthly salary exist for month `ym`. Returns true if state changed. */
export function applyRecurring(state, ym, now = new Date()) {
  const t = today(now);
  if (ym > ymOf(t)) return false; // never create entries for future months
  let changed = false;
  for (const r of state.recurring) {
    if (!r.active || ym < r.start) continue;
    const id = `rec:${r.id}:${ym}`;
    const date = clampDay(ym, r.day);
    if (date > t) continue; // not due yet this month
    if (state.skipped.includes(id) || state.expenses.some((e) => e.id === id)) continue;
    state.expenses.push({ id, date, amount: round2(r.amount), cat: r.cat, note: r.note || '', rec: r.id });
    changed = true;
  }
  const s = state.settings.salary;
  if (s && s.amount > 0) {
    const id = `sal:${ym}`;
    const date = clampDay(ym, s.day || 1);
    if (date <= t && !state.skipped.includes(id) && !state.incomes.some((i) => i.id === id)) {
      state.incomes.push({ id, date, amount: round2(s.amount), source: s.source || '', note: '', auto: true });
      changed = true;
    }
  }
  return changed;
}

export function applyAllRecurring(state, now = new Date(), monthsBack = 24) {
  const cur = ymOf(today(now));
  let changed = false;
  const firsts = [...state.recurring.map((r) => r.start)].filter(Boolean);
  if (state.settings.salary?.amount > 0) firsts.push(shiftMonth(cur, -monthsBack));
  const from = firsts.length ? firsts.sort()[0] : cur;
  for (let ym = from < shiftMonth(cur, -monthsBack) ? shiftMonth(cur, -monthsBack) : from; ym <= cur; ym = shiftMonth(ym, 1)) {
    if (applyRecurring(state, ym, now)) changed = true;
  }
  return changed;
}

// ---------- stats ----------
export const inMonth = (list, ym) => list.filter((x) => ymOf(x.date) === ym);
export const sum = (list) => round2(list.reduce((a, x) => a + x.amount, 0));

export function monthStats(state, ym, now = new Date()) {
  const ex = inMonth(state.expenses, ym);
  const inc = inMonth(state.incomes, ym);
  const spent = sum(ex);
  const income = sum(inc);
  const n = daysIn(ym);
  const t = today(now);
  const cur = ymOf(t);
  const dayNow = ym < cur ? n : ym === cur ? Number(t.slice(8)) : 0;
  const daily = Array.from({ length: n }, () => 0);
  for (const e of ex) daily[Number(e.date.slice(8)) - 1] += e.amount;
  const byCat = state.categories.map((c) => {
    const items = ex.filter((e) => e.cat === c.id);
    const s = sum(items);
    return { id: c.id, spent: s, count: items.length, budget: c.budget || 0, pct: spent > 0 ? s / spent : 0 };
  });
  // expenses with an unknown (deleted) category go to "other"
  const known = new Set(state.categories.map((c) => c.id));
  const orphan = sum(ex.filter((e) => !known.has(e.cat)));
  if (orphan) { const o = byCat.find((c) => c.id === 'other'); if (o) { o.spent = round2(o.spent + orphan); o.pct = o.spent / spent; } }
  const totalBudget = round2(state.categories.reduce((a, c) => a + (c.budget || 0), 0));
  const left = round2(income - spent);
  const avgPerDay = dayNow > 0 ? spent / dayNow : 0;
  // Projection: fixed (recurring) costs are not extrapolated; only variable spending is.
  const fixedSoFar = sum(ex.filter((e) => e.rec));
  const pendingFixed = ym === cur ? sum(state.recurring.filter((r) => r.active && ym >= r.start && clampDay(ym, r.day) > t && !state.skipped.includes(`rec:${r.id}:${ym}`)).map((r) => ({ amount: r.amount }))) : 0;
  const variableSoFar = spent - fixedSoFar;
  const projected = ym === cur ? round2(fixedSoFar + pendingFixed + (dayNow > 0 ? (variableSoFar / dayNow) * n : 0)) : spent;
  const daysLeft = ym === cur ? n - dayNow : 0;
  const saved = sum(inMonth(state.savings || [], ym));
  const target = Math.max(0, state.settings.savingsTarget || 0);
  const reserve = ym === cur ? Math.max(0, target - saved) : 0; // still to put aside this month
  const safePerDay = ym === cur && daysLeft > 0 ? Math.max(0, left - reserve) / daysLeft : 0;
  return { ym, spent, income, left, saved, savingsTarget: target, free: round2(left - saved), daily, byCat, totalBudget, dayNow, daysInMonth: n, avgPerDay, projected, daysLeft, safePerDay,
    count: ex.length, savingsRate: income > 0 ? left / income : null,
    biggest: [...ex].sort((a, b) => b.amount - a.amount)[0] || null };
}

export function compareMonths(state, ym, prev = shiftMonth(ym, -1)) {
  const a = monthStats(state, ym), b = monthStats(state, prev);
  const rows = a.byCat.map((c) => {
    const p = b.byCat.find((x) => x.id === c.id);
    return { id: c.id, now: c.spent, before: p.spent, diff: round2(c.spent - p.spent), pct: p.spent > 0 ? (c.spent - p.spent) / p.spent : null };
  }).filter((r) => r.now || r.before).sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
  return { a, b, rows, diff: round2(a.spent - b.spent), pct: b.spent > 0 ? (a.spent - b.spent) / b.spent : null };
}

/** Last n months of totals, oldest first. */
export function trend(state, ym, n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const m = shiftMonth(ym, i - (n - 1));
    const s = monthStats(state, m);
    return { ym: m, spent: s.spent, income: s.income };
  });
}

/** Structured insights. The UI turns {k, p} into text in the right language. */
export function insights(state, ym, now = new Date()) {
  const s = monthStats(state, ym, now);
  const out = [];
  if (!s.count) return out;
  const top = [...s.byCat].sort((a, b) => b.spent - a.spent)[0];
  if (top && top.spent > 0) out.push({ k: 'top', p: { cat: top.id, amount: top.spent, pct: top.pct } });
  if (s.income > 0) out.push({ k: s.left >= 0 ? 'left' : 'over_income', p: { amount: Math.abs(s.left), rate: s.savingsRate } });
  const cur = ymOf(today(now));
  if (ym === cur && s.income > 0 && s.daysLeft > 0 && s.left > 0) out.push({ k: 'safe', p: { amount: s.safePerDay, days: s.daysLeft } });
  if (ym === cur && s.dayNow >= 5 && s.income > 0 && s.projected > s.income) out.push({ k: 'pace', p: { projected: s.projected, income: s.income } });
  for (const c of s.byCat) if (c.budget > 0 && c.spent > c.budget) out.push({ k: 'over_budget', p: { cat: c.id, over: round2(c.spent - c.budget) } });
  for (const c of s.byCat) if (c.budget > 0 && c.spent <= c.budget && c.spent >= c.budget * 0.8) out.push({ k: 'near_budget', p: { cat: c.id, left: round2(c.budget - c.spent) } });
  const prev = shiftMonth(ym, -1);
  if (inMonth(state.expenses, prev).length) {
    const cmp = compareMonths(state, ym, prev);
    const r = cmp.rows.find((x) => x.diff > 0 && x.before > 0 && x.pct >= 0.25 && x.diff >= 20);
    if (r) out.push({ k: 'up', p: { cat: r.id, pct: r.pct, diff: r.diff } });
    const d = cmp.rows.find((x) => x.diff < 0 && x.pct <= -0.25 && -x.diff >= 20);
    if (d) out.push({ k: 'down', p: { cat: d.id, pct: -d.pct, diff: -d.diff } });
  }
  const maxDay = s.daily.indexOf(Math.max(...s.daily));
  if (s.daily[maxDay] > 0 && s.count >= 5) out.push({ k: 'peak', p: { day: maxDay + 1, amount: s.daily[maxDay], ym } });
  const recTotal = sum(inMonth(state.expenses, ym).filter((e) => e.rec));
  if (recTotal > 0 && s.spent > 0) out.push({ k: 'fixed', p: { amount: recTotal, pct: recTotal / s.spent } });
  return out;
}

export function search(state, q, ym = null) {
  const t = String(q || '').toLowerCase().trim();
  const pool = ym ? inMonth(state.expenses, ym) : state.expenses;
  if (!t) return pool;
  const names = Object.fromEntries(state.categories.map((c) => [c.id, `${c.fr} ${c.en}`.toLowerCase()]));
  return pool.filter((e) => `${e.note} ${names[e.cat] || ''} ${e.amount}`.toLowerCase().includes(t));
}

// ---------- import / export ----------
export function exportJSON(state) { return JSON.stringify({ app: 'sous', ...state }, null, 2); }

const csvCell = (v) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function exportCSV(state, lang = 'en') {
  const rows = [['type', 'date', 'amount', 'category', 'note']];
  for (const i of state.incomes) rows.push(['income', i.date, i.amount, i.source || '', i.note || '']);
  for (const v of state.savings || []) rows.push(['saving', v.date, v.amount, '', v.note || '']);
  for (const e of [...state.expenses].sort((a, b) => a.date.localeCompare(b.date))) {
    const c = state.categories.find((x) => x.id === e.cat);
    rows.push(['expense', e.date, e.amount, c ? c[lang] || c.en : e.cat, e.note || '']);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}

export function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  const s = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cur); if (row.some((c) => c !== '')) rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

/** Merge a CSV made by exportCSV (or a simple date,amount,category,note file) into state. Returns counts. */
export function importCSV(state, text) {
  const rows = parseCSV(text);
  let added = 0, skipped = 0;
  if (!rows.length) return { added, skipped };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const hasType = head[0] === 'type';
  const body = /date|amount/.test(head.join(',')) || hasType ? rows.slice(1) : rows;
  const catBy = (name) => {
    const n = String(name || '').trim().toLowerCase();
    return state.categories.find((c) => c.id === n || c.en.toLowerCase() === n || c.fr.toLowerCase() === n)?.id || 'other';
  };
  const keyOf = (type, d, a, c, n) => `${type}|${d}|${a}|${c}|${n}`;
  const seen = new Set([
    ...state.expenses.map((e) => keyOf('expense', e.date, e.amount, e.cat, e.note || '')),
    ...state.incomes.map((i) => keyOf('income', i.date, i.amount, i.source || '', i.note || '')),
    ...(state.savings || []).map((v) => keyOf('saving', v.date, v.amount, '', v.note || '')),
  ]);
  for (const r of body) {
    const [type, date, amt, cat, note] = hasType ? r : ['expense', ...r];
    const amount = round2(parseAmount(amt));
    const isSaving = type.trim().toLowerCase() === 'saving';
    if (!isDate((date || '').trim()) || !(isSaving ? amount !== 0 && Number.isFinite(amount) : amount > 0)) { skipped++; continue; }
    const d = date.trim();
    if (isSaving) {
      const k = keyOf('saving', d, amount, '', note || '');
      if (seen.has(k)) { skipped++; continue; }
      seen.add(k); (state.savings ||= []).push({ id: uid(), date: d, amount, goal: '', note: note || '' }); added++; continue;
    }
    if (type.trim().toLowerCase() === 'income') {
      const k = keyOf('income', d, amount, cat || '', note || '');
      if (seen.has(k)) { skipped++; continue; }
      seen.add(k); state.incomes.push({ id: uid(), date: d, amount, source: cat || '', note: note || '' }); added++;
    } else {
      const c = catBy(cat);
      const k = keyOf('expense', d, amount, c, note || '');
      if (seen.has(k)) { skipped++; continue; }
      seen.add(k); state.expenses.push({ id: uid(), date: d, amount, cat: c, note: note || '' }); added++;
    }
  }
  return { added, skipped };
}

/** Validate and normalise an imported JSON backup. Throws on junk. Never trusts shapes. */
export function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('invalid');
  const base = defaultState();
  const str = (v, max = 200) => String(v ?? '').slice(0, max);
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const st = base;
  const s = raw.settings || {};
  st.settings.lang = s.lang === 'fr' || s.lang === 'en' ? s.lang : null;
  st.settings.currency = CURRENCIES.includes(s.currency) ? s.currency : 'MAD';
  st.settings.theme = ['auto', 'light', 'dark'].includes(s.theme) ? s.theme : 'auto';
  st.settings.salary = { amount: Math.max(0, num(s.salary?.amount)), day: Math.min(31, Math.max(1, num(s.salary?.day) | 0 || 1)), source: str(s.salary?.source, 60) };
  if (Array.isArray(raw.categories) && raw.categories.length) {
    st.categories = raw.categories.slice(0, 60).map((c, i) => ({
      id: str(c.id || `c${i}`, 40), fr: str(c.fr || c.en || c.name || 'Cat', 40), en: str(c.en || c.fr || c.name || 'Cat', 40),
      icon: str(c.icon || '📦', 8), color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#64748b', budget: Math.max(0, num(c.budget)),
    }));
    if (!st.categories.some((c) => c.id === 'other')) st.categories.push({ ...DEFAULT_CATEGORIES.at(-1), budget: 0 });
  }
  const ids = new Set(st.categories.map((c) => c.id));
  const arr = (a) => (Array.isArray(a) ? a.slice(0, 200000) : []);
  st.expenses = arr(raw.expenses).filter((e) => e && isDate(e.date) && num(e.amount) > 0).map((e) => ({
    id: str(e.id || uid(), 80), date: e.date, amount: round2(num(e.amount)), cat: ids.has(e.cat) ? e.cat : 'other', note: str(e.note), ...(e.rec ? { rec: str(e.rec, 80) } : {}),
  }));
  st.incomes = arr(raw.incomes).filter((i) => i && isDate(i.date) && num(i.amount) > 0).map((i) => ({
    id: str(i.id || uid(), 80), date: i.date, amount: round2(num(i.amount)), source: str(i.source, 60), note: str(i.note), ...(i.auto ? { auto: true } : {}),
  }));
  st.recurring = arr(raw.recurring).filter((r) => r && num(r.amount) > 0).map((r) => ({
    id: str(r.id || uid(), 80), amount: round2(num(r.amount)), cat: ids.has(r.cat) ? r.cat : 'other', note: str(r.note, 80),
    day: Math.min(31, Math.max(1, num(r.day) | 0 || 1)), start: isYm(r.start) ? r.start : ymOf(today()), active: r.active !== false,
  }));
  st.skipped = arr(raw.skipped).map((x) => str(x, 100));
  st.goals = arr(raw.goals).slice(0, 50).filter((g) => g && num(g.target) > 0).map((g) => ({ id: str(g.id || uid(), 80), name: str(g.name || 'Goal', 60), target: round2(num(g.target)), saved: Math.max(0, round2(num(g.saved))) }));
  const gids = new Set(st.goals.map((g) => g.id));
  st.savings = arr(raw.savings).filter((v) => v && isDate(v.date) && num(v.amount) !== 0).map((v) => ({
    id: str(v.id || uid(), 80), date: v.date, amount: round2(num(v.amount)), goal: gids.has(v.goal) ? v.goal : '', note: str(v.note, 80),
  }));
  st.settings.savingsTarget = Math.max(0, round2(num(s.savingsTarget)));
  st.settings.lastBackup = isDate(String(s.lastBackup)) ? s.lastBackup : null;
  return st;
}

// ---------- quick entry (typed or spoken) ----------
const KEYWORDS = {
  food: ['marjane', 'carrefour', 'acima', 'aswak', 'supermarche', 'supermarket', 'courses', 'grocery', 'groceries', 'epicerie', 'hanout', 'legumes', 'fruits', 'boucherie', 'lidl', 'auchan'],
  eat: ['cafe', 'coffee', 'resto', 'restaurant', 'pizza', 'burger', 'tacos', 'sandwich', 'snack', 'dejeuner', 'diner', 'lunch', 'dinner', 'mcdo', 'kfc', 'starbucks', 'jus', 'glace'],
  transport: ['taxi', 'bus', 'tram', 'train', 'oncf', 'uber', 'careem', 'indrive', 'essence', 'gasoil', 'carburant', 'fuel', 'parking', 'autoroute', 'metro'],
  rent: ['loyer', 'rent'],
  bills: ['facture', 'bill', 'electricite', 'lydec', 'redal', 'amendis', 'eau', 'water', 'electricity', 'gaz', 'gas'],
  phone: ['recharge', 'forfait', 'inwi', 'orange', 'iam', 'maroc telecom', 'internet', 'wifi', 'fibre', 'phone'],
  subs: ['netflix', 'spotify', 'youtube', 'abonnement', 'subscription', 'chatgpt', 'icloud', 'prime', 'disney', 'shahid', 'github', 'adobe'],
  school: ['ecole', 'school', 'fac', 'livre', 'book', 'cours', 'inscription', 'scolarite', 'photocopie', 'tuition', 'impression'],
  health: ['pharmacie', 'pharmacy', 'medecin', 'docteur', 'doctor', 'dentiste', 'dentist', 'medicament', 'clinique', 'analyses', 'lunettes'],
  fun: ['cinema', 'film', 'jeu', 'game', 'steam', 'playstation', 'sortie', 'concert', 'match', 'gym', 'sport', 'billard'],
  shop: ['vetement', 'clothes', 'zara', 'h&m', 'chaussures', 'shoes', 'amazon', 'jumia', 'shein', 'decathlon', 'cadeau shopping'],
  gifts: ['cadeau', 'gift', 'famille', 'family', 'maman', 'papa', 'mom', 'dad', 'anniversaire', 'birthday', 'aid', 'sadaqa', 'don'],
};
export const stripAccents = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function guessCategory(text, state = null) {
  const t = ` ${stripAccents(text).replace(/[^a-z0-9& ]/g, ' ')} `;
  if (state) { // learn from the user's own history first: same note -> same category
    const hit = [...state.expenses].reverse().find((e) => e.note && stripAccents(e.note).trim() === t.trim());
    if (hit) return hit.cat;
  }
  for (const [cat, words] of Object.entries(KEYWORDS)) if (words.some((w) => t.includes(` ${w} `) || (w.length > 4 && t.includes(w)))) return cat;
  return null;
}

/** "25 dh cafe hier", "coffee 18.5", "loyer 2500 le 5" -> {amount, note, cat, date} */
export function parseQuick(text, state = null, now = new Date()) {
  let t = String(text || '').trim();
  let date = today(now);
  const d = new Date(now); 
  if (/\b(hier|yesterday)\b/i.test(t)) { d.setDate(d.getDate() - 1); date = today(d); t = t.replace(/\b(hier|yesterday)\b/gi, ' '); }
  else if (/\b(avant-hier|day before yesterday)\b/i.test(t)) { d.setDate(d.getDate() - 2); date = today(d); t = t.replace(/\b(avant-hier|day before yesterday)\b/gi, ' '); }
  t = t.replace(/\b(aujourd'?hui|today)\b/gi, ' ');
  const m = t.match(/(\d[\d\s]*(?:[.,]\d{1,2})?)/);
  const amount = m ? parseAmount(m[1]) : NaN;
  let note = t;
  if (m) note = t.replace(m[1], ' ');
  note = note.replace(/\b(dh|dhs|mad|dirhams?|euros?|eur|usd|dollars?|€|\$)\b/gi, ' ').replace(/[€$]/g, ' ').replace(/\b(pour|for|de|du|le|la|un|une|a|à|on|at)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  return { amount: Number.isFinite(amount) && amount > 0 ? round2(amount) : NaN, note, cat: guessCategory(note, state), date };
}

// ---------- receipt text (from OCR) ----------
export function parseReceipt(text, now = new Date()) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const numsOf = (l) => [...l.matchAll(/(\d{1,3}(?:[ .]\d{3})*[.,]\d{2}|\d+[.,]\d{2}|\d+)(?!\d*\s?%)/g)].map((m) => parseAmount(m[1].replace(/ /g, ''))).filter((n) => Number.isFinite(n) && n > 0);
  let amount = NaN;
  const totalRe = /(total|montant|net a payer|a payer|ttc|amount due|balance|somme|à payer)/i;
  const strong = lines.filter((l) => totalRe.test(stripAccents(l)) && !/(sous.?total|subtotal|tva|tax|rendu|change|espece|cash)/i.test(stripAccents(l)));
  const cands = strong.flatMap(numsOf).filter((n) => n < 1e7);
  if (cands.length) amount = Math.max(...cands);
  else {
    const all = lines.filter((l) => !/(tel|tél|ice|rc |if |patente|cnss|n°|no\.|date)/i.test(stripAccents(l))).flatMap((l) => (/[.,]\d{2}\b/.test(l) ? numsOf(l) : [])).filter((n) => n < 1e6);
    if (all.length) amount = Math.max(...all);
  }
  let date = null;
  const full = lines.join(' ');
  let m;
  if ((m = full.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/))) date = `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  else if ((m = full.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/))) { const y = m[3].length === 2 ? `20${m[3]}` : m[3]; date = `${y}-${pad(+m[2])}-${pad(+m[1])}`; }
  if (date && (!isDate(date) || date > today(now))) date = null;
  const merchant = lines.slice(0, 6).find((l) => /[A-Za-z]{3,}/.test(l) && !/^[\d\s\W]+$/.test(l) && !/(tel|tél|www|http|ice|rc|adresse)/i.test(l)) || '';
  return { amount: Number.isFinite(amount) ? round2(amount) : NaN, date, merchant: merchant.replace(/[^\p{L}\p{N}&' .-]/gu, '').trim().slice(0, 40) };
}

// ---------- day by day ----------
/** Daily allowance for a month: budget total if set, else income, spread over the days. null when unknown. */
export function dailyAllowance(state, ym) {
  const s = monthStats(state, ym);
  const base = s.totalBudget > 0 ? s.totalBudget : Math.max(0, s.income - s.savingsTarget);
  return base > 0 ? round2(base / s.daysInMonth) : null;
}

export function dayStats(state, date) {
  const items = state.expenses.filter((e) => e.date === date);
  const spent = sum(items);
  const allowance = dailyAllowance(state, ymOf(date));
  return { date, items, spent, allowance, over: allowance != null && spent > allowance, left: allowance != null ? round2(allowance - spent) : null };
}

const prevDay = (date) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() - 1); return today(d); };
export function firstDate(state) { return state.expenses.reduce((a, e) => (a === null || e.date < a ? e.date : a), null); }

/** {logging, under}: consecutive days ending today (or yesterday if today is still empty). Days before the first entry never count. */
export function streaks(state, now = new Date()) {
  const t = today(now);
  const first = firstDate(state);
  if (!first) return { logging: 0, under: 0 };
  const has = new Set(state.expenses.map((e) => e.date));
  let logging = 0;
  let d = has.has(t) ? t : prevDay(t);
  while (d >= first && has.has(d)) { logging++; d = prevDay(d); }
  let under = 0;
  d = t;
  const todayStats = dayStats(state, t);
  if (todayStats.allowance != null && todayStats.over) d = null; // today already blown
  if (d) {
    // today counts only once it is under, yesterday backwards always can count
    d = prevDay(t); under = todayStats.allowance != null ? 1 : 0;
    if (under) while (d >= first) { const ds = dayStats(state, d); if (ds.allowance == null || ds.over) break; under++; d = prevDay(d); }
  }
  return { logging, under };
}

// ---------- subscription detector ----------
export function detectSubscriptions(state) {
  const groups = new Map();
  for (const e of state.expenses) {
    const key = stripAccents(e.note).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (key.length < 3 || e.rec) continue;
    (groups.get(key) || groups.set(key, []).get(key)).push(e);
  }
  const known = new Set(state.recurring.map((r) => stripAccents(r.note).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()));
  const out = [];
  for (const [key, list] of groups) {
    if (known.has(key)) continue;
    const months = [...new Set(list.map((e) => ymOf(e.date)))].sort();
    if (months.length < 2) continue;
    const perMonth = months.map((m) => list.filter((e) => ymOf(e.date) === m));
    if (perMonth.some((l) => l.length > 1)) continue; // more than once a month is a habit, not a subscription
    const amts = list.map((e) => e.amount).sort((a, b) => a - b);
    const med = amts[Math.floor(amts.length / 2)];
    if (amts.some((a) => Math.abs(a - med) > med * 0.1)) continue;
    // months must be mostly consecutive
    let gaps = 0; for (let i = 1; i < months.length; i++) if (shiftMonth(months[i - 1], 1) !== months[i]) gaps++;
    if (gaps > 0) continue;
    const last = [...list].sort((a, b) => b.date.localeCompare(a.date))[0];
    out.push({ note: last.note, amount: med, cat: last.cat, day: Number(last.date.slice(8)), months: months.length });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

// ---------- budget alerts ----------
/** 'over' | 'warn' | null for a category in a month (warn at 80%). */
export function budgetLevel(state, catId, ym) {
  const c = state.categories.find((x) => x.id === catId);
  if (!c || !(c.budget > 0)) return null;
  const spent = sum(state.expenses.filter((e) => e.cat === catId && ymOf(e.date) === ym));
  return spent > c.budget ? 'over' : spent >= c.budget * 0.8 ? 'warn' : null;
}

// ---------- goals ----------
export function goalProgress(g) { return { pct: Math.min(1, g.saved / g.target), remaining: Math.max(0, round2(g.target - g.saved)), done: g.saved >= g.target }; }

/** Put aside (amount > 0) or withdraw (amount < 0). Linked goals follow. Returns the entry. */
export function addSaving(state, { date, amount, goal = '', note = '' }) {
  const a = round2(amount);
  if (!(Number.isFinite(a) && a !== 0)) return null;
  const g = state.goals.find((x) => x.id === goal);
  const e = { id: uid(), date, amount: a, goal: g ? g.id : '', note: String(note || '').slice(0, 80) };
  (state.savings ||= []).push(e);
  if (g) g.saved = Math.max(0, round2(g.saved + a));
  return e;
}
export function removeSaving(state, id) {
  const i = (state.savings || []).findIndex((x) => x.id === id);
  if (i < 0) return null;
  const [e] = state.savings.splice(i, 1);
  const g = state.goals.find((x) => x.id === e.goal);
  if (g) g.saved = Math.max(0, round2(g.saved - e.amount));
  return e;
}
/** Savings picture for a month: saved vs target, all-time total (entries + goals without entries), last 6 months. */
export function savingsSummary(state, ym) {
  const s = monthStats(state, ym);
  const list = state.savings || [];
  const total = round2(list.reduce((a, x) => a + x.amount, 0));
  const goalsBase = round2(state.goals.reduce((a, g) => a + g.saved, 0) - list.filter((x) => x.goal).reduce((a, x) => a + x.amount, 0));
  const months = Array.from({ length: 6 }, (_, i) => { const m = shiftMonth(ym, i - 5); return { ym: m, saved: sum(inMonth(list, m)) }; });
  const target = s.savingsTarget;
  return { saved: s.saved, target, pct: target > 0 ? Math.max(0, Math.min(1, s.saved / target)) : null, toGo: Math.max(0, round2(target - s.saved)), total, goalsBase, overall: round2(total + Math.max(0, goalsBase)), months, rate: s.income > 0 ? s.saved / s.income : null };
}

// ---------- month report (plain text, for copy/share) ----------
export function reportData(state, ym) {
  const s = monthStats(state, ym);
  const cmp = compareMonths(state, ym);
  return { s, cmp, cats: [...s.byCat].filter((c) => c.spent > 0).sort((a, b) => b.spent - a.spent), top: [...inMonth(state.expenses, ym)].sort((a, b) => b.amount - a.amount).slice(0, 5) };
}
