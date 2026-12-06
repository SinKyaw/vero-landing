// Fails if any static copy of the savings figures has drifted from assets/js/savings.js.
// Run after changing a rate or a calculator default: npm run check:savings
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ctx = {};
vm.runInNewContext(read('assets/js/savings.js'), { globalThis: ctx });
const S = ctx.veroSavings;
const h = S.headline();
const r = S.compute(S.DEFAULTS);
const errors = [];

const html = read('index.html');
const aboutMd = read('content/md/index.md');

// 1. Every [data-savings] fallback in the HTML
for (const m of html.matchAll(/data-savings="(\w+)">([^<]*)</g)) {
  if (h[m[1]] !== m[2]) errors.push(`index.html data-savings="${m[1]}" says ${m[2]}, expected ${h[m[1]]}`);
}

// 2. Calculator's static outputs and input defaults
const outs = { total: S.gbp(r.total), groceries: S.gbp(r.groceries), eatingOut: S.gbp(r.eatingOut), challenge: S.gbp(r.challenge) };
for (const [k, v] of Object.entries(outs)) {
  const m = html.match(new RegExp(`data-calc-out="${k}">([^<]*)<`));
  if (!m || m[1] !== v) errors.push(`calculator ${k} says ${m && m[1]}, expected ${v}`);
}
for (const k of ['groceries', 'eatingOut']) {
  const m = html.match(new RegExp(`name="${k}"[^>]*value="(\\d+)"`));
  if (!m || +m[1] !== S.DEFAULTS[k]) errors.push(`calculator ${k} slider value ${m && m[1]}, expected ${S.DEFAULTS[k]}`);
}
const tagline = html.match(/data-calc-out="tagline">([^<]*)</)[1].replace(/\s+/g, ' ');
if (!tagline.includes(h.challenge) || !tagline.includes(h.rewards)) errors.push(`calculator tagline "${tagline}" doesn't match ${h.challenge} / ${h.rewards}`);

// 3. FAQ JSON-LD and the Markdown mirror
const ld = html.match(/"name": "Can Vero help me save money\?".*?"text": "([^"]*)"/);
for (const [label, text] of [['FAQ JSON-LD', ld && ld[1]], ['content/md/index.md', aboutMd]]) {
  for (const k of ['total', 'rewards', 'challenge']) {
    if (!text || !text.includes(h[k])) errors.push(`${label} is missing ${h[k]} (${k})`);
  }
}

if (errors.length) {
  console.error(`Savings figures out of step with assets/js/savings.js (total ${h.total}):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Savings figures OK: ${h.total} = ${h.challenge} challenge + ${h.rewards} rewards`);
