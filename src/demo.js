// Deterministic demo data (for screenshots and "try it"). Notes follow the app language.
import * as L from './logic.js';

export function demoData(state, now = new Date(), lang = 'fr') {
  const fr = lang !== 'en';
  const txt = {
    salarySource: fr ? 'Salaire' : 'Salary',
    rent: fr ? 'Loyer' : 'Rent',
    plan: fr ? 'Forfait Inwi' : 'Inwi plan',
    fuel: fr ? 'Essence' : 'Fuel',
    cinema: fr ? 'Cinéma' : 'Cinema',
    pharmacy: fr ? 'Pharmacie' : 'Pharmacy',
    electricity: fr ? 'Électricité' : 'Electricity',
    printing: fr ? 'Photocopies' : 'Printing',
    gift: fr ? 'Cadeau' : 'Gift',
    laptop: fr ? 'Ordinateur' : 'Laptop',
    trip: fr ? 'Voyage' : 'Trip',
  };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cur = L.ymOf(L.today(now));
  const t = L.today(now);
  state.settings.salary = { amount: 7500, day: 1, source: txt.salarySource };
  const bud = { food: 1500, eat: 600, transport: 400, bills: 500, phone: 150, subs: 200, fun: 400, shop: 500, health: 200, gifts: 300, school: 300 };
  for (const c of state.categories) if (bud[c.id] != null) c.budget = bud[c.id];
  state.recurring.push(
    { id: 'dr1', amount: 2200, cat: 'rent', note: txt.rent, day: 3, start: L.shiftMonth(cur, -3), active: true },
    { id: 'dr2', amount: 90, cat: 'subs', note: 'Netflix', day: 12, start: L.shiftMonth(cur, -3), active: true },
    { id: 'dr3', amount: 120, cat: 'phone', note: txt.plan, day: 8, start: L.shiftMonth(cur, -3), active: true },
  );
  const pool = [
    ['food', 'Marjane', 80, 320], ['food', 'Hanout', 15, 60], ['eat', fr ? 'Café' : 'Coffee', 12, 30], ['eat', 'Tacos', 30, 60], ['eat', 'Pizza', 60, 130],
    ['transport', 'Taxi', 10, 40], ['transport', 'Tram', 6, 6], ['transport', txt.fuel, 100, 250], ['fun', txt.cinema, 50, 90], ['shop', 'Zara', 150, 450],
    ['health', txt.pharmacy, 25, 140], ['bills', txt.electricity, 180, 320], ['school', txt.printing, 10, 40], ['gifts', txt.gift, 100, 300],
  ];
  for (let m = -3; m <= 0; m++) {
    const ym = L.shiftMonth(cur, m);
    const last = ym === cur ? Number(t.slice(8)) : L.daysIn(ym);
    for (let d = 1; d <= last; d++) {
      const n = rnd() < 0.55 ? 1 : rnd() < 0.5 ? 2 : 0;
      for (let k = 0; k < n; k++) {
        const [cat, note, lo, hi] = pool[Math.floor(rnd() * pool.length)];
        state.expenses.push({ id: L.uid(), date: `${ym}-${L.pad(d)}`, amount: L.round2(lo + rnd() * (hi - lo)), cat, note });
      }
    }
  }
  state.settings.savingsTarget = 800;
  state.goals.push({ id: 'dg1', name: txt.laptop, target: 8000, saved: 0 }, { id: 'dg2', name: txt.trip, target: 3000, saved: 0 });
  for (let m = -3; m <= 0; m++) {
    const ym = L.shiftMonth(cur, m);
    const d1 = `${ym}-${L.pad(Math.min(5, ym === cur ? Number(t.slice(8)) : 5))}`;
    L.addSaving(state, { date: d1, amount: 500 + Math.round(rnd() * 200), goal: 'dg1', note: '' });
    if (m <= -1 || Number(t.slice(8)) >= 10) L.addSaving(state, { date: `${ym}-${L.pad(ym === cur ? Math.min(10, Number(t.slice(8))) : 10)}`, amount: 150 + Math.round(rnd() * 100), goal: 'dg2', note: '' });
  }
  L.applyAllRecurring(state, now);
  return state;
}
