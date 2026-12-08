/*
 * Full HTML pages for /blog and /blog/:slug. The shell (nav, footer, final CTA, download dialog)
 * is api/_lib/template.html, built from the old post.html. Keep its nav and footer in step
 * with the other pages, which each carry their own copy.
 */
import { readFileSync } from 'node:fs';
import { escapeHtml, renderPost } from './serialize.js';
import { TOPICS } from './guides.js';

export const SITE_URL = 'https://verofin.uk';
const DEFAULT_IMAGE = `${SITE_URL}/assets/og-default.png`;

const TEMPLATE = readFileSync(new URL('./template.html', import.meta.url), 'utf8');

const fill = ({ htmlClass = '', head, hero, content, bodyStart = '', scripts = '' }) =>
  TEMPLATE.replace('{{HTML_CLASS}}', htmlClass ? ` class="${htmlClass}"` : '')
    .replace('</head>', `${scripts}</head>`)
    .replace('<body>\n', `<body>\n${bodyStart}`)
    .replace('{{HEAD}}', head)
    .replace('{{HERO}}', hero)
    .replace('{{CONTENT}}', content);

/** JSON-LD inside <script>: `</` would end the tag early, so it's escaped. */
const jsonLd = (data) => `  <script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London', calendar: 'gregory' });

const absolute = (url) => (url && url.startsWith('/') ? `${SITE_URL}${url}` : url);

const headTags = ({ title, description, url, image, type = 'website', noindex = false, extra = [] }) =>
  [
    `  <title>${escapeHtml(title)}</title>`,
    `  <meta name="description" content="${escapeHtml(description)}" />`,
    '  <meta name="theme-color" content="#E7FDFB" />',
    noindex ? '  <meta name="robots" content="noindex, follow" />' : null,
    url ? `  <link rel="canonical" href="${escapeHtml(url)}" />` : null,
    `  <meta property="og:type" content="${type}" />`,
    '  <meta property="og:site_name" content="Vero" />',
    `  <meta property="og:title" content="${escapeHtml(title)}" />`,
    `  <meta property="og:description" content="${escapeHtml(description)}" />`,
    url ? `  <meta property="og:url" content="${escapeHtml(url)}" />` : null,
    `  <meta property="og:image" content="${escapeHtml(image || DEFAULT_IMAGE)}" />`,
    '  <meta name="twitter:card" content="summary_large_image" />',
    ...extra,
  ]
    .filter(Boolean)
    .join('\n');

const heroTitle = (text) =>
  `        <h1 class="h-display page-hero__title" id="page-title"><span class="line"><span class="line__in">${escapeHtml(text)}</span></span></h1>`;

/**
 * One card. A post from vero-admin, or (with `href`) a static guide from guides.js.
 * `topic` is the switch-tab id it belongs to on /blog.
 */
const card = (p, topic = '') => {
  const href = p.href || `/blog/${p.slug}`;
  const img = p.image ? { src: p.image.src, alt: '', width: p.image.width, height: p.image.height } : p.coverImageUrl ? { src: p.coverImageUrl, alt: p.coverImageAlt, width: p.coverWidth, height: p.coverHeight } : null;
  const media = img
    ? `<img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt)}"${img.width && img.height ? ` width="${img.width}" height="${img.height}"` : ''} loading="lazy" decoding="async" />`
    : '<img src="/assets/home/verdi-peek.webp" alt="" width="440" height="270" loading="lazy" />';
  const date = p.date || p.publishedAt;
  const meta = p.kind ? escapeHtml(p.kind) : `${p.readMinutes} min read`;
  return `<a class="post-card" href="${escapeHtml(href)}"${topic ? ` data-topic="${topic}"` : ''}>
  <span class="post-card__media${img && !p.image?.art ? '' : ' post-card__media--empty'}">${media}</span>
  <span class="post-card__body">
    <span class="post-card__date">${fmtDate(date)} · ${meta}</span>
    <span class="post-card__title">${escapeHtml(p.title)}</span>
    ${p.excerpt ? `<span class="post-card__excerpt">${escapeHtml(p.excerpt)}</span>` : ''}
  </span>
</a>`;
};

// ── /blog ────────────────────────────────────────────────────────────────
// Posts from vero-admin and the static guides (guides.js) in one grid, newest first, with
// switch tabs by topic. Everything is in the HTML; assets/js/blog.js filters it and shows it
// a screenful at a time. Without JS every card shows and the tabs stay hidden.

const slugify = (text) =>
  String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Which tab a post's category belongs to. Unknown categories make their own tab. */
const topicFor = (category, extra) => {
  if (!category) return '';
  const key = category.trim().toLowerCase();
  const known = TOPICS.find((t) => t.categories.includes(key));
  if (known) return known.id;
  const id = slugify(category);
  if (!id) return '';
  if (!TOPICS.some((t) => t.id === id) && !extra.has(id)) extra.set(id, category.trim());
  return id;
};

const tabs = (used, extra) => {
  const list = [
    ...TOPICS.filter((t) => used.has(t.id)).map((t) => ({ id: t.id, label: t.label })),
    ...[...extra].filter(([id]) => used.has(id)).map(([id, label]) => ({ id, label })),
  ];
  if (!list.length) return '';
  const button = (id, label, pressed) =>
    `<button class="blog-tabs__tab" type="button" data-topic-tab="${id}" aria-pressed="${pressed}">${escapeHtml(label)}</button>`;
  return `        <div class="blog-tabs" role="group" aria-label="Filter by topic" data-blog-tabs hidden>
          ${[button('all', 'All', true), ...list.map((t) => button(t.id, t.label, false))].join('\n          ')}
        </div>`;
};

export const indexPage = (posts, { guides = [] } = {}) => {
  const url = `${SITE_URL}/blog`;
  const title = 'Blog: Budgeting Guides, App Comparisons and Stories – Vero';
  const description = 'Plain-English budgeting guides, fair app comparisons, money habits and product news, from the Vero team.';

  const extra = new Map();
  const items = [
    ...posts.map((p) => ({ p, topic: topicFor(p.category, extra), at: p.publishedAt })),
    ...guides.map((g) => ({ p: g, topic: g.topic, at: g.date })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));
  const used = new Set(items.map((i) => i.topic).filter(Boolean));

  const content = items.length
    ? `        <div class="blog-grid" data-blog-grid>\n${items.map((i) => card(i.p, i.topic)).join('\n')}\n        </div>
        <div class="blog-more" data-blog-more hidden><button class="app-btn app-btn--white" type="button"><span class="app-btn__face"><span class="app-btn__surface">Show more</span></span></button></div>`
    : `        <div class="blog-grid"><div class="blog-state"><img src="/assets/home/verdi-peek.webp" alt="" width="440" height="270" /><h2>Stories are on the way</h2><p>Check back soon.</p></div></div>`;

  return fill({
    htmlClass: 'is-blog-index',
    head: headTags({
      title,
      description,
      url,
      extra: [
        jsonLd({
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'The Vero blog',
          url,
          description,
          inLanguage: 'en-GB',
          publisher: { '@type': 'Organization', name: 'Vero', url: `${SITE_URL}/` },
        }),
        jsonLd({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: url },
          ],
        }),
      ],
    }),
    scripts: '  <script src="/assets/js/blog.js" defer></script>\n',
    hero: [
      '        <span class="eyebrow" data-page-in>Blog</span>',
      `        <h1 class="h-display page-hero__title" id="page-title"><span class="line"><span class="line__in">Money guides,</span></span><span class="line"><span class="line__in"><span class="marker">no jargon</span></span></span></h1>`,
      '        <p class="lede" data-page-in>Budgeting guides, fair app comparisons and life with Verdi.</p>',
      tabs(used, extra),
    ]
      .filter(Boolean)
      .join('\n'),
    content,
  });
};

// ── /blog/:slug ──────────────────────────────────────────────────────────

export const postPage = (post) => {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const image = absolute(post.coverImageUrl) || DEFAULT_IMAGE;

  const posting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription,
    image: [image],
    datePublished: post.publishedAt,
    dateModified: post.modifiedAt,
    author: { '@type': 'Person', name: post.authorName, ...(post.authorUrl ? { url: post.authorUrl } : {}) },
    publisher: { '@type': 'Organization', name: 'Vero', url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/logo-primary.png` } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(post.category ? { articleSection: post.category } : {}),
    ...(post.tags?.length ? { keywords: post.tags.join(', ') } : {}),
  };
  // "Vero team" is an organisation, not a person: say so, so Google doesn't read it as a name.
  if (/team$/i.test(post.authorName)) posting.author['@type'] = 'Organization';

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: url },
    ],
  };

  const byline = [
    `By <b>${post.authorUrl ? `<a href="${escapeHtml(post.authorUrl)}">${escapeHtml(post.authorName)}</a>` : escapeHtml(post.authorName)}</b>`,
    `<time datetime="${escapeHtml(post.publishedAt)}">${fmtDate(post.publishedAt)}</time>`,
    `${post.readMinutes} min read`,
  ].join('<span class="byline__dot" aria-hidden="true">•</span>');

  const cover = post.coverImageUrl
    ? `<figure class="post__cover"><img src="${escapeHtml(post.coverImageUrl)}" alt="${escapeHtml(post.coverImageAlt)}"${post.coverWidth && post.coverHeight ? ` width="${post.coverWidth}" height="${post.coverHeight}"` : ''} fetchpriority="high" decoding="async" /></figure>`
    : '';

  const related = post.related?.length
    ? `        <aside class="post-related" aria-labelledby="related-title">
          <h2 class="post-related__title" id="related-title">Keep reading</h2>
          <div class="blog-grid">\n${post.related.map((p) => card(p)).join('\n')}\n          </div>
        </aside>`
    : '';

  const body = renderPost(post.content);
  // Built from the post's own H2/H3s, so editors never maintain an index by hand. Shown on
  // wide screens only (CSS); with fewer than two headings there's nothing to navigate.
  const toc =
    body.toc.length >= 2
      ? `<nav class="legal__toc" aria-label="On this page">
            <p class="legal__toc-h">On this page</p>
            <ol data-post-toc>
${body.toc.map((h) => `              <li${h.level === 3 ? ' class="is-sub"' : ''}><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`).join('\n')}
            </ol>
          </nav>`
      : '';

  return fill({
    // is-post: the shared hero/back-link styling; is-article: the left-aligned reading layout.
    htmlClass: 'is-post is-article',
    head: headTags({
      title: post.seoTitle || post.title,
      description: post.metaDescription,
      url,
      image,
      type: 'article',
      noindex: post.noindex,
      extra: [
        `  <meta property="article:published_time" content="${escapeHtml(post.publishedAt)}" />`,
        `  <meta property="article:modified_time" content="${escapeHtml(post.modifiedAt)}" />`,
        jsonLd(posting),
        jsonLd(breadcrumbs),
      ],
    }),
    scripts: '  <script src="/assets/js/post.js" defer></script>\n',
    bodyStart: '  <div class="read-progress" aria-hidden="true"><span data-read-progress></span></div>\n',
    hero: [
      '        <a class="back-link" href="/blog" data-post-only><svg aria-hidden="true"><use href="#i-back" /></svg>All stories</a>',
      post.category ? `        <span class="eyebrow" data-page-in>${escapeHtml(post.category)}</span>` : '',
      heroTitle(post.title),
      `        <p class="byline" data-post-only>${byline}</p>`,
      '        <hr class="post-divider" />',
    ]
      .filter(Boolean)
      .join('\n'),
    content: `        <div class="post-layout">
          <article class="prose post" data-post-body>\n${cover}\n${body.html}\n          </article>
          <aside class="post-toc">${toc}</aside>
        </div>\n${related}`,
  });
};

// ── errors ───────────────────────────────────────────────────────────────

const messagePage = ({ title, heading, text }) =>
  fill({
    htmlClass: 'is-post',
    head: headTags({ title, description: text, noindex: true }),
    hero: [
      '        <a class="back-link" href="/blog" data-post-only><svg aria-hidden="true"><use href="#i-back" /></svg>All stories</a>',
      heroTitle(heading),
    ].join('\n'),
    content: `        <div class="blog-state"><img src="/assets/home/verdi-peek.webp" alt="" width="440" height="270" /><p>${escapeHtml(text)}</p><a class="app-btn" href="/blog"><span class="app-btn__face"><span class="app-btn__surface">See all stories</span></span></a></div>`,
  });

export const notFoundPage = () =>
  messagePage({ title: 'Story not found – Vero', heading: 'We couldn’t find that story', text: 'It may have moved, or the link has a typo.' });

export const errorPage = () =>
  messagePage({ title: 'Blog – Vero', heading: 'The blog is taking a breather', text: 'Please try again in a minute.' });
