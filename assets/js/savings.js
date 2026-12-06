/* Vero savings figures — the ONE place the "Save £1,728* a year" number comes from.

   Rates: simple averages across partner brands, from SpendStream's rate card
   dated 18 Nov 2026, after the payment fee (1.5% card, 0.5% bank). Plus users get
   90% of the net commission, Free users 40%. Percent back to the user.

   The site's headline figure = DEFAULTS run through compute(). Every element with
   [data-savings="…"] is filled from here on load, so the hero, the Why card, the FAQ,
   the calculator and the footnote can't drift apart. The static HTML (and the FAQ
   JSON-LD, content/md/index.md) carry the same numbers for no-JS readers and search:
   if you change a rate or a default, run `npm run check:savings`; it fails until
   every copy matches. */
(function (root) {
  'use strict';

  const RATES = {
    groceries: { free: { card: 0.5875, bank: 0.9875 }, plus: { card: 1.3219, bank: 2.2219 } },
    eatingOut: { free: { card: 3.4462, bank: 3.8462 }, plus: { card: 7.7538, bank: 8.6538 } },
  };

  // 52-week challenge: £1 in week 1, £2 in week 2 … £52 in week 52 (your own money)
  const CHALLENGE = (52 * 53) / 2; // 1378

  const PLUS_PRICE = 4.99;

  const DEFAULTS = { plan: 'plus', pay: 'bank', groceries: 50, eatingOut: 65, challenge: true };

  const LIMITS = { groceries: { min: 0, max: 250, step: 5 }, eatingOut: { min: 0, max: 150, step: 5 } };

  function compute(input) {
    const v = Object.assign({}, DEFAULTS, input);
    const groceries = (v.groceries * 52 * RATES.groceries[v.plan][v.pay]) / 100;
    const eatingOut = (v.eatingOut * 52 * RATES.eatingOut[v.plan][v.pay]) / 100;
    const challenge = v.challenge ? CHALLENGE : 0;
    return { groceries, eatingOut, rewards: groceries + eatingOut, challenge, total: groceries + eatingOut + challenge };
  }

  const gbp = (n) => '£' + Math.round(n).toLocaleString('en-GB');
  const gbpPence = (n) => '£' + n.toFixed(2);

  const api = { RATES, CHALLENGE, PLUS_PRICE, DEFAULTS, LIMITS, compute, gbp, gbpPence };

  // Strings the static HTML must contain, used by scripts/check-savings.mjs
  api.headline = () => {
    const r = compute(DEFAULTS);
    return {
      total: gbp(r.total),
      rewards: gbp(r.rewards),
      challenge: gbp(CHALLENGE),
      groceriesWeekly: gbp(DEFAULTS.groceries),
      eatingOutWeekly: gbp(DEFAULTS.eatingOut),
      plusPrice: gbpPence(PLUS_PRICE),
    };
  };

  root.veroSavings = api;

  if (typeof document === 'undefined') return;

  const fill = () => {
    const h = api.headline();
    document.querySelectorAll('[data-savings]').forEach((el) => {
      const key = el.dataset.savings;
      if (key in h) el.textContent = h[key];
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})(typeof window !== 'undefined' ? window : globalThis);
