
/* ============================================================
   Preview build. Same content, tokens and motion budget as the
   Next.js project — one long interaction, everything else fades.
   ============================================================ */
(function () {
'use strict';

var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
var $  = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var smoothstep = function (e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- content ---------- */


/* Technology and review cards are static markup in index.html. The review
   rail is still driven by swipeRail(), wired below. */

/* ============================================================
   SWIPE RAIL — one implementation, used by the clinic gallery and
   the patient reviews.

   Touch gets native scrolling and momentum for free; the drag
   handler is for mouse users. Snapping is switched off during a drag
   so the rail follows the pointer exactly, then back on for release.
   ============================================================ */
function swipeRail(opts) {
  var vp = document.getElementById(opts.vp);
  var track = document.getElementById(opts.track);
  var bar = document.getElementById(opts.bar);
  var prev = document.getElementById(opts.prev);
  var next = document.getElementById(opts.next);
  if (!vp || !track) return;

  function items() { return Array.prototype.slice.call(track.children); }

  function step() {
    var list = items();
    if (!list.length) return vp.clientWidth * 0.8;
    var cs = getComputedStyle(track);
    var gap = parseFloat(cs.columnGap || cs.gap) || 16;
    return list[0].getBoundingClientRect().width + gap;
  }

  function maxScroll() { return Math.max(1, vp.scrollWidth - vp.clientWidth); }

  function paint() {
    if (bar) bar.style.width = (clamp(vp.scrollLeft / maxScroll(), 0, 1) * 100).toFixed(1) + '%';
    if (prev) prev.disabled = vp.scrollLeft <= 2;
    if (next) next.disabled = vp.scrollLeft >= maxScroll() - 2;
  }

  vp.addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint, { passive: true });
  if (prev) prev.addEventListener('click', function () { vp.scrollBy({ left: -step(), behavior: 'smooth' }); });
  if (next) next.addEventListener('click', function () { vp.scrollBy({ left: step(), behavior: 'smooth' }); });

  vp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); vp.scrollBy({ left: step(), behavior: 'smooth' }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); vp.scrollBy({ left: -step(), behavior: 'smooth' }); }
    if (e.key === 'Home') { e.preventDefault(); vp.scrollTo({ left: 0, behavior: 'smooth' }); }
    if (e.key === 'End') { e.preventDefault(); vp.scrollTo({ left: maxScroll(), behavior: 'smooth' }); }
  });

  /* click-and-drag for mouse users, with a little inertia on release */
  var down = false, moved = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, vx = 0, glide = 0, pid = null;

  vp.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;          /* let the OS handle touch */
    down = true; moved = false;
    startX = lastX = e.clientX;
    startLeft = vp.scrollLeft;
    lastT = performance.now(); vx = 0;
    pid = e.pointerId;
    cancelAnimationFrame(glide);
    /* Capture is deliberately NOT taken here. Capturing on pointerdown
       retargets what follows to the rail, so the click ending a plain press
       resolved against the rail instead of the button inside it -- which
       left every control in a rail unclickable with a mouse, the date
       picker above all, while touch (which returns early above) was fine.
       Capture is taken below, once a drag is actually under way. */
  });

  vp.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 4) {
      moved = true;
      vp.classList.add('is-drag');
      try { vp.setPointerCapture(pid); } catch (err) {}
    }
    if (!moved) return;
    vp.scrollLeft = startLeft - dx;
    var now = performance.now(), dt = now - lastT;
    if (dt > 0) vx = (e.clientX - lastX) / dt;
    lastX = e.clientX; lastT = now;
  });

  function release() {
    if (!down) return;
    down = false;
    if (!moved) return;
    vp.classList.remove('is-drag');
    var v = vx * 16;
    (function coast() {
      if (Math.abs(v) < 0.4) return;
      vp.scrollLeft -= v; v *= 0.92;
      glide = requestAnimationFrame(coast);
    })();
  }
  vp.addEventListener('pointerup', release);
  vp.addEventListener('pointercancel', release);
  vp.addEventListener('pointerleave', release);
  vp.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  paint();
}

/* ---------- treatments ----------
   The rows and the preview images are in index.html, so they are there
   for a crawler and for anyone whose JavaScript never arrives. This only
   wires the hover preview. */
(function () {
  var list = $('#trList'), frame = $('#trFrame'), idle = $('#trIdle');
  if (!list || !frame) return;

  var imgs = $$('[data-trimg]', frame);

  function show(i) {
    idle.classList.remove('on');
    imgs.forEach(function (el) { el.classList.toggle('on', +el.dataset.trimg === i); });
  }
  function hide() {
    idle.classList.add('on');
    imgs.forEach(function (el) { el.classList.remove('on'); });
  }

  $$('.tr__row', list).forEach(function (row) {
    var i = +row.dataset.tr;
    row.addEventListener('mouseenter', function () { show(i); });
    row.addEventListener('focus', function () { show(i); });
    row.addEventListener('mouseleave', hide);
    row.addEventListener('blur', hide);
  });
})();


/* ============================================================
   REVIEWS

   From the clinic's Google Business Profile (4.9, 103 reviews).
   Short excerpts with a link out to the full listing rather than
   reprinting whole reviews: they are the patients' words, and
   Google is where they live.
   ============================================================ */
(function () {
  if (!document.getElementById('rvTrack')) return;
  swipeRail({ vp: 'rvVp', track: 'rvTrack', bar: 'rvBar', prev: 'rvPrev', next: 'rvNext' });
})();

/* ============================================================
   INTRO

   Drives the vector lockup in index.html. The CSS owns the motion;
   this owns the timing, the skip, and the handoff to the hero.
   Once per session, and never a barrier: if anything here throws,
   the page underneath is already rendered.
   ============================================================ */
(function () {
  var intro = document.getElementById('intro');
  if (!intro) return;

  /* Claims the overlay for JS. Without this class the stylesheet
     dismisses #intro on its own timer, so a missing or broken app.js
     cannot leave the lockup parked over the whole page. Set first,
     before anything here has a chance to throw. */
  intro.classList.add('intro--js');

  var RUN_MS = 3400;                 /* draw 1.7s + word + tag + a short hold */
  var bar = document.getElementById('introBar');
  var skip = document.getElementById('skip');
  var raf = 0, timer = 0, fuse = 0, done = false, began = 0;

  /* The intro plays on every load. It used to be gated behind a
     sessionStorage flag, which meant it ran once and then every
     subsequent reload in the same browser session snapped it shut
     before the first paint -- indistinguishable, from the outside,
     from a broken intro. It is 3.4s and skippable; that is the whole
     budget, so there is nothing to ration. */

  function releaseHero() {
    document.body.classList.remove('intro-playing');
    var title = $('.hero__title');
    if (title) title.classList.add('in');
  }

  function close() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    clearTimeout(fuse);
    intro.classList.add('dim');
    intro.setAttribute('aria-hidden', 'true');
    setTimeout(function () {
      intro.classList.add('out');
      document.body.style.overflow = '';
      releaseHero();
    }, 320);
  }

  function run() {
    began = performance.now();
    cancelAnimationFrame(raf);
    if (bar) {
      (function tick(now) {
        raf = requestAnimationFrame(tick);
        var t = clamp(((now || performance.now()) - began) / RUN_MS, 0, 1);
        bar.style.width = (t * 100).toFixed(2) + '%';
      })(began);
    }
    clearTimeout(timer);
    timer = setTimeout(close, RUN_MS);
    /* Last line of defence: whatever happens above -- a throw, a
       dropped frame loop, a tab unthrottled mid-animation -- the
       overlay is never allowed to hold the page hostage. */
    clearTimeout(fuse);
    fuse = setTimeout(close, RUN_MS + 2500);
  }

  if (skip) skip.addEventListener('click', close);
  intro.addEventListener('click', function (e) { if (e.target === intro) close(); });
  addEventListener('keydown', function (e) {
    if (!done && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) close();
  });

  /* A link to a particular place on the page goes straight there: the QR code
     at reception (#appointment), and the gift page (#welcome), which has just
     drawn this same logo. */
  if (REDUCED || location.hash.length > 1) {
    intro.classList.add('out', 'dim');
    intro.setAttribute('aria-hidden', 'true');
    releaseHero();
    return;
  }

  document.body.classList.add('intro-playing');
  document.body.style.overflow = 'hidden';
  run();
})();

/* ---------- nav ---------- */
(function () {
  var nav = $('#nav'), burger = $('#burger'), sheet = $('#sheet');
  var sync = function () { nav.classList.toggle('solid', scrollY > innerHeight * 0.7); };
  sync(); addEventListener('scroll', sync, { passive: true });

  burger.addEventListener('click', function () {
    var open = sheet.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('#sheet a').forEach(function (a) {
    a.addEventListener('click', function () {
      sheet.classList.remove('open'); burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
})();

/* ---------- reveals, rules, counters ---------- */
(function () {
  document.documentElement.classList.add('js');
  var show = function (el) { el.classList.add('in'); };

  if (!('IntersectionObserver' in window) || REDUCED) {
    $$('.rv, .rule').forEach(show);
    $$('[data-count]').forEach(function (el) {
      el.textContent = (+el.dataset.count).toLocaleString('en-IN') + (el.dataset.suffix || '');
    });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      show(e.target);
      io.unobserve(e.target);
      var num = e.target.querySelector('[data-count]');
      if (num) count(num);
    });
  }, { rootMargin: '0px 0px -12% 0px' });

  $$('.rv, .rule').forEach(function (el, i) {
    el.style.transitionDelay = Math.min(i % 6, 3) * 0.05 + 's';
    io.observe(el);
  });

  function count(el) {
    var target = +el.dataset.count, suffix = el.dataset.suffix || '', start = performance.now();
    (function step(now) {
      var t = Math.min((now - start) / 1400, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }
})();

/* ============================================================
   BEFORE / AFTER — one per case, all driven by the same code.

   The visitor controls it rather than watching a transition, so they
   can hold it wherever they want to look. Drag, click, or arrow keys.
   ============================================================ */
$$('[data-ba]').forEach(function (frame) {
  var clip = $('[data-ba-clip]', frame);
  var line = $('[data-ba-line]', frame);
  var handle = $('.ba__handle', frame);
  if (!clip || !line || !handle) return;

  var pos = 50, dragging = false;

  function set(v) {
    pos = clamp(v, 0, 100);
    clip.style.clipPath = 'inset(0 ' + (100 - pos) + '% 0 0)';
    line.style.left = pos + '%';
    handle.style.left = pos + '%';
    handle.setAttribute('aria-valuenow', Math.round(pos));
    handle.setAttribute('aria-valuetext', Math.round(pos) + '% before');
  }

  function fromX(x) {
    var r = frame.getBoundingClientRect();
    set(((x - r.left) / r.width) * 100);
  }

  frame.addEventListener('pointerdown', function (e) {
    dragging = true;
    frame.setPointerCapture(e.pointerId);
    fromX(e.clientX);
  });
  frame.addEventListener('pointermove', function (e) { if (dragging) fromX(e.clientX); });
  addEventListener('pointerup', function () { dragging = false; });

  handle.addEventListener('keydown', function (e) {
    var d = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') { e.preventDefault(); set(pos - d); }
    if (e.key === 'ArrowRight') { e.preventDefault(); set(pos + d); }
    if (e.key === 'Home') { e.preventDefault(); set(0); }
    if (e.key === 'End') { e.preventDefault(); set(100); }
  });

  set(50);
});

/* ============================================================
   BOOKING — consultation type, date, time slot.

   Slots are generated from the clinic's real hours rather than a
   generic morning/afternoon/evening grid: Mon–Sat, 10:00–13:00
   and 15:00–21:00, with a break in between.
   Sundays are shown greyed rather than hidden so nobody wonders
   whether the list simply ran out.

   Hours and holidays live in js/schedule.js. Times already held by
   someone else come from /api/slots and are greyed out. On a host with
   no server that request simply fails and every open time is offered,
   which is safe: the server decides who gets a slot, not this calendar.
   ============================================================ */
var booking = (function () {

  var S = KD_SCHEDULE, SHOWN = 8;

  var state = { type: 'In-clinic consult', date: null, slot: null, day: null, start: null };

  var dates = document.getElementById('bkDates');
  var slotsBox = document.getElementById('bkSlots');
  var typeBox = document.getElementById('bkType');
  if (!dates || !slotsBox || !typeBox) return null;

  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function ordinal(n) {
    if (n > 3 && n < 21) return n + 'th';
    return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  }

  /* ---- dates ---- */
  var today = S.now().day;
  dates.innerHTML = '';
  for (var i = 0; i < S.DAYS; i++) {
    var iso = S.addDays(today, i), dom = +iso.slice(8);
    var name = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY[S.weekday(iso)];
    var short = ordinal(dom) + ' ' + MON[+iso.slice(5, 7) - 1];
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'book__day';
    b.disabled = S.isClosed(iso);
    b.dataset.iso = iso;
    b.dataset.human = name + ', ' + short;
    b.innerHTML = '<b>' + name + '</b><span>' +
      (S.isHoliday(iso) ? 'Holiday' : b.disabled ? 'Closed' : short) + '</span>';
    dates.appendChild(b);
  }

  /* ---- times already held: { '2027-01-11': [[600, 630], ...] } ---- */
  var taken = {};
  function isTaken(iso, t) {
    var end = S.blockEnd(t);
    return (taken[iso] || []).some(function (r) { return t < r[1] && end > r[0]; });
  }
  function refresh() {
    if (location.protocol === 'file:' || !window.fetch) return Promise.resolve();
    return fetch('api/slots', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        var next = {};
        d.taken.forEach(function (r) { (next[r[0]] = next[r[0]] || []).push([r[1], r[2]]); });
        var changed = JSON.stringify(next) !== JSON.stringify(taken);
        taken = next;
        if (changed && state.day) renderSlots(state.day);
      })
      .catch(function () {});
  }
  state.refresh = refresh;

  function pickDate(btn) {
    $$('.book__day', dates).forEach(function (x) { x.classList.toggle('is-on', x === btn); });
    state.date = btn.dataset.human;
    state.day = btn.dataset.iso;
    state.slot = state.start = null;
    renderSlots(state.day);
    refresh();
    document.getElementById('bk-err').textContent = '';
    /* bring the freshly drawn grid into view on a phone, where it lands
       below the fold */
    if (innerWidth < 720) {
      slotsBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  dates.addEventListener('click', function (e) {
    var b = e.target.closest('.book__day');
    if (b && !b.disabled) pickDate(b);
  });

  /* ---- slots ---- */
  function renderSlots(iso) {
    var now = S.now(), isToday = iso === now.day;
    /* keep More open, and the chosen time chosen, across a refresh */
    var opened = $$('.book__more.open', slotsBox).map(function (x) { return x.dataset.part; });
    if (state.start !== null && isTaken(iso, state.start)) {
      state.slot = state.start = null;
      document.getElementById('bk-err').textContent = 'That time was just taken. Please pick another.';
    }

    slotsBox.innerHTML = '';
    var any = false, free = 0;

    S.OPEN.forEach(function (part) {
      var list = [];
      for (var t = part[0]; t <= part[1]; t += S.STEP) {
        if (isToday && t <= now.mins + S.LEAD) continue;         /* no same-hour bookings */
        list.push(t);
      }
      if (!list.length) return;
      any = true;
      var left = list.filter(function (t) { return !isTaken(iso, t); }).length;
      free += left;

      var wrap = document.createElement('div');
      wrap.className = 'book__part';
      wrap.innerHTML = '<div class="book__parth"><b>' + part[2] + '</b>' +
                       '<span>' + (left ? left + ' slot' + (left === 1 ? '' : 's') : 'Fully booked') + '</span></div>' +
                       '<div class="book__slots"></div>';
      var row = wrap.querySelector('.book__slots');

      list.forEach(function (t, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'book__slot';
        b.textContent = S.label(t);
        b.dataset.start = t;
        if (isTaken(iso, t)) {
          b.disabled = true;
          b.setAttribute('aria-label', S.label(t) + ', taken');
        }
        if (t === state.start) b.classList.add('is-on');
        if (i >= SHOWN) b.hidden = true;
        row.appendChild(b);
      });

      if (list.length > SHOWN) {
        var more = document.createElement('button');
        more.type = 'button';
        more.className = 'book__more';
        more.dataset.part = part[2];
        more.innerHTML = 'More <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        more.addEventListener('click', function () {
          var open = more.classList.toggle('open');
          $$('.book__slot', row).forEach(function (b, i) { b.hidden = !open && i >= SHOWN; });
          more.firstChild.textContent = open ? 'Fewer ' : 'More ';
        });
        wrap.appendChild(more);
        if (opened.indexOf(part[2]) > -1) more.click();
      }
      slotsBox.appendChild(wrap);
    });

    if (!any) {
      slotsBox.innerHTML = '<p class="book__closed">No slots left today. Try tomorrow, ' +
        'or message the clinic and we will fit you in.</p>';
    } else if (!free) {
      slotsBox.innerHTML = '<p class="book__closed">This day is fully booked. Try another date, ' +
        'or call the clinic on +91 90420 66006.</p>';
    }
  }

  slotsBox.addEventListener('click', function (e) {
    var b = e.target.closest('.book__slot');
    if (!b || b.disabled) return;
    $$('.book__slot', slotsBox).forEach(function (x) { x.classList.toggle('is-on', x === b); });
    state.slot = b.textContent;
    state.start = +b.dataset.start;
    document.getElementById('bk-err').textContent = '';
  });

  /* ---- type ---- */
  typeBox.addEventListener('click', function (e) {
    var b = e.target.closest('.book__opt');
    if (!b) return;
    $$('.book__opt', typeBox).forEach(function (x) { x.classList.toggle('is-on', x === b); });
    state.type = b.dataset.type;
  });

  /* Nothing is preselected. Dozens of slots on arrival is noise, and it
     also implies a date the visitor never chose. The grid appears once
     they pick one. */
  function prompt() {
    slotsBox.innerHTML = '<p class="book__closed">Choose a date to see the times available.</p>';
  }
  prompt();
  refresh();

  swipeRail({ vp: 'bkDateVp', track: 'bkDates' });

  return state;
})();

/* ============================================================
   APPOINTMENT FORM

   The visitor never leaves the page. The form posts to the server
   (server/bookings.mjs), which holds the time, tells the clinic and
   answers here. SETUP.md covers the hosting half.
   ============================================================ */
(function () {
  var form = document.getElementById('apForm');
  if (!form) return;

  /* Relative, so it also resolves under a project sub-path. On a static host
     such as GitHub Pages nothing answers, and the handler below falls back to
     WhatsApp rather than confirming a booking that went nowhere. */
  var ENDPOINT = 'api/appointment';

  var formErr = document.getElementById('apFormErr');
  var sendBtn = document.getElementById('apSend');
  var panel = document.getElementById('apDone');

  var FIELDS = [
    { id: 'f-name',  msg: 'Enter your full name',
      ok: function (v) { return v.length >= 2; } },
    { id: 'f-phone', msg: 'Enter your WhatsApp number, 10 digits',
      ok: function (v) { var n = v.replace(/\D/g, '').length; return /^[+()\d\s-]+$/.test(v) && n >= 10 && n <= 15; } },
    { id: 'f-treat', msg: 'Choose a treatment',
      ok: function (v) { return v !== ''; } },
    { id: 'f-msg',   msg: 'Tell us what is bothering you',
      ok: function (v) { return v.length >= 4; } }
  ];

  function check(f) {
    var el = document.getElementById(f.id);
    var err = document.getElementById(f.id + '-err');
    var good = f.ok(el.value.trim());
    el.closest('.field').classList.toggle('invalid', !good);
    if (err) err.textContent = good ? '' : f.msg;
    return good;
  }

  FIELDS.forEach(function (f) {
    var el = document.getElementById(f.id);
    ['input', 'change', 'blur'].forEach(function (evt) {
      el.addEventListener(evt, function () {
        if (el.closest('.field').classList.contains('invalid')) check(f);
      });
    });
  });

  function payload() {
    var v = function (id) { return document.getElementById(id).value.trim(); };
    return {
      name: v('f-name'),
      phone: v('f-phone'),
      treatment: v('f-treat'),
      type: booking ? booking.type : '',
      date: booking ? booking.date : '',
      slot: booking ? booking.slot : '',
      day: booking ? booking.day : '',
      start: booking ? booking.start : null,
      message: v('f-msg')
    };
  }

  function done(data, confirmed) {
    if (confirmed) {
      panel.querySelector('[data-title]').textContent = 'Appointment confirmed';
      panel.querySelector('[data-lead]').textContent = 'Your time is';
      panel.querySelector('[data-tail]').textContent = 'The details are on their way to your WhatsApp.';
    }
    panel.querySelector('[data-when]').textContent = data.date + ' at ' + data.slot;
    form.hidden = true;
    panel.hidden = false;
    panel.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function failed() {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Book appointment';
    formErr.textContent = 'That did not go through. Please call the clinic on +91 90420 66006.';
    formErr.classList.add('on');
  }

  /* Someone else got there first. Everything typed stays put; only the time
     has to be chosen again. */
  function clash() {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Book appointment';
    booking.slot = booking.start = null;
    $$('.book__slot.is-on').forEach(function (x) { x.classList.remove('is-on'); });
    document.getElementById('bk-err').textContent = 'That time was just taken. Please pick another.';
    booking.refresh();
    document.getElementById('bkSlots').scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function limit() {
    failed();
    formErr.textContent = 'We cannot take another online request for that day. Please call the clinic on +91 90420 66006.';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var bad = FIELDS.filter(function (f) { return !check(f); });
    var slotErr = document.getElementById('bk-err');
    var noSlot = !booking || !booking.date || !booking.slot;
    slotErr.textContent = noSlot ? 'Pick a date and a time' : '';

    if (bad.length || noSlot) {
      var outstanding = bad.length + (noSlot ? 1 : 0);
      formErr.textContent = outstanding === 1
        ? 'One answer is still missing.'
        : outstanding + ' answers are still missing.';
      formErr.classList.add('on');
      var target = bad.length ? document.getElementById(bad[0].id)
                              : document.getElementById('bkSlots');
      if (target.focus) target.focus();
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    formErr.classList.remove('on');

    var data = payload();
    sendBtn.disabled = true;
    sendBtn.textContent = 'Booking\u2026';

    /* Last resort, reached only when no backend answered. Opens in a new
       tab so the patient keeps the page and the details they just typed. */
    function toWhatsApp() {
      var lines = [
        'Appointment request \u2014 Dr. Kannan\u2019s Dentistry', '',
        'Name: ' + data.name,
        'Phone: ' + data.phone,
        'Treatment: ' + data.treatment,
        'Type: ' + data.type,
        'Requested: ' + data.date + ' at ' + data.slot, '',
        data.message
      ];
      var url = 'https://wa.me/919042066006?text=' +
                encodeURIComponent(lines.join('\n'));
      /* 'noopener' in the feature string makes window.open return null by
         spec, which looked exactly like a blocked popup and sent the page
         navigating away on top of the tab it had just opened. Ask for the
         tab plainly, then sever the opener by hand. */
      var tab = null;
      try { tab = window.open(url, '_blank'); } catch (e) {}
      if (tab) { try { tab.opener = null; } catch (e) {} }
      sendBtn.disabled = false;
      sendBtn.textContent = 'Book appointment';
      formErr.textContent = tab
        ? 'Almost there \u2014 send the WhatsApp message we just opened.'
        : 'Tap to send your request on WhatsApp.';
      formErr.classList.add('on');
      if (!tab) window.location.href = url;
    }

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
      /* Two different failures, two different answers. Either there is no
         relay here at all -- a 404 on a static host, or a request that never
         reached a server, which is what a file:// preview gives -- and then
         WhatsApp is the way through. Or the relay exists and broke, and the
         honest thing is to say so and give the patient the clinic's number
         rather than bouncing them into another app. */
      .catch(function () { throw new Error('no-backend'); })
      .then(function (r) {
        /* Static hosts answer a POST with 404, 405 (GitHub Pages) or 501. */
        if (r.status === 404 || r.status === 405 || r.status === 501) throw new Error('no-backend');
        if (r.status === 409) throw new Error('taken');
        if (r.status === 429) throw new Error('limit');
        if (!r.ok) throw new Error('relay-' + r.status);
        return r.json();
      })
      .then(function (r) { done(data, !!(r && r.confirmed)); })
      .catch(function (err) {
        var why = err && err.message;
        if (why === 'no-backend') toWhatsApp();
        else if (why === 'taken') clash();
        else if (why === 'limit') limit();
        else failed();
      });
  });
})();



swipeRail({ vp: 'galVp', track: 'galTrack', bar: 'galBar', prev: 'galPrev', next: 'galNext' });

/* ============================================================
   LINE REVEAL — display headings rise out of a mask, line by line.
   Lines are measured, not guessed, so a re-wrap at a new width
   re-splits correctly.
   ============================================================ */
(function () {
  /* Headings with hand-set breaks (the hero) keep their own line structure
     and their inline markup; only the wrapping is added. */
  $$('[data-split-html]').forEach(function (el) {
    var parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(function (line) {
      return '<span class="line"><span>' + line.trim() + '</span></span>';
    }).join('');
    if (REDUCED) el.classList.add('in');
  });

  /* The hero heading is opened by the intro. Any other hand-broken heading
     has to be watched here, or it stays behind its mask for good. */
  var fixed = $$('[data-split-html]').filter(function (el) { return !el.closest('#top'); });

  var targets = $$('[data-split]');
  if (!targets.length) return;

  targets.forEach(function (el) { el.dataset.text = el.textContent.trim(); });

  function split(el) {
    var words = el.dataset.text.split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');

    var ws = $$('.w', el), lines = [], cur = [], top = null;
    ws.forEach(function (w) {
      var t = Math.round(w.offsetTop);
      if (top === null) top = t;
      if (t !== top) { lines.push(cur); cur = []; top = t; }
      cur.push(w.textContent);
    });
    lines.push(cur);

    el.innerHTML = lines.map(function (l) {
      return '<span class="line"><span>' + l.join(' ') + '</span></span>';
    }).join('');
  }

  if (REDUCED) {
    targets.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  targets.forEach(split);

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -14% 0px' });
  targets.concat(fixed).forEach(function (el) { io.observe(el); });

  var t;
  addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      targets.forEach(function (el) {
        var was = el.classList.contains('in');
        split(el);
        if (was) el.classList.add('in');
      });
    }, 180);
  }, { passive: true });
})();

/* ============================================================
   FRAME DRIFT — the picture moves a little inside its mask as the
   page passes it. Ten percent of the scroll distance, no more.
   ============================================================ */
(function () {
  if (REDUCED || typeof gsap === 'undefined') return;
  $$('[data-drift]').forEach(function (el) {
    gsap.fromTo(el, { scale: 1.12, yPercent: -3 }, {
      scale: 1.0, yPercent: 3, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 1 }
    });
  });
})();

/* ============================================================
   NAV INVERSION + CONTACT BUTTONS
   ============================================================ */
(function () {
  var wa = document.getElementById('waBtn');
  var bar = document.getElementById('mbar');
  var form = document.getElementById('appointment');
  var darks = $$('[data-nav="dark"]');
  var navH = 80;

  function paint() {
    var past = scrollY > innerHeight * 0.55;
    var f = form.getBoundingClientRect();
    var booking = f.top < innerHeight * 0.7 && f.bottom > innerHeight * 0.3;
    wa.classList.toggle('on', past);
    bar.classList.toggle('on', past && !booking);
    document.body.classList.toggle('nav-dark', darks.some(function (d) {
      var r = d.getBoundingClientRect();
      return r.top <= navH && r.bottom > navH;
    }));
  }
  paint();
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint, { passive: true });
})();


/* ============================================================
   SIGNATURE FILM

   Nothing to drive. The loop is an animated image, so it runs on its
   own with no play() to be refused and no autoplay policy to satisfy.
   Under reduced motion it is swapped for a still frame.
   ============================================================ */
(function () {
  if (!REDUCED) return;
  var img = document.getElementById('sigLoop');
  if (img) img.src = img.dataset.still || img.src;
})();

})();


/* ── Reviews: slow auto-scroll ─────────────────────────────────────────────
   Drifts the reviews rail so it reads without being dragged, and gets out of
   the way the instant anyone engages with it. It yields to the drag handler
   rather than competing: every pause restores scroll-snap, so a drag that
   interrupts the drift still snaps to a card the way it always did.        */
(function () {
  var vp = document.getElementById('rvVp');
  var btn = document.getElementById('rvAuto');
  if (!vp || !btn) return;

  var slow = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (slow && slow.matches) { btn.hidden = true; return; }

  var SPEED = 45;        // px per second — a reading drift, not a carousel
  var RESUME = 1200;     // ms after the user lets go

  var wanted = true;     // what the button says
  // Holds are named rather than counted. A plain counter drifts: hover, drag
  // and focus each release on their own timer, and two releases inside the
  // resume delay would cancel one another and strand the count above zero,
  // leaving the rail stopped for good. Names make a release idempotent.
  var holds = {};
  var last = 0, pos = vp.scrollLeft, raf = 0, seen = true;
  var resumeT, period = 0;

  /* The rail loops rather than turning back at the end. Ping-pong looked
     tidy but on a phone the travel is ~1700px, so at a readable speed one
     pass takes over a minute and the first and last cards sit outside the
     part anyone actually watches — only the middle ones ever seem to move.
     Looping means every review comes round, on any screen.

     Seamlessness needs a second copy of the cards: when the scroll passes
     the start of the copy, it drops back by exactly one set, and because
     the content there is identical nothing is seen to jump. The copies are
     decoration — inert and hidden from assistive tech, so the page still
     offers six reviews, not twelve. The video is NOT duplicated: a second
     <video> would mean a second download, so its copy is the poster image,
     which sends you to the real one when clicked. */
  var track = document.getElementById('rvTrack');

  function buildLoop() {
    if (!track || track.querySelector('[data-rv-clone]')) return;
    var originals = [].slice.call(track.children);
    if (originals.length < 2) return;
    originals.forEach(function (node) {
      var copy = node.cloneNode(true);
      copy.setAttribute('data-rv-clone', '');
      copy.setAttribute('aria-hidden', 'true');
      try { copy.inert = true; } catch (e) {}
      var vid = copy.querySelector('video');
      if (vid) {
        var img = document.createElement('img');
        img.src = vid.getAttribute('poster') || '';
        img.alt = '';
        img.className = vid.className;
        img.width = vid.width; img.height = vid.height;
        img.style.objectFit = 'cover';
        vid.parentNode.replaceChild(img, vid);
        copy.style.cursor = 'pointer';
        copy.addEventListener('click', function () {
          var real = track.querySelector('video');
          if (real) real.scrollIntoView({ block: 'nearest', inline: 'center' });
        });
      }
      copy.querySelectorAll('a,button,video,[tabindex]').forEach(function (f) {
        f.setAttribute('tabindex', '-1');
      });
      track.appendChild(copy);
    });
    measure();
  }

  function measure() {
    var first = track && track.firstElementChild;
    var firstCopy = track && track.querySelector('[data-rv-clone]');
    period = (first && firstCopy) ? firstCopy.offsetLeft - first.offsetLeft : 0;
  }

  function anyHold() { for (var k in holds) if (holds[k]) return true; return false; }
  function running() { return wanted && !anyHold() && seen && !document.hidden; }

  function apply() {
    if (running()) {
      vp.classList.add('is-auto');
      // Pick up wherever the rail actually sits. Without this the drift
      // resumes from a stale position and yanks the rail back over whatever
      // the user just dragged it to.
      if (!raf) {
        pos = vp.scrollLeft;
        if (period) pos = ((pos % period) + period) % period;
        last = 0; raf = requestAnimationFrame(step);
      }
    } else {
      vp.classList.remove('is-auto');   // snap back on, so a drag still snaps
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      pos = vp.scrollLeft;              // the user may have moved it
    }
  }

  function step(t) {
    raf = requestAnimationFrame(step);
    if (!last) { last = t; return; }
    var dt = Math.min(t - last, 100) / 1000; last = t;
    if (!period) { measure(); if (!period) return; }

    pos += SPEED * dt;
    if (pos >= period) pos -= period;        // same content, so nothing jumps
    else if (pos < 0) pos += period;         // after a backwards drag
    vp.scrollLeft = pos;
  }

  function hold(name) { clearTimeout(resumeT); holds[name] = true; apply(); }
  function release(name) {
    holds[name] = false;
    if (anyHold()) return;
    clearTimeout(resumeT);
    resumeT = setTimeout(apply, RESUME);
  }

  vp.addEventListener('pointerenter', function () { hold('hover'); });
  vp.addEventListener('pointerleave', function () { release('hover'); });
  vp.addEventListener('pointerdown', function () { hold('drag'); });
  window.addEventListener('pointerup', function () { release('drag'); });
  vp.addEventListener('focusin', function () { hold('focus'); });
  vp.addEventListener('focusout', function () { release('focus'); });
  vp.addEventListener('wheel', function () {
    hold('wheel'); release('wheel');
  }, { passive: true });
  document.addEventListener('visibilitychange', apply);

  btn.addEventListener('click', function () {
    wanted = !wanted;
    btn.setAttribute('aria-pressed', String(!wanted));
    var lab = btn.querySelector('.rv__autotxt');
    if (lab) lab.textContent = wanted ? 'Pause' : 'Play';
    btn.setAttribute('aria-label', (wanted ? 'Pause' : 'Play') + ' the reviews');
    apply();
  });

  // Don't burn frames while the section is off screen.
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (es) {
      seen = es[0].isIntersecting; apply();
    }, { threshold: 0.15 }).observe(vp);
    seen = false;
  }
  // Widths settle after fonts and the poster land, so measure then and again
  // on resize; a stale period is what would make the seam visible.
  buildLoop();
  addEventListener('load', function () { buildLoop(); measure(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  var rz;
  addEventListener('resize', function () {
    clearTimeout(rz); rz = setTimeout(measure, 200);
  });
  apply();
}());

/* ============================================================
   DIRECT LINKS — the QR code on the reception stand opens #appointment.
   On a slow first visit the browser can miss the jump, so check again once
   the page has loaded, unless the visitor has already started scrolling.
   ============================================================ */
(function () {
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (location.hash.length < 2 || (nav && nav.type !== 'navigate')) return;
  var target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  var stopped = false;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (n) {
    window.addEventListener(n, function () { stopped = true; }, { passive: true, once: true });
  });
  function land() {
    if (stopped || Math.abs(target.getBoundingClientRect().top) < 150) return;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function settle() { [0, 400, 1200].forEach(function (ms) { setTimeout(land, ms); }); }
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', settle);
})();
