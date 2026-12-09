import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/logic.js';

const NOW = new Date(2026, 11, 15, 12); // 15 Dec 2026 local
const mk = () => {
  const s = L.defaultState();
  s.categories.find((c) => c.id === 'food').budget = 1000;
  s.expenses.push(
    { id: 'a', date: '2026-12-02', amount: 200, cat: 'food', note: 'Marjane' },
    { id: 'b', date: '2026-12-10', amount: 300.5, cat: 'eat', note: 'Pizza' },
    { id: 'c', date: '2026-11-05', amount: 100, cat: 'food', note: '' },
    { id: 'd', date: '2026-11-20', amount: 50, cat: 'transport', note: '' },
  );
  s.incomes.push({ id: 'i1', date: '2026-12-01', amount: 5000, source: 'Job', note: '' });
  return s;
};

test('parseAmount handles formats', () => {
  assert.equal(L.parseAmount('12,5'), 12.5);
  assert.equal(L.parseAmount('1 200.50 dh'), 1200.5);
  assert.equal(L.parseAmount('1,234'), 1234);
  assert.equal(L.parseAmount('1.234,56'), 1234.56);
  assert.equal(L.parseAmount('1,234.56'), 1234.56);
  assert.ok(Number.isNaN(L.parseAmount('abc')));
  assert.ok(Number.isNaN(L.parseAmount('')));
});

test('date helpers', () => {
  assert.equal(L.daysIn('2026-02'), 28);
  assert.equal(L.daysIn('2028-02'), 29);
  assert.equal(L.shiftMonth('2026-01', -1), '2025-12');
  assert.equal(L.shiftMonth('2026-12', 1), '2027-01');
  assert.equal(L.clampDay('2026-02', 31), '2026-02-28');
  assert.equal(L.today(NOW), '2026-12-15');
});

test('monthStats totals and projection', () => {
  const s = L.monthStats(mk(), '2026-12', NOW);
  assert.equal(s.spent, 500.5);
  assert.equal(s.income, 5000);
  assert.equal(s.left, 4499.5);
  assert.equal(s.dayNow, 15);
  assert.equal(s.daily[1], 200);
  assert.equal(s.daily[9], 300.5);
  assert.equal(s.projected, L.round2((500.5 / 15) * 31)); // no recurring: plain extrapolation
  assert.equal(s.daysLeft, 16);
  assert.equal(s.byCat.find((c) => c.id === 'food').budget, 1000);
  assert.ok(Math.abs(s.byCat.reduce((a, c) => a + c.pct, 0) - 1) < 1e-9);
  assert.equal(s.biggest.id, 'b');
});

test('past month uses full days; future month empty', () => {
  const st = mk();
  assert.equal(L.monthStats(st, '2026-11', NOW).dayNow, 30);
  assert.equal(L.monthStats(st, '2027-01', NOW).spent, 0);
  assert.equal(L.monthStats(st, '2027-01', NOW).dayNow, 0);
});

test('orphan category folds into other', () => {
  const st = mk();
  st.expenses.push({ id: 'z', date: '2026-12-03', amount: 40, cat: 'deleted-cat', note: '' });
  const s = L.monthStats(st, '2026-12', NOW);
  assert.equal(s.byCat.find((c) => c.id === 'other').spent, 40);
});

test('recurring + salary generate once, respect start, day clamp, not-yet-due', () => {
  const st = L.defaultState();
  st.recurring.push({ id: 'r1', amount: 2500, cat: 'rent', note: 'Rent', day: 5, start: '2026-10', active: true });
  st.recurring.push({ id: 'r2', amount: 99, cat: 'subs', note: 'Late', day: 28, start: '2026-12', active: true });
  st.settings.salary = { amount: 6000, day: 1, source: 'Job' };
  assert.equal(L.applyAllRecurring(st, NOW), true);
  const rent = st.expenses.filter((e) => e.rec === 'r1').map((e) => e.date).sort();
  assert.deepEqual(rent, ['2026-10-05', '2026-11-05', '2026-12-05']);
  assert.equal(st.expenses.filter((e) => e.rec === 'r2').length, 0); // 28th not reached
  assert.ok(st.incomes.some((i) => i.id === 'sal:2026-12'));
  const n = st.expenses.length, m = st.incomes.length;
  assert.equal(L.applyAllRecurring(st, NOW), false); // idempotent
  assert.equal(st.expenses.length, n); assert.equal(st.incomes.length, m);
  // later date makes r2 appear
  L.applyAllRecurring(st, new Date(2026, 11, 29));
  assert.equal(st.expenses.filter((e) => e.rec === 'r2').length, 1);
});

test('deleted generated entry is not regenerated', () => {
  const st = L.defaultState();
  st.recurring.push({ id: 'r1', amount: 10, cat: 'subs', note: '', day: 1, start: '2026-12', active: true });
  L.applyAllRecurring(st, NOW);
  const e = st.expenses[0];
  st.expenses = []; st.skipped.push(e.id);
  assert.equal(L.applyAllRecurring(st, NOW), false);
  assert.equal(st.expenses.length, 0);
});

test('no entries for future months', () => {
  const st = L.defaultState();
  st.recurring.push({ id: 'r1', amount: 10, cat: 'subs', note: '', day: 1, start: '2026-12', active: true });
  assert.equal(L.applyRecurring(st, '2027-01', NOW), false);
});

test('compareMonths', () => {
  const c = L.compareMonths(mk(), '2026-12');
  assert.equal(c.a.spent, 500.5); assert.equal(c.b.spent, 150);
  assert.equal(c.diff, 350.5);
  const food = c.rows.find((r) => r.id === 'food');
  assert.equal(food.diff, 100); assert.equal(food.pct, 1);
  assert.equal(c.rows.find((r) => r.id === 'eat').pct, null);
});

test('trend returns n months oldest first', () => {
  const t = L.trend(mk(), '2026-12', 3);
  assert.deepEqual(t.map((x) => x.ym), ['2026-10', '2026-11', '2026-12']);
  assert.equal(t[1].spent, 150);
});

test('insights', () => {
  const st = mk();
  st.categories.find((c) => c.id === 'eat').budget = 250;
  const ins = L.insights(st, '2026-12', NOW);
  const ks = ins.map((i) => i.k);
  assert.ok(ks.includes('top')); assert.ok(ks.includes('left')); assert.ok(ks.includes('safe'));
  assert.ok(ks.includes('over_budget'));
  assert.equal(ins.find((i) => i.k === 'top').p.cat, 'eat');
  assert.deepEqual(L.insights(L.defaultState(), '2026-12', NOW), []);
});

test('search by note, category and amount', () => {
  const st = mk();
  assert.equal(L.search(st, 'marj').length, 1);
  assert.equal(L.search(st, 'groceries').length, 2);
  assert.equal(L.search(st, '300.5').length, 1);
  assert.equal(L.search(st, '', '2026-11').length, 2);
});

test('CSV roundtrip, quoting and dedupe', () => {
  const st = mk();
  st.expenses.push({ id: 'q', date: '2026-12-11', amount: 12, cat: 'fun', note: 'He said "hi", ok' });
  const csv = L.exportCSV(st);
  const st2 = L.defaultState();
  const r = L.importCSV(st2, csv);
  assert.equal(r.added, 6);
  assert.equal(st2.expenses.find((e) => e.cat === 'fun').note, 'He said "hi", ok');
  assert.equal(st2.incomes.length, 1);
  const again = L.importCSV(st2, csv);
  assert.equal(again.added, 0); assert.equal(again.skipped, 6);
});

test('CSV simple file without type column, bad rows skipped', () => {
  const st = L.defaultState();
  const r = L.importCSV(st, 'date,amount,category,note\n2026-12-01,15,Transport,bus\nnot-a-date,5,x,y\n2026-12-02,-3,x,y\n2026-12-03,"1 200,50",Rent,');
  assert.equal(r.added, 2); assert.equal(r.skipped, 2);
  assert.equal(st.expenses[1].amount, 1200.5); assert.equal(st.expenses[1].cat, 'rent');
});

test('sanitizeState survives junk and keeps good data', () => {
  assert.throws(() => L.sanitizeState(null));
  const st = L.sanitizeState({ settings: { currency: 'XXX', theme: 'neon', salary: { amount: '5000', day: 99 } },
    expenses: [{ date: '2026-12-01', amount: '10', cat: 'nope', note: 'x'.repeat(999) }, { date: 'bad', amount: 5 }, null],
    incomes: 'x', recurring: [{ amount: 5, day: 0 }], categories: [{ id: 'a', en: 'A', color: 'red' }] });
  assert.equal(st.settings.currency, 'MAD'); assert.equal(st.settings.theme, 'auto');
  assert.equal(st.settings.salary.amount, 5000); assert.equal(st.settings.salary.day, 31);
  assert.equal(st.expenses.length, 1); assert.equal(st.expenses[0].cat, 'other'); assert.equal(st.expenses[0].note.length, 200);
  assert.equal(st.recurring.length, 1); assert.equal(st.recurring[0].day, 1);
  assert.ok(st.categories.some((c) => c.id === 'other'));
  assert.equal(st.categories[0].color, '#64748b');
  const round = L.sanitizeState(JSON.parse(L.exportJSON(mk())));
  assert.equal(round.expenses.length, 4);
});

test('guessCategory + parseQuick', () => {
  assert.equal(L.guessCategory('Café crème'), 'eat');
  assert.equal(L.guessCategory('taxi gare'), 'transport');
  assert.equal(L.guessCategory('xyzzy'), null);
  const st = mk(); st.expenses.push({ id: 'k', date: '2026-12-01', amount: 5, cat: 'fun', note: 'bidule' });
  assert.equal(L.guessCategory('bidule', st), 'fun'); // learns from history
  const q = L.parseQuick('25 dh café hier', null, NOW);
  assert.equal(q.amount, 25); assert.equal(q.cat, 'eat'); assert.equal(q.date, '2026-12-14'); assert.equal(q.note, 'café');
  const q2 = L.parseQuick('coffee 18,5', null, NOW);
  assert.equal(q2.amount, 18.5); assert.equal(q2.date, '2026-12-15');
  assert.ok(Number.isNaN(L.parseQuick('just words', null, NOW).amount));
  assert.equal(L.parseQuick('loyer 2 500 dirhams', null, NOW).amount, 2500);
});

test('parseReceipt', () => {
  const r = L.parseReceipt('MARJANE HAY RIAD\nTel 0537 12 34 56\n12/12/2026 18:44\nLait 1L   8,50\nPain   3,00\nSOUS-TOTAL 11,50\nTOTAL TTC   11,50\nESPECES 20,00\nRENDU 8,50', NOW);
  assert.equal(r.amount, 11.5); assert.equal(r.date, '2026-12-12'); assert.equal(r.merchant, 'MARJANE HAY RIAD');
  const r2 = L.parseReceipt('Cafe Central\n2026-12-03\nCoffee 20.00\nCake 35.00', NOW);
  assert.equal(r2.amount, 35); assert.equal(r2.date, '2026-12-03');
  const r3 = L.parseReceipt('', NOW); assert.ok(Number.isNaN(r3.amount)); assert.equal(r3.date, null);
  assert.equal(L.parseReceipt('Shop\n01/01/2030\nTotal 5,00', NOW).date, null); // future date rejected
  assert.equal(L.parseReceipt('Shop\nTOTAL 1 234,50 DH').amount, 1234.5);
});

test('daily allowance, dayStats, streaks', () => {
  const st = L.defaultState();
  st.incomes.push({ id: 'i', date: '2026-12-01', amount: 3100, source: '', note: '' }); // 100/day
  for (const [d, a] of [['2026-12-12', 50], ['2026-12-13', 80], ['2026-12-14', 60], ['2026-12-15', 40]]) st.expenses.push({ id: d, date: d, amount: a, cat: 'food', note: '' });
  assert.equal(L.dailyAllowance(st, '2026-12'), 100);
  const d = L.dayStats(st, '2026-12-15');
  assert.equal(d.spent, 40); assert.equal(d.left, 60); assert.equal(d.over, false);
  assert.deepEqual(L.streaks(st, NOW), { logging: 4, under: 4 });
  st.expenses.push({ id: 'big', date: '2026-12-13', amount: 90, cat: 'food', note: '' }); // 13th now 170 > 100
  assert.deepEqual(L.streaks(st, NOW), { logging: 4, under: 2 });
  st.expenses.push({ id: 'big2', date: '2026-12-15', amount: 100, cat: 'food', note: '' });
  assert.equal(L.streaks(st, NOW).under, 0);
  assert.deepEqual(L.streaks(L.defaultState(), NOW), { logging: 0, under: 0 });
});

test('detectSubscriptions', () => {
  const st = L.defaultState();
  for (const m of ['2026-10', '2026-11', '2026-12']) st.expenses.push({ id: 'n' + m, date: `${m}-07`, amount: 90, cat: 'subs', note: 'Netflix' });
  st.expenses.push({ id: 'c1', date: '2026-11-02', amount: 15, cat: 'eat', note: 'Cafe' }, { id: 'c2', date: '2026-12-02', amount: 15, cat: 'eat', note: 'Cafe' }, { id: 'c3', date: '2026-12-09', amount: 15, cat: 'eat', note: 'Cafe' });
  st.expenses.push({ id: 'v1', date: '2026-11-02', amount: 10, cat: 'eat', note: 'Varied' }, { id: 'v2', date: '2026-12-02', amount: 80, cat: 'eat', note: 'Varied' });
  const d = L.detectSubscriptions(st);
  assert.equal(d.length, 1); assert.equal(d[0].amount, 90); assert.equal(d[0].day, 7); assert.equal(d[0].months, 3);
  st.recurring.push({ id: 'r', amount: 90, cat: 'subs', note: 'netflix', day: 7, start: '2026-10', active: true });
  assert.equal(L.detectSubscriptions(st).length, 0);
});

test('budgetLevel and goals', () => {
  const st = mk();
  assert.equal(L.budgetLevel(st, 'food', '2026-12'), null);
  st.categories.find((c) => c.id === 'food').budget = 240;
  assert.equal(L.budgetLevel(st, 'food', '2026-12'), 'warn');
  st.categories.find((c) => c.id === 'food').budget = 150;
  assert.equal(L.budgetLevel(st, 'food', '2026-12'), 'over');
  assert.equal(L.budgetLevel(st, 'eat', '2026-12'), null);
  const g = L.goalProgress({ target: 1000, saved: 250 });
  assert.equal(g.pct, 0.25); assert.equal(g.remaining, 750); assert.equal(g.done, false);
  const s2 = L.sanitizeState({ goals: [{ name: 'Laptop', target: 8000, saved: 500 }, { name: 'bad', target: 0 }] });
  assert.equal(s2.goals.length, 1);
});

test('projection does not extrapolate fixed costs', () => {
  const st = L.defaultState();
  st.recurring.push({ id: 'r', amount: 2000, cat: 'rent', note: 'Rent', day: 3, start: '2026-12', active: true });
  st.recurring.push({ id: 'p', amount: 100, cat: 'subs', note: 'Later', day: 25, start: '2026-12', active: true });
  L.applyAllRecurring(st, NOW);
  st.expenses.push({ id: 'v', date: '2026-12-10', amount: 150, cat: 'food', note: '' });
  const s = L.monthStats(st, '2026-12', NOW);
  assert.equal(s.projected, L.round2(2000 + 100 + (150 / 15) * 31));
});

test('savings: add, withdraw, goal link, target, summary, sanitize, csv', () => {
  const st = L.defaultState();
  st.settings.salary = { amount: 5000, day: 1, source: '' };
  st.incomes.push({ id: 'i', date: '2026-03-01', amount: 5000, source: 'S', note: '' });
  st.expenses.push({ id: 'e', date: '2026-03-02', amount: 1000, cat: 'food', note: 'x' });
  st.goals.push({ id: 'g1', name: 'Laptop', target: 1000, saved: 0 });
  st.settings.savingsTarget = 500;
  L.addSaving(st, { date: '2026-03-05', amount: 300, goal: 'g1' });
  L.addSaving(st, { date: '2026-03-06', amount: 100 });
  assert.equal(st.goals[0].saved, 300);
  const sm = L.savingsSummary(st, '2026-03');
  assert.equal(sm.saved, 400); assert.equal(sm.toGo, 100); assert.equal(sm.pct, 0.8); assert.equal(sm.overall, 400);
  assert.equal(L.monthStats(st, '2026-03').free, 3600);
  const e = L.addSaving(st, { date: '2026-03-07', amount: -100, goal: 'g1' });
  assert.equal(st.goals[0].saved, 200);
  L.removeSaving(st, e.id); assert.equal(st.goals[0].saved, 300);
  assert.equal(L.addSaving(st, { date: '2026-03-07', amount: 0 }), null);
  assert.equal(L.addSaving(st, { date: '2026-03-07', amount: NaN }), null);
  // allowance reserves the target when no budget is set
  assert.equal(L.dailyAllowance(st, '2026-03'), Math.round((4500 / 31) * 100) / 100);
  // sanitize keeps savings, drops junk, resets unknown goal link
  const clean = L.sanitizeState(JSON.parse(L.exportJSON(st)));
  assert.equal(clean.savings.length, 2); assert.equal(clean.settings.savingsTarget, 500);
  const junk = L.sanitizeState({ savings: [{ date: 'bad', amount: 5 }, { date: '2026-01-01', amount: 0 }, { date: '2026-01-01', amount: 5, goal: 'nope' }] });
  assert.equal(junk.savings.length, 1); assert.equal(junk.savings[0].goal, '');
  // old backups without savings still load
  assert.deepEqual(L.sanitizeState({ goals: [{ name: 'A', target: 10, saved: 4 }] }).savings, []);
  assert.equal(L.savingsSummary(L.sanitizeState({ goals: [{ name: 'A', target: 10, saved: 4 }] }), '2026-03').overall, 4);
  // csv round trip: savings come back as savings, not expenses
  const csv = L.exportCSV(st); const fresh = L.defaultState(); L.importCSV(fresh, csv);
  assert.equal(fresh.savings.length, 2); assert.equal(fresh.expenses.length, 1);
  const again = L.importCSV(fresh, csv); assert.equal(again.added, 0);
});

test('CSV export writes category names in the app language', () => {
  const st = mk();
  const en = L.exportCSV(st, 'en');
  const fr = L.exportCSV(st, 'fr');
  assert.ok(en.includes('Groceries'), en);
  assert.ok(fr.includes('Courses'), fr);
  assert.ok(!fr.includes('Groceries'), fr);
  // the header row stays the same, so an import still recognises the file
  assert.equal(en.split('\n')[0], fr.split('\n')[0]);
  const back = L.defaultState();
  assert.equal(L.importCSV(back, fr).added, 5); // 4 expenses + 1 income
});
