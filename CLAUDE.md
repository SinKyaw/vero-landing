# vero-landing (verofin.uk)

Marketing site for Vero. **Plain static HTML/CSS, not Next.js, no build step.** Hosted on Vercel
with `cleanUrls` (`about-us.html` → `/about-us`). The README has the full file map; read it before
large changes. Workspace rules: `../CLAUDE.md`.

## Running

- Static pages only: `npx serve -l 8000`.
- Blog + sitemap + middleware: `npx vercel dev --listen 3200` with `VERO_API_BASE_URL` set to a
  backend origin **including `/api`** (local backend: `http://localhost:8080/api`).
- `npm run lint` (stylelint + htmlhint), `npm run format` (prettier).
- Check that the port is free first; the user may already be running one.

## How the site is built

- **Styles:** `assets/css/vero-ui.css` (design tokens, AppButton) → `site.css` (nav, footer,
  dialogs) → per-page CSS (`home.css`, `pages.css`, `guides.css`, …). `style.css` is legacy, used
  only by `affiliate-v1.html`. Reuse tokens; don't hard-code colours.
- **JS:** `assets/js/site.js` is shared. Home motion uses GSAP + Lenis from a CDN; every page must work
  without them and respect `prefers-reduced-motion`.
- **Nav and footer are copied into every HTML file**, plus `api/_lib/template.html` (the blog
  shell). A nav/footer change means editing all of them. Grep to find each copy.
- **Blog** (`/blog`, `/blog/:slug`, `/sitemap.xml`) = Vercel functions in `api/` that fetch the
  vero-backend public blog API and return full HTML. `/blog` is also the guides hub (`/guides`
  301s there): it merges the posts with the static guides in `api/_lib/guides.js` and shows switch
  tabs by topic (`TOPICS` there maps a post's category to a tab; `assets/js/blog.js` filters). Posts are written in vero-admin, not here.
  A new editor block needs a renderer in `api/_lib/serialize.js`, or it renders as plain text.
  Keep the `{{HEAD}}`/`{{HERO}}` placeholders in `template.html`. A merge once replaced them with
  static markup and broke every post's title and canonical.
- `middleware.js` serves Markdown for `/` to agents asking for `text/markdown` (`api/markdown.js`
  ← `content/md/index.md`).
- `terms`, `privacy-policy` and `verdi-companion` hide the nav/footer inside the app web view (or with
  `?embed=app`). Don't break that.

## SEO checklist for a new or renamed page

1. Unique `<title>`, meta description, canonical (`https://verofin.uk/<clean-path>`, apex, no
   `.html`), og/twitter tags, JSON-LD where the siblings have it.
2. Add it to `STATIC_PATHS` in `api/sitemap.js`, to `llms.txt`, and to its hub (`/blog` via
   `GUIDES` in `api/_lib/guides.js`, `/compare`, `/budget-management`).
3. Internal links use clean URLs (`/about-us`, never `about-us.html`).
4. Competitor prices or features: link a source and show a "checked on" date. When re-checking,
   update both the visible date and `dateModified` in the JSON-LD.
5. Images: webp, with an explicit width/height and alt text.

## Content rules

- **`/budget-management` pages are the canonical explanation of Budget Management.** Keep the
  one storyline (Mia) and its shared numbers consistent across pages. Safe to spend is money with
  no job yet, minus bills still due that their own pocket can't cover. It is **not** a daily
  allowance. Illustrations are rendered from `../blogs/assets/_src-budget-management/` (`render.sh`);
  edit the source there, don't hand-edit the output images.
- Vero needs **no open banking / no bank login**. Never imply it connects to a bank.
- Pricing and tiers must match the app (Free / Plus £4.99 a month). Check `plans.html` and
  `llms.txt` together.
- UK English and Gregorian dates. Short, plain copy; no explaining paragraphs.
- Motion: eased only, play once on scroll-in, never loop, never bounce.

## Deploying

Hosted on the Vercel project `vero-landing`. Don't push or deploy unless the user asks. `www` 308-redirects to
the apex (in `vercel.json`); keep canonicals on the apex.
