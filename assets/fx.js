/* Home page interactions. All figures mirror program.html and pricing.html. */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // countdown, in Cairo time
  var days = Math.ceil((new Date('2026-12-27T00:00:00+02:00') - Date.now()) / 864e5), count = $('#countdown');
  if (count) {
    count.textContent = days > 0 ? days + (days === 1 ? ' day' : ' days') + ' to first serve' : 'The camp is on now';
    count.hidden = Date.now() > new Date('2027-01-08T00:00:00+02:00');
  }

  // period picker
  var PERIODS = [
    ['Morning', '3 h 30 min a day', 'Morning · 10:00 am – 1:30 pm', 'EGP 700 a day · 630 for 5+ days'],
    ['Evening', '1 h 30 min a day', 'Evening · 3:00 pm – 4:30 pm', 'EGP 400 a day · 350 for 5+ days'],
    ['Full day', '6 h 30 min a day', 'Full day · 10:00 am – 4:30 pm', 'EGP 950 a day · 880 for 5+ days · lunch included']
  ];
  var pbox = $('#fx-periods');
  if (pbox) {
    var pbtns = PERIODS.map(function (p) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = p[0];
      b.setAttribute('aria-pressed', String(p[0] === 'Full day'));
      b.onclick = function () {
        pbtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $('#fx-hours').textContent = p[1];
        $('#fx-group').textContent = p[2];
        $('#fx-price').textContent = p[3];
      };
      pbox.appendChild(b);
      return b;
    });
    pbtns[2].click();
  }

  // a row of toggle buttons that writes the picked item's text into `out`
  function picker(box, out, items, label, start) {
    box.textContent = '';
    var buttons = items.map(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      label(b, item);
      b.onclick = function () {
        buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        out.textContent = item[item.length - 1];
      };
      box.appendChild(b);
      return b;
    });
    buttons[start || 0].click();
  }

  // day timeline: [start, block, minutes, detail]
  var DAY = {
    'Morning': [['9:45 am', 'Check-in', 15, 'Sleep, soreness, energy and hydration check.'], ['10:00 am', 'Fitness', 90, 'Athletic development: movement skills, coordination, speed mechanics, injury prevention.'], ['11:30 am', 'Refuel', 15, 'Water, fruit and shade.'], ['11:45 am', 'Tennis', 90, 'Technical theme, tactical game and match play.'], ['1:15 pm', 'Cool-down', 15, 'Stretch, review and one target for tomorrow. Pick-up at 1:30 pm.']],
    'Evening': [['2:45 pm', 'Check-in', 15, 'Water bottle filled and a short warm-up.'], ['3:00 pm', 'Tennis', 75, 'Technical shape, patterns, scored drills and short sets.'], ['4:15 pm', 'Cool-down', 15, 'Stretch, review and pick-up at 4:30 pm.']],
    'Full day': [['9:45 am', 'Check-in', 15, 'Sleep, soreness, energy and hydration check.'], ['10:00 am', 'Fitness', 90, 'Athletic development: movement skills, coordination, speed mechanics, injury prevention.'], ['11:30 am', 'Refuel', 15, 'Water, fruit and shade.'], ['11:45 am', 'Tennis 1', 90, 'Technical theme and tactical work at the highest quality.'], ['1:15 pm', 'Cool-down', 15, 'Stretch and debrief.'], ['1:30 pm', 'Lunch', 90, 'Healthy meal provided, feet up, no training.'], ['3:00 pm', 'Tennis 2', 75, 'Patterns, live points and match play.'], ['4:15 pm', 'Cool-down', 15, 'Stretch, review and pick-up at 4:30 pm.']]
  };
  var tabs = $('#fx-tabs');
  if (tabs) picker(tabs, { set textContent(name) {
    picker($('#fx-line'), $('#fx-block'), DAY[name], function (b, i) {
      b.style.flexGrow = i[2];
      b.innerHTML = '<small>' + i[0] + '</small>' + i[1];
    }, 1);
  } }, Object.keys(DAY).map(function (k) { return [k]; }), function (b, i) { b.textContent = i[0]; });

  // load chart: [level 1-4, detail]
  var LOAD = [[2, 'Day 1, moderate: video baseline, movement screen, technical reset.'], [4, 'Day 2, high: first full conditioning block, serve and return load.'], [1, 'Day 3, light: individual technical work. A planned dip.'], [4, 'Day 4, high: tactics under fatigue and live points.'], [3, 'Day 5, match play: scored competition, then review.'], [2, 'Day 6, moderate: back after two rest days, mobility emphasis.'], [4, 'Day 7, high: the heaviest tennis day of the camp.'], [1, 'Day 8, light: technique and video review.'], [4, 'Day 9, high: match simulation under scoring pressure.'], [3, 'Day 10, competition: round robin and your 12-week plan.']];
  var chart = $('#fx-chart'), n = 0;
  if (chart) picker(chart, $('#fx-day'), LOAD, function (b, i) {
    b.style.setProperty('--h', i[0] * 25 + '%');
    b.className = 'l' + i[0];
    b.textContent = ++n;
    b.setAttribute('aria-label', i[1]);
  });

  // count the stats up when they scroll into view
  if (!still && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        var el = e.target, end = parseFloat(el.textContent), unit = el.textContent.replace(/[\d.]/g, ''), t0;
        requestAnimationFrame(function step(t) {
          var p = Math.min((t - (t0 = t0 || t)) / 1200, 1);
          el.textContent = (p < 1 ? Math.floor(end * p) : end) + unit;
          if (p < 1) requestAnimationFrame(step);
        });
      });
    });
    document.querySelectorAll('.stats b').forEach(function (b) { seen.observe(b); });
  }
})();