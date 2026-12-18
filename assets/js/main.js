/* Sacred Energy front-end. Lenis smooth scroll, GSAP + ScrollTrigger motion, Swiper testimonials, forms. Reduced-motion safe. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = w.gsap, ST = w.ScrollTrigger;
  if (gsap && ST) gsap.registerPlugin(ST);

  /* ---------- preloader: short, never blocks ---------- */
  var pre = $('.preloader');
  function ready() {
    if (root.classList.contains('is-ready')) return;
    root.classList.add('is-ready');
    if (pre) { pre.classList.add('is-done'); setTimeout(function () { pre.parentNode && pre.parentNode.removeChild(pre); }, 1200); }
  }
  if (reduce) { ready(); }
  else {
    if (d.readyState === 'complete') setTimeout(ready, 350); else w.addEventListener('load', function () { setTimeout(ready, 350); });
    setTimeout(ready, 2200);
  }

  /* ---------- Lenis smooth scrolling ---------- */
  var lenis = null;
  if (!reduce && w.Lenis) {
    try {
      lenis = new w.Lenis({ lerp: 0.1, smoothWheel: true, anchors: false });
      if (gsap && ST) {
        lenis.on('scroll', ST.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } else {
        var raf = function (t) { lenis.raf(t); w.requestAnimationFrame(raf); }; w.requestAnimationFrame(raf);
      }
    } catch (e) { lenis = null; }
  }
  function scrollToEl(el, off) {
    var y = el.getBoundingClientRect().top + w.scrollY - (off || 100);
    if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else w.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1); if (!id) return;
    var t = d.getElementById(id); if (!t) return;
    e.preventDefault(); scrollToEl(t, 110); history.pushState(null, '', '#' + id);
  });
  if (w.location.hash && w.location.hash.length > 1) {
    w.addEventListener('load', function () { var t = d.getElementById(w.location.hash.slice(1)); if (t) setTimeout(function () { scrollToEl(t, 110); }, 400); });
  }

  /* ---------- header: shadow, hide on scroll down, show on scroll up ---------- */
  var header = $('.site-header'), lastY = 0;
  function onScroll() {
    var y = w.scrollY || 0;
    if (header) {
      header.classList.toggle('is-scrolled', y > 20);
      var open = d.body.classList.contains('menu-open');
      header.classList.toggle('is-hidden', !open && y > 500 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove('is-hidden');
    }
    lastY = y;
  }
  w.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  /* ---------- mobile menu (focus trap, Esc, outside) ---------- */
  var burger = $('.burger'), nav = $('#site-nav');
  if (burger && nav) {
    var mq = w.matchMedia('(max-width:1040px)');
    var focusables = function () { return [burger].concat($$('a', nav)); };
    function setMenu(open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open); d.body.classList.toggle('menu-open', open);
      if (lenis) { open ? lenis.stop() : lenis.start(); }
      if (mq.matches) { if (open) { nav.removeAttribute('inert'); nav.removeAttribute('aria-hidden'); } else { nav.setAttribute('aria-hidden', 'true'); nav.setAttribute('inert', ''); } }
    }
    function sync() { if (mq.matches) { setMenu(false); } else { nav.removeAttribute('inert'); nav.removeAttribute('aria-hidden'); nav.classList.remove('is-open'); d.body.classList.remove('menu-open'); } }
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { if (mq.matches) setMenu(false); }); });
    d.addEventListener('keydown', function (e) {
      if (burger.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') { setMenu(false); burger.focus(); }
      if (e.key === 'Tab') {
        var f = focusables(), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    if (mq.addEventListener) mq.addEventListener('change', sync); else mq.addListener(sync);
    sync();
  }

  /* ---------- hero heading: word-by-word reveal ---------- */
  var h1 = $('.hero .display');
  if (h1 && !reduce) {
    var label = h1.textContent.replace(/\s+/g, ' ').trim(), idx = 0;
    var wrapWords = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (tok) {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(d.createTextNode(' ')); return; }
            var o = d.createElement('span'), i = d.createElement('span');
            o.className = 'w'; i.textContent = tok; i.style.animationDelay = (0.15 + idx++ * 0.07) + 's'; o.appendChild(i); frag.appendChild(o);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') wrapWords(n);
      });
    };
    h1.setAttribute('aria-label', label); wrapWords(h1);
    $$('.w', h1).forEach(function (x) { x.setAttribute('aria-hidden', 'true'); });
    h1.classList.remove('rise'); h1.style.opacity = '1'; h1.classList.add('is-split');
  }

  /* ---------- reveals + stagger ---------- */
  ['.svc-list>*', '.roots__grid>*', '.facts>*', '.steps>*', '.practice-grid>*', '.shelves>*', '.timeline>*'].forEach(function (sel) {
    $$(sel).forEach(function (el, i) { if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i % 4) * 0.08 + 's'); });
  });
  var rv = $$('.reveal, .mask');
  if ('IntersectionObserver' in w && !reduce) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---------- counters ---------- */
  $$('.fact__num[data-count]').forEach(function (el) {
    var end = parseInt(el.getAttribute('data-count'), 10) || 0; el.textContent = reduce ? String(end) : '0';
    if (reduce || !('IntersectionObserver' in w)) { el.textContent = String(end); return; }
    var co = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; co.disconnect();
      var t0 = null, dur = 1200;
      (function step(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / dur); el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3)))); if (p < 1) w.requestAnimationFrame(step); })(performance.now());
    }, { threshold: 0.6 });
    co.observe(el);
  });

  /* ---------- parallax on photo backgrounds and collage ---------- */
  function initParallax() {
    if (reduce || !gsap || !ST) return;
    $$('.hero__media img, .banner__media img, .closing__media img').forEach(function (im) {
      gsap.fromTo(im, { yPercent: -7, scale: 1.14 }, { yPercent: 7, scale: 1.14, ease: 'none', scrollTrigger: { trigger: im.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('.collage__b').forEach(function (el) {
      gsap.fromTo(el, { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
  if (d.readyState === 'complete') initParallax(); else w.addEventListener('load', initParallax);

  /* ---------- reading progress (article) ---------- */
  var prog = $('.progress span'), art = $('[data-article]');
  if (prog && art) {
    var upd = function () {
      var r = art.getBoundingClientRect(), total = r.height - w.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      prog.style.transform = 'scaleX(' + p + ')';
    };
    upd(); w.addEventListener('scroll', upd, { passive: true }); w.addEventListener('resize', upd);
  }

  /* ---------- testimonials: Swiper ---------- */
  var tsw = $('.testi .swiper');
  if (tsw && w.Swiper) {
    new w.Swiper(tsw, {
      slidesPerView: 1, spaceBetween: 16, speed: 700, watchOverflow: true, a11y: { enabled: true, prevSlideMessage: 'Previous story', nextSlideMessage: 'Next story' },
      keyboard: { enabled: true, onlyInViewport: true },
      navigation: { prevEl: '.testi__btn--prev', nextEl: '.testi__btn--next' },
      breakpoints: { 760: { slidesPerView: 2, spaceBetween: 18 }, 1100: { slidesPerView: 3, spaceBetween: 20 } }
    });
  }

  /* ---------- journey: sticky image follows the path in view ---------- */
  var stickyImgs = $$('.path-sticky img');
  stickyImgs.forEach(function (im, i) { im.setAttribute('data-path', String(i + 1)); });
  if (stickyImgs.length && 'IntersectionObserver' in w) {
    var po = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var n = en.target.getAttribute('data-path'); stickyImgs.forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-path') === n); }); }
      });
    }, { rootMargin: '-40% 0px -40% 0px' });
    $$('.path').forEach(function (p) { po.observe(p); });
  }

  /* ---------- policy table of contents highlight ---------- */
  var tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in w) {
    var to = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) tocLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    $$('.policy section[id]').forEach(function (s) { to.observe(s); });
  }

  /* ---------- page transition (curtain on internal navigation) ---------- */
  if (!reduce) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a'); if (!a) return;
      var href = a.getAttribute('href'); if (!href || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (href.charAt(0) !== '/' || href.indexOf('//') === 0) return;
      if (href.indexOf('#') !== -1 && href.split('#')[0] === w.location.pathname) return;
      if (/^\/(.*\.(pdf|zip|xml|txt))$/i.test(href)) return;
      e.preventDefault(); d.body.classList.add('is-leaving');
      setTimeout(function () { w.location.href = href; }, 520);
    });
    w.addEventListener('pageshow', function (e) { if (e.persisted) d.body.classList.remove('is-leaving'); });
  }

  /* ---------- magnetic buttons (fine pointers only) ---------- */
  if (!reduce && w.matchMedia && w.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.btn--primary, .btn--gold, .btn--light').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
  }


  /* ---------- forms ---------- */
  function fieldWrap(el) { return el.closest('.field') || el.closest('fieldset'); }
  function setErr(el, msg) {
    var wrap = fieldWrap(el); if (!wrap) return;
    wrap.classList.add('has-error');
    var e = $('.err', wrap); if (!e) { e = d.createElement('p'); e.className = 'err'; e.setAttribute('role', 'alert'); wrap.appendChild(e); }
    e.textContent = msg; el.setAttribute('aria-invalid', 'true');
  }
  function clearErr(form) {
    $$('.has-error', form).forEach(function (n) { n.classList.remove('has-error'); });
    $$('[aria-invalid]', form).forEach(function (n) { n.removeAttribute('aria-invalid'); });
  }
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, phoneRe = /^[0-9+()\-\s]{7,20}$/;

  var form = $('#enquiry-form');
  if (form) {
    var status = $('.form-status', form.parentNode);
    // prefill from approved URL parameters only
    var qs = new URLSearchParams(w.location.search);
    var sv = qs.get('service'), jr = qs.get('journey');
    var sel = $('select[name="service"]', form);
    if (sv && sel && $('option[value="' + CSS.escape(sv) + '"]', sel)) sel.value = sv;
    if (jr) { var rb = $('input[name="journey"][value="' + CSS.escape(jr) + '"]', form); if (rb) rb.checked = true; }
    $('input[name="ts"]', form).value = Date.now();
    // result of a plain (no-JS) submission
    var st = qs.get('status');
    function showStatus(kind, html) {
      status.className = 'form-status is-shown' + (kind === 'error' ? ' form-status--error' : '');
      status.innerHTML = html; status.setAttribute('tabindex', '-1'); status.focus();
    }
    var notConnected = 'Our enquiry form is not connected yet, so your message was <strong>not</strong> sent. Please reach us on <a href="https://wa.me/919078197145">WhatsApp</a> or at <a href="mailto:life@sacredenergy.in">life@sacredenergy.in</a>.';
    if (st === 'sent') { $('.thanks').classList.add('is-shown'); form.hidden = true; }
    else if (st === 'not_connected') showStatus('error', notConnected);
    else if (st && st !== 'sent') showStatus('error', 'We could not send your message just now. Please <a href="https://wa.me/919078197145">WhatsApp</a> or <a href="mailto:life@sacredenergy.in">email us</a>, and we will be glad to help.');

    form.addEventListener('submit', function (e) {
      e.preventDefault(); clearErr(form); status.className = 'form-status';
      var f = form.elements, bad = [];
      if (f.name.value.trim().length < 2) bad.push([f.name, 'Please share your name.']);
      if (!emailRe.test(f.email.value.trim())) bad.push([f.email, 'Please enter a valid email address.']);
      if (!phoneRe.test(f.phone.value.trim())) bad.push([f.phone, 'Please enter a valid phone or WhatsApp number.']);
      if (!$('input[name="journey"]:checked', form)) bad.push([$('input[name="journey"]', form), 'Please choose what brings you here today.']);
      if (!f.consent.checked) bad.push([f.consent, 'Please confirm that you agree to the Privacy Policy.']);
      if (bad.length) { bad.forEach(function (b) { setErr(b[0], b[1]); }); var first = bad[0][0]; (first.type === 'radio' ? $('input[name="journey"]', form) : first).focus(); return; }

      var btn = $('button[type="submit"]', form), label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending…'; form.setAttribute('aria-busy', 'true');
      var done = function () { btn.disabled = false; btn.textContent = label; form.removeAttribute('aria-busy'); };
      fetch(form.getAttribute('action'), { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (x) {} return { r: r, j: j }; }); })
        .then(function (o) {
          done();
          if (o.j && o.j.ok === true) { form.hidden = true; var t = $('.thanks'); t.classList.add('is-shown'); t.setAttribute('tabindex', '-1'); t.focus(); w.scrollTo({ top: t.getBoundingClientRect().top + w.scrollY - 120, behavior: reduce ? 'auto' : 'smooth' }); return; }
          if (o.j && o.j.errors) { Object.keys(o.j.errors).forEach(function (k) { var el = form.elements[k]; if (el) setErr(el.length && el[0] ? el[0] : el, o.j.errors[k]); }); return; }
          if (!o.j || o.r.status === 404 || o.r.status === 405 || o.r.status === 503) { showStatus('error', notConnected); return; }
          showStatus('error', 'We could not send your message just now. Please <a href="https://wa.me/919078197145">WhatsApp</a> or <a href="mailto:life@sacredenergy.in">email us</a> instead.');
        })
        .catch(function () { done(); showStatus('error', notConnected); });
    });
  }

  /* newsletter boxes */
  $$('form[data-newsletter]').forEach(function (nf) {
    nf.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.news__msg', nf), em = $('input[type="email"]', nf); msg.classList.remove('is-error');
      if (!emailRe.test(em.value.trim())) { msg.textContent = 'Please enter a valid email address.'; msg.classList.add('is-error'); em.focus(); return; }
      var b = $('button', nf); b.disabled = true; msg.textContent = 'Sending…';
      fetch(nf.getAttribute('action'), { method: 'POST', body: new FormData(nf), headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (j) { b.disabled = false; if (j.ok) { msg.textContent = j.message || 'Thank you. You are on the list.'; nf.reset(); } else { msg.textContent = j.message || 'Sign-up is not available right now.'; msg.classList.add('is-error'); } })
        .catch(function () { b.disabled = false; msg.textContent = 'Sign-up is not connected yet. Please email life@sacredenergy.in.'; msg.classList.add('is-error'); });
    });
  });
})();
