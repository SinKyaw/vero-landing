/* Vero home — "4 steps" live demos.
   One action each, about five seconds. Nothing leaves the page: no requests, no storage.
   Pointer events only (no hover), so touch and mouse behave the same. */
(() => {
  'use strict';

  const doc = document;
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';
  const T = (ms) => (reduceMotion ? 0 : ms);
  const STALE = Symbol('stale');

  /* ── Shared token balance (step 3 earns, step 4 spends) ── */
  const STARTER = 20;
  const TRIP_COST = 20;
  const CLAIM = 10;
  const gbp = (n) => `£${n.toFixed(2)}`;

  const countTo = (el, from, to, ms, fmt = (n) => String(Math.round(n))) => {
    if (!el) return;
    if (reduceMotion || !ms || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms);
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const tokens = {
    value: STARTER,
    set(next, ms = 500) {
      const from = this.value;
      this.value = next;
      $$('[data-tokens]').forEach((el) => countTo(el, from, next, ms));
    },
  };

  /* ── One demo stage: prompt, "start again", cancellable waits ── */
  const stage = (root) => {
    const prompt = $('[data-demo-prompt]', root);
    const text = $('[data-text]', prompt);
    const again = $('[data-demo-reset]', root);
    const d = {
      root,
      gen: 0,
      say(msg, done = false) {
        text.textContent = msg;
        prompt.classList.toggle('is-done', done);
      },
      showAgain(on) { if (again) again.hidden = !on; },
      // Resolves after ms, or rejects with STALE if the demo was reset meanwhile
      wait(ms) {
        const g = d.gen;
        return new Promise((resolve, reject) => {
          setTimeout(() => (g === d.gen ? resolve() : reject(STALE)), T(ms));
        });
      },
      onReset(fn) {
        if (!again) return;
        again.addEventListener('click', () => {
          d.gen += 1;
          fn();
          d.showAgain(false);
          // Keep keyboard focus inside the demo once the button hides
          const first = $('button:not([hidden]):not([disabled])', root);
          if (first) first.focus({ preventScroll: true });
        });
      },
    };
    return d;
  };
  const quiet = (err) => { if (err !== STALE) throw err; };

  /* Press-and-drag, or a plain tap. Keyboard activation arrives as a click with detail 0. */
  const bindDrag = (el, { start, move, end, tap }) => {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const sx = e.clientX;
      const sy = e.clientY;
      let dragging = false;
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* element may be gone */ }
      const onMove = (ev) => {
        if (!dragging && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { dragging = true; start(ev); }
        if (dragging) move(ev);
      };
      const done = (ev) => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', done);
        el.removeEventListener('pointercancel', done);
        if (dragging) end(ev, ev.type === 'pointercancel');
        else if (ev.type === 'pointerup' && tap) tap();
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', done);
      el.addEventListener('pointercancel', done);
    });
    if (tap) el.addEventListener('click', (e) => { if (e.detail === 0) tap(); });
  };

  /* ── Step 1: decorate the wallet ── */
  const walletDemo = (root) => {
    const d = stage(root);
    const face = $('[data-wallet-face]', root);
    const art = $('.wd__art', root);
    const layer = $('[data-stuck]', root);
    const swatches = $$('.wd__swatch', root);
    const buttons = $$('[data-sticker]', root);
    // Free spots for a tapped sticker, as fractions of the pouch, clear of the amount
    const SPOTS = [[0.84, 0.3], [0.14, 0.74], [0.86, 0.75], [0.36, 0.9], [0.64, 0.9], [0.1, 0.52]];
    const placed = new Map(); // button → img on the wallet
    let coloured = false;

    const sizeOf = (btn) => (art.getBoundingClientRect().width * Number(btn.dataset.size)) / 100;
    const rotOf = (btn) => parseFloat(btn.style.getPropertyValue('--rot')) || 0;
    const srcOf = (btn) => $('img', btn).currentSrc || $('img', btn).src;
    const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

    const refresh = () => {
      if (!placed.size) d.say('Drag a sticker onto your wallet');
      else if (!coloured) d.say('Now pick a colour');
      else d.say('All yours', true);
      d.showAgain(placed.size > 0 || coloured);
    };

    const ghost = (btn, width) => {
      const g = new Image();
      g.src = srcOf(btn);
      g.alt = '';
      g.className = 'sticker-ghost';
      g.style.width = `${width}px`;
      doc.body.appendChild(g);
      return g;
    };
    const tf = (p, rot) => `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${rot}deg)`;
    const fly = (g, from, to, rot, ms = 420) => g.animate(
      [{ transform: tf(from, rot) }, { transform: tf(to, rot) }],
      { duration: T(ms), easing: EASE, fill: 'forwards' },
    ).finished;

    const putOn = (btn, fx, fy) => {
      let img = placed.get(btn);
      if (!img) {
        img = new Image();
        img.src = srcOf(btn);
        img.alt = '';
        img.className = 'wd__placed';
        img.draggable = false;
        img.style.setProperty('--sw', `${btn.dataset.size}cqw`);
        img.style.setProperty('--rot', `${rotOf(btn) * 1.4}deg`);
        layer.appendChild(img);
        placed.set(btn, img);
        bindPlaced(btn, img);
      }
      img.style.left = `${fx * 100}%`;
      img.style.top = `${fy * 100}%`;
      img.classList.remove('is-lifted');
      btn.classList.remove('is-lifted');
      btn.classList.add('is-used');
      btn.setAttribute('aria-disabled', 'true');
      refresh();
    };

    const takeOff = (btn) => {
      const img = placed.get(btn);
      if (img) img.remove();
      placed.delete(btn);
      btn.classList.remove('is-used', 'is-lifted');
      btn.removeAttribute('aria-disabled');
      refresh();
    };

    // Where a drop lands on the pouch, or null when it misses
    const dropAt = (x, y) => {
      const r = face.getBoundingClientRect();
      const pad = 14;
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return null;
      const clamp = (v) => Math.min(0.94, Math.max(0.06, v));
      return { fx: clamp((x - r.left) / r.width), fy: clamp((y - r.top) / r.height) };
    };

    const freeSpot = () => {
      // The Vero logo counts as taken, so a tapped sticker never lands on it
      const taken = [[0.15, 0.31], ...Array.from(placed.values()).map((img) => [parseFloat(img.style.left) / 100, parseFloat(img.style.top) / 100])];
      let best = SPOTS[0];
      let bestGap = -1;
      SPOTS.forEach((s) => {
        const gap = Math.min(...taken.map((t) => Math.hypot(t[0] - s[0], t[1] - s[1])));
        if (gap > bestGap) { bestGap = gap; best = s; }
      });
      return best;
    };

    const dragFrom = (btn, origin) => {
      let g = null;
      const rot = rotOf(btn) * 1.4;
      return {
        start(e) {
          g = ghost(btn, sizeOf(btn));
          g.style.transform = tf({ x: e.clientX, y: e.clientY }, rot);
          origin.lift();
        },
        move(e) { g.style.transform = tf({ x: e.clientX, y: e.clientY }, rot); },
        async end(e, cancelled) {
          const at = cancelled ? null : dropAt(e.clientX, e.clientY);
          if (at) {
            g.remove();
            putOn(btn, at.fx, at.fy);
            return;
          }
          await fly(g, { x: e.clientX, y: e.clientY }, origin.home(), rot, 300);
          g.remove();
          origin.miss();
        },
      };
    };

    const bindPlaced = (btn, img) => {
      const origin = {
        lift: () => img.classList.add('is-lifted'),
        home: () => centre(btn.getBoundingClientRect()),
        miss: () => takeOff(btn), // dropped off the wallet: back to the sheet
      };
      bindDrag(img, dragFrom(btn, origin));
    };

    buttons.forEach((btn) => {
      const origin = {
        lift: () => btn.classList.add('is-lifted'),
        home: () => centre(btn.getBoundingClientRect()),
        miss: () => btn.classList.remove('is-lifted'),
      };
      const drag = dragFrom(btn, origin);
      bindDrag(btn, {
        start: (e) => { if (!placed.has(btn)) drag.start(e); },
        move: (e) => { if (!placed.has(btn)) drag.move(e); },
        end: (e, c) => { if (!placed.has(btn)) drag.end(e, c); },
        // A tap sticks it on a free spot
        tap: async () => {
          if (placed.has(btn)) return;
          const [fx, fy] = freeSpot();
          const r = face.getBoundingClientRect();
          const to = { x: r.left + fx * r.width, y: r.top + fy * r.height };
          const rot = rotOf(btn) * 1.4;
          const g = ghost(btn, sizeOf(btn));
          btn.classList.add('is-lifted');
          await fly(g, centre(btn.getBoundingClientRect()), to, rot);
          g.remove();
          putOn(btn, fx, fy);
        },
      });
    });

    swatches.forEach((sw) => {
      sw.addEventListener('click', () => {
        swatches.forEach((s) => s.setAttribute('aria-checked', String(s === sw)));
        face.style.setProperty('--wc', sw.style.getPropertyValue('--c'));
        coloured = sw !== swatches[0] || coloured;
        refresh();
      });
    });
    // Arrow keys move through the colours, as a radio group should
    swatches.forEach((sw, i) => sw.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = swatches[(i + step + swatches.length) % swatches.length];
      next.focus();
      next.click();
    }));

    d.onReset(() => {
      Array.from(placed.keys()).forEach(takeOff);
      coloured = false;
      swatches.forEach((s, i) => s.setAttribute('aria-checked', String(i === 0)));
      face.style.setProperty('--wc', swatches[0].style.getPropertyValue('--c'));
      refresh();
    });
  };

  /* ── Step 2: the phone pays by itself, the bank's notification logs itself ──
     Plays once when the step is on screen; "start again" replays it. The visitor's one
     action is choosing how the spend felt. */
  const logDemo = (root) => {
    const d = stage(root);
    const panel = root.closest('.step-panel');
    const phone = $('[data-pay-phone]', root);
    const pay = $('[data-pay]', root);
    const amt = $('[data-pay-amt]', root);
    const bank = $('[data-note="bank"]', root);
    const vero = $('[data-note="vero"]', root);
    const tag = $('[data-mood-tag]', root);
    const mood = $('[data-mood]', root);
    const chips = $$('[data-mood-pick]', root);
    let played = false;
    let inView = false;

    // Tilt the phone clockwise and bring its top edge onto the reader's contactless pad,
    // the way you'd actually tap. Rotation is about the phone's centre.
    const TILT = 30;
    const reach = () => {
      const p = phone.getBoundingClientRect();
      const pad = $('.pay__tap', pay).getBoundingClientRect();
      const rad = (TILT * Math.PI) / 180;
      const half = p.height / 2;
      const headX = p.left + p.width / 2 + half * Math.sin(rad);
      const headY = p.top + half - half * Math.cos(rad);
      const tx = pad.left + pad.width / 2 - headX;
      const ty = pad.top + pad.height / 2 - headY;
      return `translate(${Math.round(tx)}px, ${Math.round(ty)}px) rotate(${TILT}deg)`;
    };
    // Once the reader has gone, the phone settles in the middle of the stage
    const centre = () => {
      const p = phone.getBoundingClientRect();
      const s = root.getBoundingClientRect();
      return `translate(${Math.round(s.left + s.width / 2 - (p.left + p.width / 2))}px, 0px) rotate(0deg)`;
    };
    const move = (from, to, ms) => {
      const a = phone.animate([{ transform: from }, { transform: to }], { duration: T(ms), easing: EASE, fill: 'forwards' });
      return a.finished.catch(() => {});
    };

    const play = async () => {
      played = true;
      d.say('Pay as usual');
      try {
        await d.wait(500);
        const there = reach();
        const home = centre();
        await move('translate(0px, 0px) rotate(0deg)', there, 760);
        await d.wait(120);
        pay.classList.add('is-paid');
        amt.textContent = 'Paid';
        await d.wait(650);
        pay.classList.add('is-gone');
        await move(there, home, 680);
        await d.wait(150);
        bank.classList.add('is-in');
        await d.wait(1100);
        vero.classList.add('is-in');
        d.say('Logged for you');
        await d.wait(900);
        mood.hidden = false;
        d.say('How did it feel?');
        d.showAgain(true);
      } catch (err) { quiet(err); }
    };

    const maybePlay = () => {
      if (!played && inView && panel && panel.classList.contains('is-active')) play();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        maybePlay();
      }, { threshold: 0.5 }).observe(root);
    } else {
      inView = true;
    }
    if (panel) new MutationObserver(maybePlay).observe(panel, { attributes: true, attributeFilter: ['class'] });
    maybePlay();

    chips.forEach((chip) => chip.addEventListener('click', async () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      tag.textContent = chip.textContent;
      tag.className = `s-note__tag s-note__tag--${chip.dataset.moodPick}`;
      d.say('Auto-logged', true);
      try {
        await d.wait(700);
        mood.classList.add('is-leaving');
        await d.wait(300);
        mood.hidden = true;
        mood.classList.remove('is-leaving');
      } catch (err) { quiet(err); }
    }));

    d.onReset(() => {
      phone.getAnimations().forEach((a) => a.cancel());
      pay.classList.remove('is-paid', 'is-gone');
      amt.textContent = '£4.50';
      bank.classList.remove('is-in');
      vero.classList.remove('is-in');
      tag.textContent = '';
      tag.className = 's-note__tag';
      mood.hidden = true;
      mood.classList.remove('is-leaving');
      chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
      // Let the reader fade back in before the phone sets off again
      requestAnimationFrame(play);
    });
  };

  /* ── Step 3: claim challenge tokens ── */
  const earnDemo = (root) => {
    const d = stage(root);
    const rows = $$('[data-claim]', root);
    const screen = $('.phone__screen', root);
    const pill = $('[data-token-pill]', root);
    const xpEl = $('[data-xp]', root);
    const claimedEl = $('[data-claimed]', root);
    const verdi = $('.demo__verdi', root);
    let xp = 40;
    let claimed = 0;
    let earned = 0;

    const flyToken = (row) => {
      const tok = doc.createElement('span');
      tok.className = 'fly-tok';
      tok.innerHTML = `<img src="assets/home/token.webp" alt="" width="240" height="238" />+${CLAIM}`;
      screen.appendChild(tok);
      const s = screen.getBoundingClientRect();
      const a = $('.s-ch__go', row).getBoundingClientRect();
      const b = pill.getBoundingClientRect();
      const w = tok.offsetWidth;
      const h = tok.offsetHeight;
      const from = { x: a.left + a.width / 2 - s.left - w / 2, y: a.top - s.top - h / 2 };
      const to = { x: b.left + b.width / 2 - s.left - w / 2, y: b.top + b.height / 2 - s.top - h / 2 };
      const anim = tok.animate([
        { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 0 },
        { transform: `translate(${from.x}px, ${from.y - h * 1.2}px)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${to.x}px, ${to.y}px)`, opacity: 0.2 },
      ], { duration: T(820), easing: EASE, fill: 'forwards' });
      anim.finished.then(() => tok.remove());
      return anim.finished;
    };

    rows.forEach((row) => row.addEventListener('click', async () => {
      if (row.classList.contains('is-done')) return;
      row.classList.add('is-done');
      row.setAttribute('aria-disabled', 'true');
      claimed += 1;
      earned += CLAIM;
      claimedEl.textContent = `${claimed} of ${rows.length}`;
      if (verdi) verdi.classList.add('is-cheer');
      d.say(claimed === rows.length ? `+${earned} tokens earned` : 'Claim your tokens', claimed === rows.length);
      d.showAgain(true);
      await flyToken(row);
      tokens.set(tokens.value + CLAIM, 360);
      countTo(xpEl, xp, xp + CLAIM, 360);
      xp += CLAIM;
      pill.classList.add('is-bump');
      setTimeout(() => {
        pill.classList.remove('is-bump');
        if (verdi) verdi.classList.remove('is-cheer');
      }, T(420));
    }));

    // Starting again clears the ticks; the tokens already earned stay yours
    d.onReset(() => {
      rows.forEach((row) => { row.classList.remove('is-done'); row.removeAttribute('aria-disabled'); });
      claimed = 0;
      earned = 0;
      claimedEl.textContent = `0 of ${rows.length}`;
      d.say('Claim your tokens');
    });
  };

  /* ── Step 4: send Verdi on a trip ── */
  const tripDemo = (root) => {
    const d = stage(root);
    const go = $('[data-trip-go]', root);
    const label = $('[data-trip-label]', root);
    const status = $('[data-trip-status]', root);
    const scene = $('[data-scene]', root);
    const walker = $('.s-scene__walker', root);
    const prog = $('[data-trip-prog]', root);
    const tiles = $('.rw', root);
    const piggy = $('[data-piggy]', root);
    const piggyAmt = $('[data-piggy-amt]', root);
    const savedEl = $('[data-saved]', root);
    const vaultEl = $('[data-vault]', root);
    const FIND = 3.6; // what each trip's finds save, for the piggy bank
    let saved = 0;
    let trips = 0;
    let busy = false;

    const walk = (ms) => {
      const box = scene.getBoundingClientRect().width;
      const w = walker.getBoundingClientRect().width;
      return walker.animate(
        [{ transform: `translateX(${-w}px)` }, { transform: `translateX(${box}px)` }],
        { duration: T(ms), easing: 'linear', fill: 'forwards' },
      ).finished;
    };

    go.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      go.setAttribute('aria-disabled', 'true');
      if (tokens.value < TRIP_COST) tokens.set(STARTER, 0); // skipped step 3: starter balance
      tokens.set(tokens.value - TRIP_COST, 450);
      tiles.classList.remove('is-in');
      label.textContent = 'Verdi is travelling';
      status.textContent = 'On a trip';
      d.say('Off he goes');

      // He sets off, is away for a moment, then comes back
      prog.style.transitionDuration = '0ms';
      prog.style.width = '0%';
      scene.classList.add('is-away');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      prog.style.transitionDuration = `${T(1700)}ms`;
      prog.style.width = '100%';
      await walk(1900);
      scene.classList.remove('is-away');
      status.textContent = 'Back home';
      await new Promise((r) => setTimeout(r, T(420)));

      // Rewards float out around him and the piggy bank grows
      trips += 1;
      tiles.classList.add('is-in');
      d.say('He brought back rewards', true);
      await new Promise((r) => setTimeout(r, T(380)));
      const from = saved;
      saved = Math.round((saved + FIND) * 100) / 100;
      countTo(piggyAmt, from, saved, 900, gbp);
      countTo(savedEl, from, saved, 900, gbp);
      vaultEl.textContent = `${Math.min(3, trips)}/3 saved`;
      piggy.style.setProperty('--grow', String(Math.min(1.2, 0.8 + trips * 0.16)));
      await new Promise((r) => setTimeout(r, T(900)));

      label.textContent = 'Send Verdi again';
      go.removeAttribute('aria-disabled');
      busy = false;
    });
  };

  const demos = { wallet: walletDemo, log: logDemo, earn: earnDemo, trip: tripDemo };
  $$('[data-demo]').forEach((root) => {
    const make = demos[root.dataset.demo];
    if (make) make(root);
  });
})();
