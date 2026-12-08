/*
 * The static guides and comparisons (plain HTML pages in this repo), listed on /blog next to
 * the posts from vero-admin. /blog is their hub: add a new guide or /vs/ page here, as well
 * as to `STATIC_PATHS` in api/sitemap.js and to llms.txt.
 *
 * `topic` is a TOPICS id below. `date` is the page's JSON-LD datePublished.
 */

/**
 * The switch tabs on /blog, in order. "All" comes first and isn't listed. A post's category
 * (set in vero-admin) joins a tab when it matches one of `categories` (case-insensitive).
 * A category that matches none gets a tab of its own, after these; a post with no category
 * shows under "All" only. Tabs with nothing in them are left out.
 */
export const TOPICS = [
  { id: 'budgeting', label: 'Budgeting', categories: ['budgeting'] },
  { id: 'comparison', label: 'Comparison', categories: ['budgeting apps', 'comparison', 'comparisons'] },
  { id: 'using-vero', label: 'Using Vero', categories: ['using vero'] },
  { id: 'financial-goals', label: 'Financial goals', categories: ['financial goals'] },
];

const cover = (name) => ({ src: `/assets/covers/${name}.webp`, width: 1200, height: 630 });

export const GUIDES = [
  {
    href: '/how-to-budget-on-your-first-salary',
    kind: 'Guide',
    topic: 'budgeting',
    date: '2026-11-24',
    title: 'How to budget on your first salary',
    excerpt: 'Read your payslip, set up payday to payday, and know what’s safe to spend each day.',
    image: cover('how-to-budget-on-your-first-salary'),
  },
  {
    href: '/how-to-budget-with-monzo-pots',
    kind: 'Guide',
    topic: 'budgeting',
    date: '2026-11-24',
    title: 'How to budget with Monzo Pots',
    excerpt: 'A simple Pots setup for bills, savings and spending, what’s free, and what Pots don’t do.',
    image: { src: '/assets/home/verdi-goals.webp', width: 520, height: 438, art: true },
  },
  {
    href: '/best-budgeting-apps-without-open-banking',
    kind: 'Round-up',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'The best budgeting apps without open banking',
    excerpt: 'Six ways to budget in the UK without sharing your bank login, compared on price and effort.',
    image: cover('best-budgeting-apps-without-open-banking'),
  },
  {
    href: '/is-open-banking-safe',
    kind: 'Explainer',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Is open banking safe for budgeting apps?',
    excerpt: 'What an app can and can’t see, how the rules protect you, and how to switch access off.',
    image: cover('is-open-banking-safe'),
  },
  {
    href: '/gamified-budgeting-apps',
    kind: 'Explainer',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Gamified budgeting apps: do they actually work?',
    excerpt: 'Streaks, points and rewards can help a habit stick. Here’s how to spot the ones that help.',
    image: cover('gamified-budgeting-apps'),
  },
  {
    href: '/vs/cleo',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Cleo alternative: Vero vs Cleo',
    excerpt: 'Cleo reads your bank feed and chats about it. Vero builds the habit without a bank login.',
    image: cover('vs-cleo'),
  },
  {
    href: '/vs/emma',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Emma alternative: Vero vs Emma',
    excerpt: 'An automatic overview of every account, or a daily habit with no open banking.',
    image: cover('vs-emma'),
  },
  {
    href: '/vs/ynab',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'YNAB alternatives in the UK',
    excerpt: 'YNAB’s zero-based method against Vero’s lighter plans, plus other UK options, priced in pounds.',
    image: cover('vs-ynab'),
  },
  {
    href: '/vs/goodbudget',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Goodbudget alternative: Vero vs Goodbudget',
    excerpt: 'Envelope budgeting you type in by hand, or a quicker daily habit priced in pounds.',
    image: cover('vs-goodbudget'),
  },
  {
    href: '/vs/snoop',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Snoop alternative: Vero vs Snoop',
    excerpt: 'Snoop hunts for savings on your bills. Vero works on the spending you choose each day.',
    image: cover('vs-snoop'),
  },
  {
    href: '/vs/fortune-city',
    kind: 'Alternative',
    topic: 'comparison',
    date: '2026-11-24',
    title: 'Fortune City alternative: Vero vs Fortune City',
    excerpt: 'Two gamified money apps. One rewards you inside a city game, one with real discounts.',
    image: cover('vs-fortune-city'),
  },
];
