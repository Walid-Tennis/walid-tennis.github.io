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

  /* Rate card: `weekly` = one week, `both` = the total for both weeks.
     Keep pricing.html, index.html, faq.html, register.html and backend/Code.gs in step. */
  var PLANS = {
    performance: [
      { value: 'Performance — 5 days a week', weekly: 5000, both: 8999 },
      { value: 'Performance — 3 days a week', weekly: 3000, both: 5499 }
    ],
    junior: [
      { value: 'Junior — 3 days a week', weekly: 2100, both: 3999 },
      { value: 'Junior — 5 days a week', weekly: 3500, both: 6300 }
    ]
  };

  var form = document.getElementById('reg-form');
  if (form) {
    var priceOut = document.getElementById('price-out');
    var attendance = document.getElementById('attendance');
    var weeksBoxes = form.querySelectorAll('input[name="weeks"]');

    function currentGroup() {
      var g = form.querySelector('input[name="group"]:checked');
      if (!g) return null;
      return g.value.indexOf('Performance') === 0 ? 'performance' : 'junior';
    }

    function planFor(value, group) {
      var list = PLANS[group] || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].value === value) return list[i];
      }
      return null;
    }

    function weeksCount() {
      var n = 0;
      weeksBoxes.forEach(function (b) { if (b.checked) n += 1; });
      return n;
    }

    function rebuildPlans() {
      if (!attendance) return;
      var group = currentGroup();
      attendance.innerHTML = '';
      var blank = document.createElement('option');
      blank.value = '';
      blank.textContent = group ? 'Select attendance…' : 'Choose a group first';
      attendance.appendChild(blank);
      (PLANS[group] || []).forEach(function (p) {
        var o = document.createElement('option');
        o.value = p.value;
        o.textContent = p.value.split('— ')[1] + ' — EGP ' + p.weekly.toLocaleString('en-US') + ' per week · both weeks EGP ' + twoWeekTotal(p).toLocaleString('en-US');
        attendance.appendChild(o);
      });
      if (attendance.options.length > 1) attendance.selectedIndex = 1;
      recalc();
    }

    function twoWeekTotal(p) {
      return p.both;
    }

    function recalc() {
      var plan = planFor(attendance ? attendance.value : '', currentGroup());
      var w = weeksCount();
      if (!plan || !w) {
        if (priceOut) priceOut.textContent = 'Select a group, attendance and at least one week';
        return null;
      }
      var total = w === 2 ? plan.both : plan.weekly;
      if (priceOut) {
        priceOut.textContent = 'EGP ' + total.toLocaleString('en-US') + (w === 2 ? ' for both weeks' : ' for one week');
      }
      return { total: total };
    }

    var ageInput = document.getElementById('age');
    var phoneInput = document.getElementById('phone');
    var done = document.getElementById('reg-done');
    var button = form.querySelector('button[type="submit"]');
    var submission = { id: '', key: '' };

    // Arabic-Indic digits are common on Egyptian phone keyboards.
    function latinDigits(v) {
      return v.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) & 15); });
    }

    function validate() {
      var group = currentGroup();
      var age = Number(ageInput.value);
      var msg = '';
      if (ageInput.value && group === 'performance' && (age < 14 || age > 25)) msg = 'Performance is for ages 14 to 25.';
      if (ageInput.value && group === 'junior' && (age < 10 || age > 13)) msg = 'Junior is for ages 10 to 14.';
      ageInput.setCustomValidity(msg);
      weeksBoxes[0].setCustomValidity(weeksCount() ? '' : 'Choose at least one week.');
      var phone = latinDigits(phoneInput.value.trim());
      phoneInput.setCustomValidity(!phone || /^\+?[0-9 ()-]{8,20}$/.test(phone) ? '' : 'Enter a valid phone number.');
    }

    function update(e) {
      if (e.target.name === 'group' && e.type === 'change') rebuildPlans();
      else recalc();
      validate();
      if (done) done.hidden = true;
    }
    form.addEventListener('change', update);
    form.addEventListener('input', update);
    rebuildPlans();

    function collect() {
      var d = new FormData(form);
      var get = function (k) { return (d.get(k) || '').toString().trim(); };
      return {
        player: get('player'), age: get('age'), level: get('level'), experience: get('experience'),
        group: currentGroup(), attendance: get('attendance'), weeks: d.getAll('weeks'),
        parent: get('parent'), phone: latinDigits(get('phone')), email: get('email'),
        medical: get('medical'), emergency: get('emergency'), payment: get('payment'),
        consentWaiver: form.querySelector('#consent-waiver').checked,
        consentData: form.querySelector('#consent-data').checked,
        consentMedia: form.querySelector('#consent-media').checked,
        consentVersion: CONSENT_VERSION, website: get('website')
      };
    }

    function waUrl(lines) {
      return 'https://wa.me/' + CAMP_WA + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    function summary(data, total) {
      return [
        'Player: ' + data.player + ' (' + data.age + ')',
        'Group: ' + (data.group === 'performance' ? 'Performance (14–25)' : 'Junior Competitive (ages 10–14)'),
        'Attendance: ' + data.attendance,
        'Weeks: ' + data.weeks.join(' + '),
        'Estimated total: EGP ' + total.toLocaleString('en-US')
      ];
    }

    // Used when there is no backend, or saving failed: the message is then the only record.
    function fullMessage(data, total) {
      return ['RABWA TENNIS CAMP — registration', ''].concat(summary(data, total), [
        'Level: ' + data.level,
        'Years playing: ' + (data.experience || 'not given'),
        'Parent / guardian: ' + data.parent,
        'Phone: ' + data.phone,
        'Email: ' + data.email,
        'Medical notes: ' + (data.medical || 'none declared'),
        'Emergency contact: ' + data.emergency,
        'Payment method: ' + data.payment,
        'Waiver accepted: yes',
        'Data consent: yes',
        'Photo consent: ' + (data.consentMedia ? 'yes' : 'no'),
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
        var url = waUrl(fullMessage(data, calc.total));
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

      // A string body is sent as text/plain, which avoids a CORS preflight that Apps Script cannot answer.
      fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(data), signal: abort.signal })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.error);
          showResult('Registration saved. Reference ' + res.ref + '. Now tell us on WhatsApp.',
            waUrl(['RABWA TENNIS CAMP — registration ' + res.ref, ''].concat(summary(data, res.total))));
        })
        .catch(function () {
          showResult('We could not confirm that your registration was saved. Send it on WhatsApp instead.',
            waUrl(fullMessage(data, calc.total)));
        })
        .then(function () {
          clearTimeout(timer);
          button.disabled = false;
          button.textContent = 'Send on WhatsApp →';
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
