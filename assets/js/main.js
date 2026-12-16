/* Verbiage Ventures Solutions — interactions (2D, no external libraries) */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var doc = document.documentElement;

  /* Header shadow, progress bar, back-to-top */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress');
  var top = document.querySelector('.to-top');
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 10);
    if (bar) {
      var h = doc.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    }
    if (top) top.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* Fit the header on one line. Steps down only as far as needed — the menu never wraps and the
     consultation button is never removed (on phones it moves to a bar at the bottom of the screen). */
  var wrap = document.querySelector('.nav-wrap');
  var menu = document.querySelector('.menu');
  var LEVELS = [[], ['nav-tight'], ['nav-tight', 'nav-short'], ['nav-compact'], ['nav-compact', 'nav-short'], ['nav-compact', 'nav-tiny']];
  var ALL = ['nav-tight', 'nav-short', 'nav-compact', 'nav-tiny'];
  /* Width the header items really need (hidden dropdown panels are ignored) vs. the space available */
  function overflows() {
    if (!wrap || !menu) return false;
    var compact = doc.classList.contains('nav-compact');
    var gap = parseFloat(getComputedStyle(wrap).columnGap) || 0, need = 0, n = 0;
    for (var i = 0; i < wrap.children.length; i++) {
      var k = wrap.children[i], cs = getComputedStyle(k);
      if (cs.display === 'none' || cs.position === 'fixed') continue;
      n++;
      if (k.classList.contains('main-nav')) {
        if (compact) { n--; continue; }
        var li = menu.children, ms = getComputedStyle(menu);
        var first = li[0].getBoundingClientRect(), last = li[li.length - 1].getBoundingClientRect();
        for (var j = 1; j < li.length; j++) { if (Math.abs(li[j].offsetTop - li[0].offsetTop) > 4) return true; }
        need += last.right - first.left + parseFloat(ms.paddingLeft) + parseFloat(ms.paddingRight) + 2;
      } else {
        need += k.getBoundingClientRect().width;
      }
    }
    need += gap * Math.max(0, n - 1);
    return need > wrap.clientWidth + 1;
  }
  function fitNav() {
    if (document.body.classList.contains('nav-open')) return;
    doc.classList.add('nav-measuring');           // no slide animation while trying sizes
    for (var l = 0; l < LEVELS.length; l++) {
      ALL.forEach(function (c) { doc.classList.remove(c); });
      LEVELS[l].forEach(function (c) { doc.classList.add(c); });
      if (!overflows()) break;
    }
    if (wrap) void wrap.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.remove('nav-measuring'); }); });
  }
  /* Keep every dropdown fully on screen: nudge it sideways if it would run past either edge */
  function placeDD(li) {
    var dd = li.querySelector(':scope > .dd');
    if (!dd) return;
    if (doc.classList.contains('nav-compact')) { dd.style.removeProperty('--dx'); return; }
    var r = li.getBoundingClientRect(), w = dd.offsetWidth, vw = doc.clientWidth, m = 16;
    var left = li.matches(':nth-last-child(-n+2)') ? r.right - w : r.left + r.width / 2 - w / 2;
    var dx = 0;
    if (left < m) dx = m - left;
    else if (left + w > vw - m) dx = (vw - m) - (left + w);
    dd.style.setProperty('--dx', Math.round(dx) + 'px');
  }
  function placeAll() { document.querySelectorAll('.menu > li.has-dd').forEach(placeDD); }
  document.querySelectorAll('.menu > li.has-dd').forEach(function (li) {
    li.addEventListener('mouseenter', function () { placeDD(li); });
    li.addEventListener('focusin', function () { placeDD(li); });
  });

  /* Links open in a new tab, so the clicked menu link kept focus and its dropdown stayed open
     (via :focus-within) after coming back. Drop focus after a mouse/touch click (e.detail > 0);
     keyboard users (Enter gives e.detail 0) keep focus so the menu still works without a mouse. */
  document.querySelectorAll('.main-nav a, .nav-cta').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.detail > 0 && a.target === '_blank') setTimeout(function () { a.blur(); }, 0);
    });
  });

  fitNav(); placeAll();
  var fitT;
  function refit() { fitNav(); placeAll(); }
  window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(refit, 60); });
  window.addEventListener('load', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  /* Mobile navigation: first tap on a menu with a dropdown opens it, second tap follows the link */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open);
    });
    document.querySelectorAll('.menu > li.has-dd > a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (doc.classList.contains('nav-compact')) {
          var li = a.parentElement;
          if (!li.classList.contains('open')) { e.preventDefault(); li.classList.add('open'); }
        }
      });
    });
  }

  /* Reveal sections as they scroll into view */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* Animated counters */
  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var prefix = el.getAttribute('data-prefix') || '';
    if (reduce) { el.textContent = prefix + target + suffix; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = prefix + Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-count]').forEach(function (c) { co.observe(c); });
  }

  /* Phone is optional. When a phone number is typed, the SMS & phone call consent box appears
     and must be ticked (contact.php checks this again). */
  document.querySelectorAll('input[data-consent]').forEach(function (ph) {
    var box = document.getElementById(ph.getAttribute('data-consent'));
    if (!box) return;
    var wrap = box.parentElement;
    var sync = function () {
      var need = ph.value.trim() !== '';
      wrap.hidden = !need; box.required = need;
      if (!need) box.checked = false;
    };
    ph.addEventListener('input', sync); sync();
    var f = ph.form; if (f) f.addEventListener('reset', function () { setTimeout(sync, 0); });
  });
  /* Service buttons link to /contact/?service=<page>: pre-select that service in the form */
  (function () {
    var sel = document.getElementById('f-service');
    var want = new URLSearchParams(location.search).get('service');
    if (!sel || !want) return;
    var o = sel.querySelector('option[data-slug="' + want.replace(/[^a-z0-9-]/g, '') + '"]');
    if (o) sel.value = o.value;
  })();

  /* Contact form: sent straight to our inbox by /contact.php on our own web host.
     It never opens the visitor's email app. If the script can't be reached, a message
     on the page says so and gives our email address instead. */
  var form = document.getElementById('contact-form');
  if (form) {
    var msg = form.querySelector('.form-msg');
    var btn = form.querySelector('button[type="submit"]');
    var elapsed = form.querySelector('input[name="elapsed"]');
    var openedAt = Date.now();
    var thanks = document.getElementById('form-thanks');
    var showMsg = function (text) {
      if (msg) msg.textContent = text || ('Sorry, your message could not be sent right now. Please email us at ' + form.getAttribute('data-to') + '.');
    };
    /* Swap the form for the "Thank you for reaching out" panel */
    var showThanks = function (name, note) {
      if (!thanks) { showMsg('Thank you for reaching out! We\'ll be in touch with you shortly.'); return; }
      var n = thanks.querySelector('[data-thanks-name]'), p = thanks.querySelector('.thanks-note');
      if (n) n.textContent = name ? ', ' + String(name).trim().split(/\s+/)[0] : '';
      if (p) { p.textContent = note || ''; p.hidden = !note; }
      form.hidden = true; thanks.hidden = false;
      thanks.style.animation = 'none'; void thanks.offsetWidth; thanks.style.animation = '';   // replay the animation
      var card = thanks.parentElement, r = card.getBoundingClientRect();
      if (r.top < 70 || r.top > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduce ? 'auto' : 'smooth' });
      try { thanks.focus({ preventScroll: true }); } catch (err) {}
    };
    var again = thanks && thanks.querySelector('[data-thanks-again]');
    if (again) again.addEventListener('click', function () {
      thanks.hidden = true; form.hidden = false; if (msg) msg.textContent = ''; openedAt = Date.now();
      var f = form.querySelector('input:not([type="hidden"]):not(.hp)'); if (f) f.focus();
    });

    if (/[?&]sent=1/.test(location.search)) showThanks('');
    if (/[?&]error=1/.test(location.search) && msg) msg.textContent = 'Please fill in your name, a valid email address and your phone number.';

    form.addEventListener('submit', function (e) {
      if (elapsed) elapsed.value = Math.round((Date.now() - openedAt) / 1000);
      if (!window.fetch && !form.hasAttribute('data-demo')) return;   // very old browsers: normal form post to contact.php
      e.preventDefault();
      var d = new FormData(form);
      if (form.hasAttribute('data-demo')) {   // shareable preview copy: there is no server to send from
        showMsg('This preview copy of the website can\'t send messages, so nothing was sent. Please email us at ' + form.getAttribute('data-to') + ' instead.');   // no confirmation unless a message was really sent
        return;
      }
      if (btn) btn.disabled = true;
      if (msg) msg.textContent = 'Sending…';
      fetch(form.getAttribute('action') || '/contact.php', { method: 'POST', body: d, headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          var type = r.headers.get('content-type') || '';
          if (type.indexOf('application/json') === -1) throw new Error('no handler');
          return r.json();
        })
        .then(function (res) {
          if (res.ok && res.preview) showMsg(res.message);   // PC preview: nothing was sent, so no confirmation
          else if (res.ok) { showThanks(d.get('name'), ''); form.reset(); if (msg) msg.textContent = ''; }
          else showMsg(res.message || 'Please check the form and try again.');
        })
        .catch(function () { showMsg(); })
        .then(function () { if (btn) btn.disabled = false; });
    });
  }

  /* Message button (bottom right): opens a small form that posts to the same /contact.php. */
  var chat = document.getElementById('chat');
  if (chat) {
    var cBtn = chat.querySelector('.chat-btn'), cPanel = chat.querySelector('.chat-panel');
    var cForm = chat.querySelector('form'), cThanks = chat.querySelector('.chat-thanks');
    var cMsg = cForm.querySelector('.chat-msg'), cSend = cForm.querySelector('button[type="submit"]');
    var cElapsed = cForm.querySelector('input[name="elapsed"]'), cOpenedAt = 0;
    var setOpen = function (open) {
      chat.classList.toggle('open', open); cPanel.hidden = !open;
      cBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      cBtn.setAttribute('aria-label', open ? 'Close message form' : 'Send us a message');
      if (open) {
        if (!cOpenedAt) cOpenedAt = Date.now();
        var f = cForm.hidden ? cThanks : cForm.querySelector('#c-name');
        setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
      }
    };
    cBtn.addEventListener('click', function () { setOpen(cPanel.hidden); });
    chat.querySelector('.chat-close').addEventListener('click', function () { setOpen(false); cBtn.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !cPanel.hidden) { setOpen(false); cBtn.focus(); } });
    var cShowThanks = function (name, note) {
      var n = cThanks.querySelector('[data-chat-name]'), p = cThanks.querySelector('.chat-note');
      n.textContent = name ? ', ' + String(name).trim().split(/\s+/)[0] : '';
      p.textContent = note || ''; p.hidden = !note;
      cForm.hidden = true; cThanks.hidden = false; cForm.reset();
      try { cThanks.focus({ preventScroll: true }); } catch (e) {}
    };
    cThanks.querySelector('[data-chat-again]').addEventListener('click', function () {
      cThanks.hidden = true; cForm.hidden = false; cMsg.textContent = ''; cOpenedAt = Date.now();
      cForm.querySelector('#c-name').focus();
    });
    cForm.addEventListener('submit', function (e) {
      if (cElapsed) cElapsed.value = Math.round((Date.now() - (cOpenedAt || Date.now())) / 1000);
      if (!window.fetch && !cForm.hasAttribute('data-demo')) return;
      e.preventDefault();
      var d = new FormData(cForm);
      if (cForm.hasAttribute('data-demo')) {
        cMsg.textContent = 'This preview copy of the website can\'t send messages, so nothing was sent. Please email us at ' + cForm.getAttribute('data-to') + ' instead.';
        return;
      }
      cSend.disabled = true; cMsg.textContent = 'Sending…';
      fetch(cForm.getAttribute('action') || '/contact.php', { method: 'POST', body: d, headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          if ((r.headers.get('content-type') || '').indexOf('application/json') === -1) throw new Error('no handler');
          return r.json();
        })
        .then(function (res) {
          if (res.ok && res.preview) cMsg.textContent = res.message;
          else if (res.ok) { cMsg.textContent = ''; cShowThanks(d.get('name'), ''); }
          else cMsg.textContent = res.message || 'Please check the form and try again.';
        })
        .catch(function () { cMsg.textContent = 'Sorry, your message could not be sent right now. Please email us at ' + cForm.getAttribute('data-to') + '.'; })
        .then(function () { cSend.disabled = false; });
    });
  }

  /* Google Analytics 4: loads only after the visitor clicks "Accept" (Consent Mode v2, denied by default).
     Only active when the page's <body> carries data-ga="G-..." (set at build time). */
  var gaId = document.body.getAttribute('data-ga'), bar = document.getElementById('consent');
  if (gaId && bar) {
    var KEY = 'vvs-consent', gaLoaded = false;
    var getChoice = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    var loadGA = function () {
      if (gaLoaded) return; gaLoaded = true;
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      var s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
      document.head.appendChild(s);
      window.gtag('js', new Date()); window.gtag('config', gaId);
    };
    var choose = function (v) {
      try { localStorage.setItem(KEY, v); } catch (e) {}
      bar.hidden = true;
      if (v === 'granted') loadGA();
      else if (gaLoaded) {   // changed mind: stop measuring and remove the GA cookies
        window.gtag('consent', 'update', { analytics_storage: 'denied' });
        document.cookie.split(';').forEach(function (c) {
          var n = c.split('=')[0].trim();
          if (n.indexOf('_ga') === 0) ['', '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) {
            document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
          });
        });
      }
    };
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-consent]'); if (b) choose(b.getAttribute('data-consent')); });
    document.querySelectorAll('[data-cookie-settings]').forEach(function (b) { b.addEventListener('click', function () { bar.hidden = false; }); });
    var c = getChoice();
    if (c === 'granted') loadGA(); else if (c !== 'denied') bar.hidden = false;
  }

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
