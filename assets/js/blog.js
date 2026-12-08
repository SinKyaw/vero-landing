/*
 * /blog: switch tabs that filter the cards by topic, and "Show more" a screenful at a time.
 * The server renders every card and hides the tabs; without this script everything shows.
 * A tab can be linked to with its id as the hash, e.g. /blog#comparison.
 */
(() => {
  const tabsEl = document.querySelector('[data-blog-tabs]');
  const grid = document.querySelector('[data-blog-grid]');
  if (!tabsEl || !grid) return;

  const STEP = 12;
  const tabs = [...tabsEl.querySelectorAll('[data-topic-tab]')];
  const cards = [...grid.querySelectorAll('.post-card')];
  const more = document.querySelector('[data-blog-more]');
  const moreBtn = more && more.querySelector('button');

  let topic = 'all';
  let shown = STEP;

  const matches = () => cards.filter((c) => topic === 'all' || c.dataset.topic === topic);

  const render = () => {
    const list = matches();
    cards.forEach((c) => { c.hidden = true; });
    list.forEach((c, i) => { c.hidden = i >= shown; });
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.topicTab === topic)));
    if (more) more.hidden = list.length <= shown;
    // On narrow screens the track scrolls: keep the selected tab in view (sideways only).
    const on = tabs.find((t) => t.dataset.topicTab === topic);
    if (on && tabsEl.scrollWidth > tabsEl.clientWidth) {
      const a = tabsEl.getBoundingClientRect();
      const b = on.getBoundingClientRect();
      tabsEl.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
    }
  };

  const select = (id, { updateHash = true } = {}) => {
    if (!tabs.some((t) => t.dataset.topicTab === id)) id = 'all';
    topic = id;
    shown = STEP;
    render();
    if (updateHash) {
      const url = id === 'all' ? location.pathname + location.search : `#${id}`;
      history.replaceState(null, '', url);
    }
  };

  tabsEl.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-topic-tab]');
    if (tab) select(tab.dataset.topicTab);
  });

  // Arrow keys move between tabs, like a segmented control.
  tabsEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      const first = matches()[shown];
      shown += STEP;
      render();
      // Keep keyboard users in place: focus the first card that just appeared.
      if (first) first.focus({ preventScroll: true });
    });
  }

  tabsEl.hidden = false;
  select(decodeURIComponent(location.hash.slice(1)), { updateHash: false });
  window.addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (tabs.some((t) => t.dataset.topicTab === id)) select(id, { updateHash: false });
  });
})();
