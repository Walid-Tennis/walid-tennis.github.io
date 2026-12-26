// npm i --no-save jsdom@24.1.0 && node tests/test.js
const { JSDOM } = require('jsdom'), fs = require('fs'), path = require('path'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// Backend with stand-ins for the Google services.
const rows = [], cache = {};
const sheet = { getLastRow: () => rows.length, getDataRange: () => ({ getValues: () => rows }),
  appendRow: r => rows.push(r.map(v => typeof v === 'string' ? v.replace(/^'/, '') : v)) };
const api = new Function('SpreadsheetApp', 'LockService', 'CacheService', 'Utilities', 'ContentService',
  read('backend/Code.gs') + ';return {doPost, PLANS}')(
  { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }) },
  { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  { getScriptCache: () => ({ get: k => cache[k], put: (k, v) => { cache[k] = v; } }) },
  { getUuid: () => require('crypto').randomUUID() },
  { MimeType: {}, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) });
const post = d => api.doPost({ postData: { contents: JSON.stringify(d) } });

async function page(endpoint, fetchImpl) {
  const w = new JSDOM(read('register.html'), { runScripts: 'outside-only' }).window;
  const q = s => w.document.querySelector(s);
  w.open = () => {}; w.fetch = fetchImpl; w.AbortController = AbortController;
  w.eval(read('assets/app.js').replace("var ENDPOINT = '';", `var ENDPOINT = '${endpoint}';`));
  const fire = (s, t = 'change') => q(s).dispatchEvent(new w.Event(t, { bubbles: true, cancelable: true }));
  const fill = (period, days, name = 'Player One', phone = '01103660450') => {
    q('#player').value = name; q('#phone').value = phone;
    if (period) {
      const sel = { morning: '#g1', evening: '#g2', full: '#g3' }[period];
      q(sel).checked = true; fire(sel);
    }
    if (days) { q('#plan-' + days).checked = true; fire('#plan-' + days); }
  };
  const submit = async () => { fire('#reg-form', 'submit'); await new Promise(r => setTimeout(r, 20)); };
  return { q, fill, submit };
}
const link = p => decodeURIComponent(p.q('a.wa-link').href);

(async () => {
  let sent = 0;
  const server = async (u, o) => { sent++; const r = post(JSON.parse(o.body)); return { json: async () => r }; };

  // A name and a number with no period or no plan must not submit.
  const empty = await page('x', server); empty.fill(null, null, 'No Plan'); await empty.submit();
  assert.strictEqual(sent, 0, 'no period or plan must not submit');
  assert(empty.q('#plan-wrap').hidden, 'plan list hidden until a period is picked');
  const noPlan = await page('x', server); noPlan.fill('morning', null, 'No Plan');
  assert(!noPlan.q('#plan-wrap').hidden, 'plan list appears once a period is picked');
  await noPlan.submit();
  assert.strictEqual(sent, 0, 'period without a plan must not submit');

  // Morning, five days: charged at the 5+ daily rate.
  const p = await page('x', server); p.fill('morning', 5);
  assert(p.q('#plan-list').textContent.includes('1 day — EGP 700'));
  assert(p.q('#plan-list').textContent.includes('5 days — EGP 3,150 (630/day)'));
  assert.strictEqual(p.q('#price-out').textContent, 'EGP 3,150 · 5 days, one week');
  await p.submit(); await p.submit();
  assert.strictEqual(rows.length, 2, 'header + one row despite two taps');
  assert.strictEqual(rows[1][10], 3150);
  assert.strictEqual(rows[1][12], '01103660450');
  assert(link(p).includes(rows[1][0]) && link(p).includes('5 days'));

  // Full day, ten days.
  const full = await page('x', server); full.fill('full', 10);
  assert(full.q('#plan-list').textContent.includes('10 days — EGP 8,800 (880/day)'));
  assert.strictEqual(full.q('#price-out').textContent, 'EGP 8,800 · 10 days, both weeks');

  // Evening is the cheapest period.
  const eve = await page('x', server); eve.fill('evening', 1);
  assert.strictEqual(eve.q('#price-out').textContent, 'EGP 400 · 1 day, single session');

  // Offline: falls back to the WhatsApp message.
  const down = await page('x', async () => { throw new Error('offline'); });
  down.fill('evening', 3); await down.submit();
  assert(down.q('.reg-status').textContent.includes('could not confirm'));
  assert(link(down).includes('Phone: 01103660450') && link(down).includes('Period: Evening'));

  // No backend at all: the message is the only record.
  const wa = await page('', null); wa.fill('full', 10); await wa.submit();
  assert(link(wa).includes('Data consent: yes') && link(wa).includes('Total: EGP 8,800'));

  const good = { submissionId: 'a', player: 'A', age: '15', level: 'x', group: 'full',
    attendance: 'Full day — 5 days', weeks: ['Week 1 (27–31 Dec 2026)'], parent: 'P', phone: '+201103660450',
    emergency: 'E', payment: 'Cash', consentVersion: 'v', consentWaiver: true, consentData: true };
  for (const bad of [{ weeks: [] }, { age: '3' }, { group: '__proto__' }, { attendance: 'toString' },
    { consentData: false }, { website: 'spam' }, { player: 'x'.repeat(81) }]) {
    assert.strictEqual(post({ ...good, ...bad }).ok, false, JSON.stringify(bad));
  }
  assert.strictEqual(post(good).total, 4400, 'Full day, 5 days');

  // The short form payload: name, phone, group and plan only — no age, level, payment.
  const short = { submissionId: 'b', player: 'Short Form', phone: '+20 100 123 4567', group: 'morning',
    attendance: 'Morning — 10 days', weeks: ['Week 1 (27–31 Dec 2026)', 'Week 2 (3–7 Jan 2027)'],
    age: '', level: '', parent: 'Short Form', email: '', medical: '', emergency: '+20 100 123 4567',
    payment: '', consentWaiver: true, consentData: true, consentMedia: false, consentVersion: 'v' };
  const saved = post(short);
  assert.strictEqual(saved.ok, true, 'short payload accepted');
  assert.strictEqual(saved.total, 6300, 'Morning 10 days');


  // Browser and server must agree on prices.
  const js = read('assets/app.js');
  Object.entries(api.PLANS).forEach(([group, plans]) => Object.entries(plans).forEach(([name, price]) => {
    const days = Number(name.split(' — ')[1].split(' ')[0]);
    assert(js.includes(`value: '${name}', price: ${price}, days: ${days} }`), name);
  }));
  console.log('all tests passed');
})().catch(e => { console.error(e); process.exit(1); });
