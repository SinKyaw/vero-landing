// GET /blog (rewritten here by vercel.json). The blog and the guides hub in one page: live posts
// from vero-backend plus the static guides in guides.js, newest first, with switch tabs by topic.
// If the backend is down the guides still show, so the page never goes blank.
import { getJson } from './_lib/api.js';
import { GUIDES } from './_lib/guides.js';
import { indexPage } from './_lib/layout.js';

const CACHE_OK = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400';
const CACHE_MISS = 'public, max-age=0, s-maxage=60';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  // Everything is on one page now; the old /blog?page=N URLs go to /blog.
  if (req.query.page !== undefined) {
    res.setHeader('Cache-Control', CACHE_OK);
    res.setHeader('Location', '/blog');
    return res.status(301).end();
  }

  let posts = [];
  let ok = true;
  try {
    posts = (await getJson('/blog/posts')) || [];
  } catch (err) {
    console.error('blog-index: posts unavailable, showing guides only', err?.message || err);
    ok = false;
  }
  res.setHeader('Cache-Control', ok ? CACHE_OK : CACHE_MISS);
  return res.status(200).send(indexPage(posts, { guides: GUIDES }));
}
