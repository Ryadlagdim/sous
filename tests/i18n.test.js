import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T, MONTHS, MONTHS_SHORT, LANGS, detectLang, resolveLang } from '../src/i18n.js';

const KEYS = Object.keys(T.fr);

test('fr and en have exactly the same keys', () => {
  assert.deepEqual([...KEYS].sort(), [...Object.keys(T.en)].sort());
  assert.ok(KEYS.length > 150, `only ${KEYS.length} keys`);
});

test('no empty translation, same shape in both languages', () => {
  for (const k of KEYS) {
    for (const l of LANGS) {
      const v = T[l][k];
      assert.equal(typeof v, typeof T.fr[k], `${l}:${k} has a different type`);
      if (typeof v === 'string') assert.ok(v.trim().length > 0, `${l}:${k} is empty`);
      else assert.equal(typeof v, 'function', `${l}:${k}`);
    }
  }
});

test('every key used in the UI exists in both languages', () => {
  const src = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const used = new Set([...src.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  assert.ok(used.size > 120, `only ${used.size} keys used`);
  for (const k of used) {
    assert.ok(k in T.fr, `missing fr:${k}`);
    assert.ok(k in T.en, `missing en:${k}`);
  }
});

test('insight templates exist for every insight kind', () => {
  const kinds = ['top', 'left', 'over_income', 'safe', 'pace', 'over_budget', 'near_budget', 'up', 'down', 'peak', 'fixed'];
  for (const k of kinds) for (const l of LANGS) assert.equal(typeof T[l][`i_${k}`], 'function', `${l}:i_${k}`);
});

test('templates and counters render in both languages', () => {
  const p = { cat: 'Courses', amount: '10 MAD', pct: 5, rate: 40, days: 3, day: 4, over: '5 MAD', left: '5 MAD', diff: '5 MAD', projected: '9 MAD', income: '10 MAD' };
  for (const l of LANGS) {
    for (const k of ['i_top', 'i_left', 'i_over_income', 'i_safe', 'i_pace', 'i_over_budget', 'i_near_budget', 'i_up', 'i_down', 'i_peak', 'i_fixed']) {
      const out = T[l][k](p);
      assert.ok(typeof out === 'string' && out.length > 0, `${l}:${k}`);
      assert.ok(!out.includes('undefined'), `${l}:${k} -> ${out}`);
    }
    assert.ok(T[l].monthsCount(1).includes('1'));
    assert.ok(T[l].monthsCount(4).includes('4'));
    assert.ok(T[l].alertWarn('Courses').includes('Courses'));
  }
  assert.match(T.en.monthsCount(1), /\bmonth\b/);
  assert.match(T.en.monthsCount(3), /\bmonths\b/);
  assert.match(T.fr.monthsCount(3), /\bmois\b/);
});

test('month names are complete in both languages', () => {
  for (const l of LANGS) {
    assert.equal(MONTHS[l].length, 12);
    assert.equal(new Set(MONTHS[l]).size, 12);
    for (const m of MONTHS[l]) assert.ok(m.length >= 3);
  }
});

test('detectLang follows the browser list, French when unsure', () => {
  assert.equal(detectLang(['fr-FR']), 'fr');
  assert.equal(detectLang(['fr-CA', 'en-US']), 'fr');
  assert.equal(detectLang(['en-US']), 'en');
  assert.equal(detectLang(['en-GB', 'fr-FR']), 'en');
  assert.equal(detectLang(['de-DE', 'en-US']), 'en');
  assert.equal(detectLang(['de-DE', 'es-ES']), 'fr'); // nothing we speak: French
  assert.equal(detectLang(['']), 'fr');
  assert.equal(detectLang([]), 'fr');
  assert.equal(detectLang(undefined), 'fr');
  assert.equal(detectLang(null), 'fr');
  assert.equal(detectLang('fr'), 'fr');
  assert.equal(detectLang('EN-us'), 'en');
});

test('resolveLang: a saved choice wins over the browser', () => {
  assert.equal(resolveLang('en', ['fr-FR']), 'en');
  assert.equal(resolveLang('fr', ['en-US']), 'fr');
  assert.equal(resolveLang(null, ['en-US']), 'en');
  assert.equal(resolveLang(undefined, ['fr-FR']), 'fr');
  assert.equal(resolveLang('de', ['en-US']), 'en');
  assert.equal(resolveLang('', []), 'fr');
});

test('short month names are complete and really short', () => {
  for (const l of LANGS) {
    assert.equal(MONTHS_SHORT[l].length, 12);
    assert.equal(new Set(MONTHS_SHORT[l]).size, 12);
    for (const m of MONTHS_SHORT[l]) assert.ok(m.length >= 3 && m.length <= 4, `${l}:${m}`);
  }
  assert.equal(MONTHS_SHORT.fr[6], 'juil');
  assert.equal(MONTHS_SHORT.fr[9], 'oct');
});

test('labels that carry a count read correctly for 1 and for many', () => {
  for (const l of LANGS) {
    assert.notEqual(T[l].streakLog(1), T[l].streakLog(3), `${l}:streakLog`);
    assert.notEqual(T[l].streakUnder(1), T[l].streakUnder(3), `${l}:streakUnder`);
    assert.notEqual(T[l].receiptCount(1), T[l].receiptCount(2), `${l}:receiptCount`);
  }
  assert.match(T.fr.streakLog(1), /^jour /);
  assert.match(T.fr.streakLog(2), /^jours /);
  assert.match(T.en.receiptCount(1), /^receipt$/);
  assert.match(T.en.receiptCount(5), /^receipts$/);
  // the "safe per day" sentence must not say "the 1 days left"
  assert.doesNotMatch(T.en.i_safe({ amount: '10', days: 1 }), /\b1 day/);
  assert.doesNotMatch(T.fr.i_safe({ amount: '10', days: 1 }), /\b1 jours/);
  assert.match(T.en.i_safe({ amount: '10', days: 5 }), /5 days left/);
  assert.match(T.fr.i_safe({ amount: '10', days: 5 }), /5 jours restants/);
});
