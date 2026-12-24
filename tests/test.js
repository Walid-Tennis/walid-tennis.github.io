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
  const fill = (age, weeks) => {
    Object.entries({ player: '=HYPERLINK("x")', age, experience: '4', parent: 'P', phone: '01103660450', emergency: 'E' })
      .forEach(([k, v]) => { q('#' + k).value = v; });
    q('#level').selectedIndex = 1; q('#payment').selectedIndex = 1;
    q('#g2').checked = true; fire('#g2');
    weeks.forEach(i => { q(i).checked = true; fire(i); });
    q('#consent-waiver').checked = q('#consent-data').checked = true;
  };
  const submit = async () => { fire('#reg-form', 'submit'); await new Promise(r => setTimeout(r, 20)); };
  return { q, fill, submit };
}
const link = p => decodeURIComponent(p.q('a.wa-link').href);

(async () => {
  let sent = 0;
  const server = async (u, o) => { sent++; const r = post(JSON.parse(o.body)); return { json: async () => r }; };

  for (const [age, weeks] of [['10', []], ['22', ['#w1']]]) {
    const p = await page('x', server); p.fill(age, weeks); await p.submit();
  }
  assert.strictEqual(sent, 0, 'no week or wrong age must not submit');

  const p = await page('x', server); p.fill('10', ['#w1', '#w2']);
  await p.submit(); await p.submit();
  assert.strictEqual(rows.length, 2, 'header + one row despite two taps');
  assert.strictEqual(rows[1][10], 3999);
  assert.strictEqual(rows[1][12], '01103660450');
  assert(link(p).includes(rows[1][0]) && !link(p).includes('Medical'));

  const down = await page('x', async () => { throw new Error('offline'); });
  down.fill('10', ['#w1']); await down.submit();
  assert(down.q('.reg-status').textContent.includes('could not confirm'));
  assert(link(down).includes('Years playing: 4') && link(down).includes('Medical'));

  const wa = await page('', null); wa.fill('10', ['#w1']); await wa.submit();
  assert(link(wa).includes('Data consent: yes'));

  const good = { submissionId: 'a', player: 'A', age: '15', level: 'x', group: 'performance',
    attendance: 'Performance — 5 days a week', weeks: ['Week 1 (27–31 Dec 2026)'], parent: 'P', phone: '+201103660450',
    emergency: 'E', payment: 'Cash', consentVersion: 'v', consentWaiver: true, consentData: true };
  for (const bad of [{ weeks: [] }, { age: '13' }, { group: '__proto__' }, { attendance: 'toString' },
    { consentData: false }, { website: 'spam' }, { player: 'x'.repeat(81) }]) {
    assert.strictEqual(post({ ...good, ...bad }).ok, false, JSON.stringify(bad));
  }
  assert.strictEqual(post(good).total, 4500);

  // Browser and server must agree on prices.
  const js = read('assets/app.js');
  Object.values(api.PLANS).forEach(g => Object.entries(g).forEach(([name, [weekly, both]]) =>
    assert(js.includes(`value: '${name}', weekly: ${weekly}, both: ${both} }`), name)));
  console.log('all tests passed');
})().catch(e => { console.error(e); process.exit(1); });
