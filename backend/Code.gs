// RABWA registrations: Google Apps Script bound to a private Google Sheet. See SETUP.md.
var SHEET = 'Registrations';
var PLANS = {
  morning: { 'Morning — 1 day': 700, 'Morning — 3 days': 2100, 'Morning — 5 days': 3150, 'Morning — 10 days': 6300 },
  evening: { 'Evening — 1 day': 400, 'Evening — 3 days': 1200, 'Evening — 5 days': 1750, 'Evening — 10 days': 3500 },
  full: { 'Full day — 1 day': 950, 'Full day — 3 days': 2850, 'Full day — 5 days': 4400, 'Full day — 10 days': 8800 }
};
var WEEKS = ['Week 1 (27–31 Dec 2026)', 'Week 2 (3–7 Jan 2027)'];
var HEADERS = ['ref', 'submissionId', 'received', 'player', 'age', 'level', 'experience', 'group', 'attendance',
  'weeks', 'total', 'parent', 'phone', 'email', 'medical', 'emergency', 'payment',
  'consentWaiver', 'consentData', 'consentMedia', 'consentVersion'];
// field: [max length, required]
var TEXT = { submissionId: [40, 1], player: [80, 1], level: [60, 0], experience: [20, 0], group: [20, 1],
  attendance: [60, 1], parent: [80, 0], phone: [20, 1], email: [120, 0], medical: [1000, 0],
  emergency: [120, 0], payment: [40, 0], consentVersion: [30, 1] };

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var body = e.postData.contents;
    if (body.length > 8000) return reply({ ok: false, error: 'too large' });
    var d = JSON.parse(body);
    var error = check(d);
    if (error) return reply({ ok: false, error: error });

    lock.waitLock(10000);
    locked = true;
    var sheet = getSheet();
    var rows = sheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (rows[i][1] === d.submissionId) return reply({ ok: true, ref: rows[i][0], total: Number(rows[i][10]) });
    }
    if (tooMany('all', 20, 60) || tooMany('p' + d.phone.replace(/\D/g, ''), 6, 3600)) {
      return reply({ ok: false, error: 'busy' });
    }

    var total = PLANS[d.group][d.attendance];
    var ref = 'RB-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    var row = { ref: ref, received: new Date().toISOString(), total: total, weeks: d.weeks.join(' + ') };
    sheet.appendRow(HEADERS.map(function (h) {
      var v = h in row ? row[h] : d[h];
      // A leading apostrophe stores text as text: no formulas, phone numbers keep + and 0.
      return typeof v === 'string' ? "'" + v : v;
    }));
    return reply({ ok: true, ref: ref, total: total });
  } catch (err) {
    console.error(err.message);
    return reply({ ok: false, error: 'server' });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function check(d) {
  if (!d || typeof d !== 'object' || d.website) return 'rejected';
  for (var k in TEXT) {
    var v = d[k] === undefined ? '' : d[k];
    if (typeof v !== 'string' || v.length > TEXT[k][0] || (TEXT[k][1] && !v.trim())) return 'bad ' + k;
    d[k] = v.trim();
  }
  if (!PLANS.hasOwnProperty(d.group) || !PLANS[d.group].hasOwnProperty(d.attendance)) return 'bad plan';
  if (d.age === '' || d.age === null || d.age === undefined) {
    d.age = '';
  } else {
    d.age = Number(d.age);
    if (!(d.age % 1 === 0 && d.age >= 4 && d.age <= 99)) return 'bad age';
  }
  if (!Array.isArray(d.weeks) || !d.weeks.length || d.weeks.length > 2 ||
      d.weeks.some(function (w, i) { return WEEKS.indexOf(w) < 0 || d.weeks.indexOf(w) !== i; })) return 'bad weeks';
  if (!/^\+?[0-9 ()-]{8,20}$/.test(d.phone)) return 'bad phone';
  if (d.consentWaiver !== true || d.consentData !== true) return 'consent required';
  d.consentMedia = d.consentMedia === true;
  return '';
}

function tooMany(key, limit, seconds) {
  var cache = CacheService.getScriptCache();
  var k = key + ':' + Math.floor(Date.now() / (seconds * 1000));
  var n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), seconds);
  return n > limit;
}

function getSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Data deletion request: set the reference here, then run this from the Apps Script editor.
function deleteOne() {
  var ref = 'RB-XXXXXXXX';
  var sheet = getSheet();
  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i > 0; i--) if (rows[i][0] === ref) sheet.deleteRow(i + 1);
}
