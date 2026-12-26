/* RABWA Tennis Camp — minimal vanilla JS: nav toggle, WhatsApp registration, price calculation */

(function () {
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('main-nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') nav.classList.remove('open');
    });
  }

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // ---- registration form -> WhatsApp deep link -------------------------------
  // Nothing is stored server-side: the form composes a message and opens WhatsApp.
  var CAMP_WA = '201103660450';
  // Apps Script web app URL (see backend/SETUP.md). Empty = WhatsApp only, nothing is saved.
  var ENDPOINT = '';
  // Read the current backend address; if the file is missing the form falls back to WhatsApp.
  if (!ENDPOINT && window.fetch) {
    fetch('assets/backend.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (c) { if (c && typeof c.endpoint === 'string') ENDPOINT = c.endpoint; })
      .catch(function () {});
  }
  var CONSENT_VERSION = '2026-12-draft';
  var WEEKS = ['Week 1 (27–31 Dec 2026)', 'Week 2 (3–7 Jan 2027)'];

  /* Rate card: one day, three days, one week (5 days) and both weeks (10 days).
     Five days or more is charged at the lower daily rate. Meals only on the full day.
     Keep pricing.html, index.html, faq.html, register.html and backend/Code.gs in step. */
  var PLANS = {
    morning: [
      { value: 'Morning — 1 day', price: 700, days: 1 },
      { value: 'Morning — 3 days', price: 2100, days: 3 },
      { value: 'Morning — 5 days', price: 3150, days: 5 },
      { value: 'Morning — 10 days', price: 6300, days: 10 }
    ],
    evening: [
      { value: 'Evening — 1 day', price: 400, days: 1 },
      { value: 'Evening — 3 days', price: 1200, days: 3 },
      { value: 'Evening — 5 days', price: 1750, days: 5 },
      { value: 'Evening — 10 days', price: 3500, days: 10 }
    ],
    full: [
      { value: 'Full day — 1 day', price: 950, days: 1 },
      { value: 'Full day — 3 days', price: 2850, days: 3 },
      { value: 'Full day — 5 days', price: 4400, days: 5 },
      { value: 'Full day — 10 days', price: 8800, days: 10 }
    ]
  };
  var PERIOD_NAME = { morning: 'Morning', evening: 'Evening', full: 'Full day' };
  var PERIOD_TIME = { morning: '10:00 am – 1:30 pm', evening: '3:00 pm – 4:30 pm', full: '10:00 am – 4:30 pm' };
  var OPTIONS = [
    { days: 1, label: '1 day', span: 'single session', weeks: 1 },
    { days: 3, label: '3 days', span: 'any three days', weeks: 1 },
    { days: 5, label: '5 days', span: 'one week', weeks: 1 },
    { days: 10, label: '10 days', span: 'both weeks', weeks: 2 }
  ];
  var form = document.getElementById('reg-form');
  if (form) {
    var priceOut = document.getElementById('price-out');
    var planWrap = document.getElementById('plan-wrap');
    var planList = document.getElementById('plan-list');
    var phoneInput = document.getElementById('phone');
    var done = document.getElementById('reg-done');
    var button = form.querySelector('button[type="submit"]');
    var submission = { id: '', key: '' };

    function currentGroup() {
      var g = form.querySelector('input[name="group"]:checked');
      if (!g) return null;
      return g.value === 'Full day' ? 'full' : g.value.toLowerCase();
    }

    function optionByDays(days) {
      for (var i = 0; i < OPTIONS.length; i++) if (OPTIONS[i].days === Number(days)) return OPTIONS[i];
      return null;
    }

    function planFor(group, days) {
      var list = PLANS[group] || [];
      for (var i = 0; i < list.length; i++) if (list[i].days === Number(days)) return list[i];
      return null;
    }

    function priceFor(group, opt) {
      var p = planFor(group, opt.days);
      return p ? p.price : 0;
    }

    function selectedPlan() {
      var r = form.querySelector('input[name="plan"]:checked');
      return r ? optionByDays(r.value) : null;
    }

    function buildPlans() {
      var group = currentGroup();
      planList.innerHTML = '';
      if (!group) { planWrap.hidden = true; recalc(); return; }
      OPTIONS.forEach(function (o) {
        var label = document.createElement('label');
        label.className = 'opt';
        label.setAttribute('for', 'plan-' + o.days);
        var input = document.createElement('input');
        input.type = 'radio'; input.name = 'plan'; input.id = 'plan-' + o.days;
        input.value = o.days; input.required = true;
        label.appendChild(input);
        var price = priceFor(group, o);
        label.appendChild(document.createTextNode(
          o.label + ' — EGP ' + price.toLocaleString('en-US') +
          (o.days >= 5 ? ' (' + Math.round(price / o.days).toLocaleString('en-US') + '/day)' : '')));
        planList.appendChild(label);
      });
      planWrap.hidden = false;
      recalc();
    }

    function recalc() {
      var group = currentGroup(), opt = selectedPlan();
      if (!group) { if (priceOut) priceOut.textContent = 'Pick a group and a plan'; return null; }
      if (!opt) { if (priceOut) priceOut.textContent = 'Pick the days'; return null; }
      var total = priceFor(group, opt);
      if (priceOut) priceOut.textContent = 'EGP ' + total.toLocaleString('en-US') + ' · ' + opt.label + ', ' + opt.span;
      return { total: total, opt: opt };
    }

    // Arabic-Indic digits are common on Egyptian phone keyboards.
    function latinDigits(v) {
      return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) & 15); });
    }

    function validate() {
      var phone = latinDigits(phoneInput.value.trim());
      phoneInput.setCustomValidity(!phone || /^\+?[0-9 ()-]{8,20}$/.test(phone) ? '' : 'Enter a valid phone number.');
    }

    function update(e) {
      if (e.target.name === 'group') buildPlans();
      else recalc();
      validate();
      if (done) done.hidden = true;
    }
    form.addEventListener('change', update);
    form.addEventListener('input', update);
    buildPlans();

    function collect() {
      var d = new FormData(form);
      var get = function (k) { return (d.get(k) || '').toString().trim(); };
      var group = currentGroup(), opt = selectedPlan();
      var player = get('player'), phone = latinDigits(get('phone'));
      return {
        player: player, phone: phone, group: group,
        attendance: opt ? PERIOD_NAME[group] + ' — ' + opt.label : '',
        weeks: opt ? WEEKS.slice(0, opt.weeks) : [],
        age: '', level: '', experience: '', parent: player, email: '', medical: '',
        emergency: phone, payment: '',
        consentWaiver: true, consentData: true, consentMedia: false,
        consentVersion: CONSENT_VERSION, website: get('website')
      };
    }

    function waUrl(lines) {
      return 'https://wa.me/' + CAMP_WA + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    function summary(data, total, opt) {
      return [
        'Player: ' + data.player,
        'Period: ' + PERIOD_NAME[data.group] + ' (' + PERIOD_TIME[data.group] + ')',
        'Days: ' + (opt ? opt.label + ' · ' + opt.span : data.attendance),
        'Total: EGP ' + total.toLocaleString('en-US')
      ];
    }

    // Used when there is no backend, or saving failed: the message is then the only record.
    function fullMessage(data, total, opt) {
      return ['RABWA TENNIS CAMP — registration', ''].concat(summary(data, total, opt), [
        'Phone: ' + data.phone,
        'Waiver accepted: yes', 'Data consent: yes', 'Photo consent: no',
        'Consent version: ' + data.consentVersion,
        'Sent: ' + new Date().toISOString()
      ]);
    }

    function showResult(text, url) {
      if (!done) return;
      done.querySelector('.reg-status').textContent = text;
      done.querySelector('a.wa-link').href = url;
      done.hidden = false;
    }

    function newId() {
      return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      validate();
      if (!form.reportValidity()) return;

      var calc = recalc();
      if (!calc) return;
      var data = collect();

      if (!ENDPOINT) {
        var url = waUrl(fullMessage(data, calc.total, calc.opt));
        showResult('Send the WhatsApp message to finish. If WhatsApp did not open, use the link.', url);
        window.open(url, '_blank', 'noopener');
        return;
      }

      // Same details = same ID, so a retry cannot create a second row.
      var key = JSON.stringify(data);
      if (key !== submission.key) submission = { id: newId(), key: key };
      data.submissionId = submission.id;

      button.disabled = true;
      button.textContent = 'Saving…';
      var abort = new AbortController();
      var timer = setTimeout(function () { abort.abort(); }, 20000);

      fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(data), signal: abort.signal })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.error);
          showResult('Registration saved. Reference ' + res.ref + '. Now tell us on WhatsApp.',
            waUrl(['RABWA TENNIS CAMP — registration ' + res.ref, ''].concat(summary(data, res.total, calc.opt))));
        })
        .catch(function () {
          showResult('We could not confirm that your registration was saved. Send it on WhatsApp instead.',
            waUrl(fullMessage(data, calc.total, calc.opt)));
        })
        .then(function () {
          clearTimeout(timer);
          button.disabled = false;
          button.textContent = 'Register →';
        });
    });
  }
})();

// ---- scroll: a ball rolls along the header, and blocks rise into view --------
(function () {
  var header = document.querySelector('header.site');
  if (!header) return;
  header.insertAdjacentHTML('beforeend', '<div class="rally" aria-hidden="true"><i></i></div>');
  function roll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    header.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1) : 0);
  }
  addEventListener('scroll', roll, { passive: true });
  addEventListener('resize', roll);
  roll();

  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var seen = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.style.animationDelay = Math.min(n++, 4) * 70 + 'ms';
      e.target.classList.add('in');
    });
  }, { rootMargin: '250px 0px 250px 0px' });
  var items = [].slice.call(document.querySelectorAll('.sec-head, .cell, .card, .day, .photo'));
  items.forEach(function (el) {
    el.classList.add('rv');
    seen.observe(el);
  });
  // Safety net: anything the observer misses (fast jumps, odd browsers) is revealed on scroll or after a moment.
  function sweep() {
    items.forEach(function (el) {
      if (el.classList.contains('in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight * 1.1) { el.classList.add('in'); seen.unobserve(el); }
    });
  }
  addEventListener('scroll', sweep, { passive: true });
  setTimeout(sweep, 900);
  addEventListener('load', sweep);
})();
