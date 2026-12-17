/* Marlow: nav, hero switcher, quiz, booking, contact. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = window.MARLOW;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static/.test(location.search);
  if (reduce) document.documentElement.classList.add('static');
  const gbp = n => '£' + n.toLocaleString('en-GB');
  const svc = slug => D.services.find(s => s.slug === slug);
  const doc = id => D.doctors.find(d => d.id === id);
  const qs = new URLSearchParams(location.search);

  /* mobile menu */
  const menu = $('#menu'), burger = $('.burger');
  if (menu && burger) {
    const set = o => { menu.classList.toggle('open', o); menu.setAttribute('aria-hidden', !o); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; if (o) setTimeout(() => $('.menu-close', menu).focus(), 30); else burger.focus(); };
    burger.addEventListener('click', () => set(true));
    $('.menu-close', menu).addEventListener('click', () => set(false));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); else if (e.target === menu) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) set(false); });
    addEventListener('scroll', () => { if (menu.classList.contains('open')) set(false); }, { passive: true });
  }

  /* hero switcher (stillmind): 4 layers, 1000 ms cross-fade, ignore clicks while fading */
  const hero = $('#hero');
  if (hero) {
    const layers = $$('.layer', hero), btns = $$('.switch button', hero), lightIdx = +hero.dataset.light;
    const badge = $('#h-badge'), sub = $('#h-sub');
    let cur = 0, busy = false, timer;
    const go = i => {
      if (i === cur || busy) return;
      busy = true; setTimeout(() => busy = false, reduce ? 0 : 1000);
      layers[cur].classList.remove('on'); layers[i].classList.add('on');
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      hero.classList.toggle('light', i === lightIdx);
      cur = i; badge.textContent = D.hero[i].badge; sub.textContent = D.hero[i].sub;
    };
    btns.forEach((b, i) => b.addEventListener('click', () => { clearInterval(timer); go(i); }));
    /* images beyond the first load once the page is idle */
    layers.forEach(l => { const im = $('img', l); im.loading = 'eager'; });
    const form = $('#h-form'), mail = $('#h-mail'), err = $('#h-err');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = mail.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { err.textContent = 'Please enter a valid email address.'; mail.focus(); return; }
      location.href = 'book.html?service=' + D.hero[cur].slug + '&email=' + encodeURIComponent(v);
    });
  }

  /* quiz */
  const quiz = $('#quiz');
  if (quiz) {
    const Q = [
      { t: 'What would you\u00a0most like help\u00a0with?', o: [['Dull, uneven or sensitive skin', 'skin'], ['Sun marks, texture or unwanted hair', 'laser'], ['Lines or lost volume in the face', 'injectables'], ['Skin that is dry, thin or recovering', 'recovery'], ['Firmness on the body', 'body']] },
      { t: 'How much recovery time is\u00a0realistic for\u00a0you?', o: [['None, I need to be at work tomorrow', 'none'], ['A day or two of redness is fine', 'some'], ['Time is not an issue', 'any']] },
      { t: 'Have you had clinic treatments\u00a0before?', o: [['No, this is my first', 'new'], ['A few', 'some'], ['Regularly', 'reg']] },
    ];
    let step = 0, ans = [];
    const render = () => {
      if (step < Q.length) {
        const q = Q[step];
        quiz.innerHTML = `<p class="q-step">Question ${step + 1} of 3</p><h3 class="q-title">${q.t}</h3><div class="q-opts">${q.o.map((o, i) => `<button type="button" data-v="${o[1]}">${o[0]}</button>`).join('')}</div>${step ? '<button class="q-back" type="button">Back</button>' : ''}<div class="q-bar"><i style="width:${(step / 3) * 100}%"></i></div>`;
        $$('.q-opts button', quiz).forEach(b => b.addEventListener('click', () => { ans[step] = b.dataset.v; step++; render(); const f = $('.q-title,.q-res h3', quiz); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }));
        const bk = $('.q-back', quiz); if (bk) bk.addEventListener('click', () => { step--; render(); });
      } else {
        let slug = ans[0];
        const s = svc(slug);
        let note = 'Your doctor will confirm this at a consultation.';
        if (ans[1] === 'none' && (slug === 'laser' || slug === 'injectables')) note = 'You said you need no downtime. Expect mild redness or small marks for a day or two, so plan around a free evening.';
        if (ans[2] === 'new') note += ' As a first-time patient you would start with a 30-minute consultation.';
        const d = s.doctors.map(id => doc(id).name).join(' or ');
        quiz.innerHTML = `<div class="q-res"><p class="q-step">Our suggestion</p><h3 tabindex="-1">${s.name}</h3><ul class="facts"><li><b>Price</b>from ${gbp(s.from)}</li><li><b>Each visit</b>${s.duration}</li><li><b>Downtime</b>${s.downtime}</li><li><b>With</b>${d}</li></ul><div class="q-actions"><a class="btn btn-rose" href="book.html?service=${s.slug}">Book a visit <span class="arrow">&rarr;</span></a><a class="btn btn-line" href="${s.slug}.html">Read more</a></div><p class="q-note">${note}</p><button class="q-back" type="button" id="q-prev">Change my answers</button> <button class="q-back" type="button" id="q-redo">Start again</button></div><div class="q-bar"><i style="width:100%"></i></div>`;
        $('#q-prev', quiz).addEventListener('click', () => { step = 2; render(); });
        $('#q-redo', quiz).addEventListener('click', () => { step = 0; ans = []; render(); });
      }
    };
    render();
  }

  /* prices: open the section named in the hash */
  const openHash = () => { const el = location.hash && $(location.hash); if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView({ block: 'start' }); } };
  if ($('.pgrp')) { openHash(); addEventListener('hashchange', openHash); }

  /* validation helpers */
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const phoneOk = v => v.replace(/[\s()-]/g, '').match(/^(\+?44|0)\d{9,10}$/);
  const bad = (el, on) => el.closest('.field').classList.toggle('bad', on);

  /* booking */
  const flow = $('#flow');
  if (flow) {
    const st = { service: null, doctor: null, date: null, time: null };
    const stepEl = n => $('#s' + n);
    const open = n => stepEl(n).classList.remove('off');
    const close = n => stepEl(n).classList.add('off');
    const cs = $('#c-service'), cd = $('#c-doctor'), days = $('#c-days'), times = $('#c-times'), hint = $('#t-hint');
    cs.innerHTML = D.services.map(s => `<button type="button" class="choice" aria-pressed="false" data-v="${s.slug}">${s.name}<small>from ${gbp(s.from)} · ${s.duration}</small></button>`).join('');
    const hash = str => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
    const slotsFor = (docId, d) => {
      const dd = doc(docId); const dow = d.getDay();
      if (!dd.days.includes(dow)) return [];
      const md = d.getMonth() * 100 + d.getDate(); if (md === 1125 || md === 1126 || md === 0) return [];
      const key = docId + d.toISOString().slice(0, 10);
      const all = []; const end = dow === 6 ? 13 : 17;
      for (let h = 9; h <= end; h++) for (const m of ['00', '30']) { if (h === end && m === '30') continue; if (h === 13 && m === '00') continue; all.push(String(h).padStart(2, '0') + ':' + m); }
      return all.map(t => ({ t, free: hash(key + t) % 100 > 38 }));
    };
    const fmtDay = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const pick = (group, btn) => $$('[aria-pressed]', group).forEach(b => b.setAttribute('aria-pressed', b === btn));
    const summary = () => {
      const s = st.service && svc(st.service), d = st.doctor && doc(st.doctor);
      const row = (k, v) => `<div><dt>${k}</dt><dd class="${v ? '' : 'empty'}">${v || 'Not chosen yet'}</dd></div>`;
      $('#sum-l').innerHTML = row('Treatment', s && s.name) + row('Clinician', d && d.name) + row('When', st.date && st.time && fmtDay(st.date) + ', ' + st.time) + row('Price', s && 'from ' + gbp(s.from)).replace('<dd class="">from','<dd class="price">from');
    };
    const chooseService = slug => {
      st.service = slug; st.doctor = null; st.date = null; st.time = null;
      pick(cs, $(`[data-v="${slug}"]`, cs));
      const s = svc(slug);
      cd.innerHTML = s.doctors.map(id => { const d = doc(id); return `<button type="button" class="choice" aria-pressed="false" data-v="${id}">${d.name}<small>${d.role}</small></button>`; }).join('');
      $$('.choice', cd).forEach(b => b.addEventListener('click', () => chooseDoctor(b.dataset.v)));
      open(2); close(3); close(4); days.innerHTML = ''; times.innerHTML = ''; hint.textContent = 'Choose a clinician first.'; summary();
      if (s.doctors.length === 1) chooseDoctor(s.doctors[0]);
    };
    const chooseDoctor = id => {
      st.doctor = id; st.date = null; st.time = null; pick(cd, $(`[data-v="${id}"]`, cd));
      const out = []; const t0 = new Date(); t0.setHours(12, 0, 0, 0);
      for (let i = 1; out.length < 15 && i <= 21; i++) { const d = new Date(t0); d.setDate(t0.getDate() + i); if (slotsFor(id, d).some(s => s.free)) out.push(d); }
      days.innerHTML = out.map((d, i) => `<button type="button" class="day" aria-pressed="false" data-i="${i}">${d.toLocaleDateString('en-GB', { weekday: 'short' })}<small>${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}</small></button>`).join('');
      $$('.day', days).forEach((b, i) => b.addEventListener('click', () => chooseDay(out[i], b)));
      times.innerHTML = ''; hint.textContent = 'Choose a day.'; open(3); close(4); summary();
    };
    const chooseDay = (d, btn) => {
      st.date = d; st.time = null; pick(days, btn);
      times.innerHTML = slotsFor(st.doctor, d).map(s => `<button type="button" class="time" aria-pressed="false" data-t="${s.t}" ${s.free ? '' : 'disabled'}>${s.t}</button>`).join('');
      hint.textContent = 'Crossed-out times are taken.';
      $$('.time', times).forEach(b => b.addEventListener('click', () => { st.time = b.dataset.t; pick(times, b); open(4); summary(); if (innerWidth < 900) stepEl(4).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }));
      close(4); summary();
    };
    $$('.choice', cs).forEach(b => b.addEventListener('click', () => chooseService(b.dataset.v)));
    summary();
    if (qs.get('email')) $('#f-email').value = qs.get('email');
    if (qs.get('doctor') && doc(qs.get('doctor')) && !qs.get('service')) {
      const first = D.services.find(s => s.doctors.includes(qs.get('doctor')));
      if (first) { chooseService(first.slug); if (svc(first.slug).doctors.includes(qs.get('doctor'))) chooseDoctor(qs.get('doctor')); }
    }
    if (qs.get('service') && svc(qs.get('service'))) { chooseService(qs.get('service')); if (qs.get('doctor') && svc(qs.get('service')).doctors.includes(qs.get('doctor'))) chooseDoctor(qs.get('doctor')); }

    const form = $('#s4');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = $('#f-name'), p = $('#f-phone'), m = $('#f-email'), c = $('input[name=consent]', form);
      const r = [!n.value.trim(), !phoneOk(p.value.trim()), !emailOk(m.value.trim())];
      bad(n, r[0]); bad(p, r[1]); bad(m, r[2]);
      $('#f-consent').classList.toggle('bad', !c.checked);
      if (r.some(Boolean) || !c.checked) { const first = [n, p, m].find((el, i) => r[i]) || c; first.focus(); return; }
      const s = svc(st.service), d = doc(st.doctor);
      $('#done-l').innerHTML = [['Treatment', s.name], ['Clinician', d.name], ['When', fmtDay(st.date) + ', ' + st.time], ['Name', n.value.trim().replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))], ['We will email', m.value.trim().replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      flow.classList.add('hidden'); $('#sum').classList.add('hidden'); const dn = $('#done'); dn.classList.remove('hidden'); dn.focus(); dn.scrollIntoView({ block: 'start' });
    });
    $('#change').addEventListener('click', () => { $('#done').classList.add('hidden'); flow.classList.remove('hidden'); $('#sum').classList.remove('hidden'); $('#f-name').focus(); });
    $$('input', form).forEach(i => i.addEventListener('input', () => { const f = i.closest('.field'); if (f) f.classList.remove('bad'); }));
  }

  /* contact */
  const cform = $('#cform');
  if (cform) {
    cform.addEventListener('submit', e => {
      e.preventDefault();
      const n = $('#c-name'), m = $('#c-email'), g = $('#c-msg'), c = $('input[name=consent]', cform);
      const r = [!n.value.trim(), !emailOk(m.value.trim()), g.value.trim().length < 5];
      bad(n, r[0]); bad(m, r[1]); bad(g, r[2]); $('#c-consent').classList.toggle('bad', !c.checked);
      if (r.some(Boolean) || !c.checked) { ([n, m, g].find((el, i) => r[i]) || c).focus(); return; }
      cform.classList.add('hidden'); const ok = $('#c-ok'); ok.classList.remove('hidden'); ok.focus();
    });
    $('#c-again').addEventListener('click', () => { cform.reset(); cform.classList.remove('hidden'); $('#c-ok').classList.add('hidden'); $('#c-name').focus(); });
  }
})();

/* ---------- согласие на cookies и карта Google (карта грузится только после согласия) ---------- */
(function () {
  'use strict';
  var KEY = 'marlow-consent';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var mem = null;
  function get() { try { var v = localStorage.getItem(KEY); return v ? JSON.parse(v) : mem; } catch (e) { return mem; } }
  function set(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* приватный режим */ } }
  var pl = $('a[href*="privacy.html"]'), base = pl ? pl.getAttribute('href').replace(/privacy\.html.*$/, '') : '';

  // баннер на каждой странице сайта
  var bar = $('[data-consent-bar]');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'gm-bar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-labelledby', 'gm-bar-t'); bar.setAttribute('data-consent-bar', ''); bar.hidden = true;
    bar.innerHTML = '<p id="gm-bar-t"><strong>Cookies.</strong> The site works without them. Maps and&nbsp;other embedded content come from Google and&nbsp;set their own cookies. <a href="' + base + 'privacy.html#cookies">Details</a></p><div class="gm-bar__b"><button class="gm-b gm-b--ghost" type="button" data-consent="necessary">Necessary only</button><button class="gm-b" type="button" data-consent="all">Accept all</button></div>';
    document.body.appendChild(bar);
  }

  // «Cookie settings» в подвале: после последней ссылки на политику конфиденциальности в каждом блоке подвала
  if (!$('[data-consent-open]')) {
    var done = [];
    $$('footer a[href*="privacy.html"], .sheet__sm a[href*="privacy.html"]').forEach(function (a) {
      var host = a.closest('footer, .sheet__sm'); if (!host) return;
      var group = $$('a[href*="privacy.html"]', host), last = group[group.length - 1];
      if (a !== last || done.indexOf(host) > -1) return; done.push(host);
      var b = document.createElement('button'); b.type = 'button'; b.className = 'gm-cs'; b.setAttribute('data-consent-open', ''); b.textContent = 'Cookie settings';
      var li = a.closest('li');
      if (li) { var n = document.createElement('li'); n.appendChild(b); li.parentNode.insertBefore(n, li.nextSibling); }
      else { a.parentNode.insertBefore(b, a.nextSibling); if (a.parentNode.tagName === 'P' && /·/.test(a.parentNode.textContent)) a.parentNode.insertBefore(document.createTextNode(' · '), b); }
    });
  }

  function mapSrc(m) { return 'https://www.google.com/maps?q=' + encodeURIComponent(m.getAttribute('data-gmap-q')) + '&output=embed'; }
  function sync() {
    var c = get(), on = !!(c && c.maps);
    bar.hidden = !!c;
    $$('[data-gmap]').forEach(function (m) {
      var frame = $('[data-gmap-frame]', m), ph = $('[data-gmap-ph]', m), f = $('iframe', frame);
      if (on) {
        if (f && f.getAttribute('src') !== mapSrc(m)) { f.remove(); f = null; }
        if (!f) {
          f = document.createElement('iframe'); f.src = mapSrc(m); f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
          f.title = m.getAttribute('data-gmap-title') || 'Map'; f.allowFullscreen = true; frame.appendChild(f);
        }
      } else if (f) f.remove();
      frame.hidden = !on; ph.hidden = on;
    });
  }
  $$('[data-consent]').forEach(function (b) { b.addEventListener('click', function () { set({ maps: b.getAttribute('data-consent') === 'all' }); sync(); }); });
  $$('[data-gmap-show]').forEach(function (b) { b.addEventListener('click', function () { set({ maps: true }); sync(); }); });
  $$('[data-consent-open]').forEach(function (b) { b.addEventListener('click', function () { bar.hidden = false; var f = $('button', bar); if (f) f.focus(); }); });
  // для карт, у которых адрес меняется (список магазинов)
  window.GMap = { setQuery: function (m, q, title, href) { m.setAttribute('data-gmap-q', q); if (title) m.setAttribute('data-gmap-title', title); var a = $('[data-gmap-link]', m); if (a) a.href = href || ('https://www.google.com/maps?q=' + encodeURIComponent(q)); sync(); } };
  sync();
})();
