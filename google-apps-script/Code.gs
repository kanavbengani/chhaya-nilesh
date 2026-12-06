/**
 * Chhaya & Nilesh: wedding backend on Google Sheets + Google Drive.
 *
 * Setup (once, about 5 minutes; see README for screenshots-level detail):
 *   1. Create a new Google Sheet → Extensions → Apps Script → paste this file.
 *   2. Change ADMIN_PASSWORD below to something long and private.
 *   3. Run the `setup` function once (accept the permissions prompt).
 *   4. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 *   5. Put the web app URL in the site's .env.local as VITE_SHEETS_API_URL.
 *
 * Guests can only add rows and upload ID files. Reading data or editing the
 * invite list requires ADMIN_PASSWORD. ID files stay private in your Drive.
 */

const ADMIN_PASSWORD = 'change-this-to-a-long-private-password';
const FOLDER_NAME = 'Chhaya & Nilesh – Guest IDs';
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const DIETS = { veg: 'Vegetarian', half_jain: 'Half Jain', full_jain: 'Full Jain' };
const OK_MIME = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;

const SHEETS = {
  responses: {
    name: 'Responses',
    headers: [
      'Submitted at', 'Ref', 'Contact name', 'Phone', 'Email', 'From city', 'Party size', 'Guests',
      'Travel mode', 'Arrival date', 'Arrival time', 'Arrival flight/train', 'Arrival point',
      'Departure date', 'Departure time', 'Departure flight/train', 'Departure point',
      'Pickup needed', 'Drop needed', 'Notes', 'ID folder', 'Invite id', 'Raw JSON',
    ],
  },
  guests: {
    name: 'Guests',
    headers: ['Submitted at', 'Ref', 'Party contact', 'Party phone', 'Guest #', 'Name', 'Guest phone', 'Age group', 'Diet', 'ID type', 'ID files'],
  },
  invites: {
    name: 'Invites',
    headers: ['id', 'Name', 'Phone', 'Group', 'Notes', 'Sent at', 'Created at', 'Guests'],
  },
};

// ───────────────────────── entry points ─────────────────────────

function setup() {
  Object.keys(SHEETS).forEach(function (k) { sheet_(k); });
  const folder = rootFolder_();
  const ss = SpreadsheetApp.getActive();
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  Logger.log('Ready. ID folder: ' + folder.getUrl());
}

function doGet() {
  return json_({ ok: true, service: 'wedding-api' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const action = String(body.action || '');
    const handler = ACTIONS[action];
    if (!handler) throw new Error('Unknown action: ' + action);
    if (action.indexOf('admin.') === 0 && body.key !== ADMIN_PASSWORD) {
      Utilities.sleep(1500); // slow down password guessing
      return json_({ ok: false, auth: false, error: 'Wrong password' });
    }
    const result = handler(body) || {};
    result.ok = true;
    return json_(result);
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

// ───────────────────────── actions ─────────────────────────

const ACTIONS = {
  /** Guest: details for their personal invite link, used to pre-fill the form. */
  invite: function (b) {
    const id = String(b.id || '');
    if (!/^[\w-]{6,64}$/.test(id)) return { invite: null };
    const inv = readInvites_().filter(function (i) { return i.id === id; })[0];
    return { invite: inv ? { name: inv.name, phone: inv.phone, guests: inv.guests } : null };
  },

  /** Guest: upload one ID file into the submission's Drive folder. */
  upload: function (b) {
    if (!OK_MIME.test(b.mimeType || '')) throw new Error('Only photos or PDFs are allowed.');
    const bytes = Utilities.base64Decode(b.data || '');
    if (!bytes.length || bytes.length > MAX_FILE_BYTES) throw new Error('File is empty or over 10 MB.');
    const folder = submissionFolder_(String(b.folder || 'Unsorted').slice(0, 120));
    const name = String(b.fileName || 'id').replace(/[\\/:*?"<>|]/g, '-').slice(0, 120);
    const file = folder.createFile(Utilities.newBlob(bytes, b.mimeType, name));
    return { url: file.getUrl(), folderUrl: folder.getUrl() };
  },

  /** Guest: save the party's details (after files are uploaded). */
  submit: function (b) {
    const s = b.submission || {};
    if (!s.id || !s.contact || !s.contact.name || !s.guests || !s.guests.length) throw new Error('Incomplete submission.');
    const t = s.travel || {};
    const a = t.arrival || {};
    const d = t.departure || {};
    const now = new Date();
    const ref = String(s.id).slice(0, 8).toUpperCase();

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      sheet_('responses').appendRow([
        now, ref, s.contact.name, s.contact.phone, s.contact.email, s.contact.city, s.guests.length,
        s.guests.map(function (g) { return g.name; }).join(', '),
        t.mode, a.date, a.time, a.ref, a.point, d.date, d.time, d.ref, d.point,
        t.needsPickup ? 'Yes' : '', t.needsDrop ? 'Yes' : '', s.notes, s.folderUrl, s.inviteId,
        JSON.stringify(Object.assign({}, s, { submittedAt: now.toISOString() })),
      ].map(safe_));
      const gs = sheet_('guests');
      s.guests.forEach(function (g, i) {
        gs.appendRow([
          now, ref, s.contact.name, s.contact.phone, i + 1, g.name, g.phone || '', g.ageGroup,
          g.diet === 'other' ? 'Other: ' + (g.dietOther || '') : DIETS[g.diet] || g.diet, g.idType,
          (g.idFiles || []).map(function (f) { return f.url; }).join('\n'),
        ].map(safe_));
      });
    } finally {
      lock.releaseLock();
    }
    return { ref: ref };
  },

  /** Admin: everything the dashboard needs. */
  'admin.list': function () {
    const rs = sheet_('responses');
    const rawCol = SHEETS.responses.headers.indexOf('Raw JSON') + 1;
    const responses = [];
    if (rs.getLastRow() > 1) {
      rs.getRange(2, rawCol, rs.getLastRow() - 1, 1).getValues().forEach(function (r) {
        try { responses.push(JSON.parse(r[0])); } catch (e) {}
      });
    }
    return {
      responses: responses,
      invites: readInvites_(),
      settings: { template: PropertiesService.getScriptProperties().getProperty('TEMPLATE') || '' },
      sheetUrl: SpreadsheetApp.getActive().getUrl(),
      folderUrl: rootFolder_().getUrl(),
    };
  },

  /** Admin: add or update invites (matched by id). */
  'admin.saveInvites': function (b) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = sheet_('invites');
      const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
      const toAppend = [];
      (b.invites || []).forEach(function (inv) {
        const guests = (inv.guests || []).map(function (g) { return String(g).trim(); }).filter(String).join('\n');
        const row = [inv.id, inv.name, inv.phone, inv.group, inv.notes, inv.sentAt || '', inv.createdAt || new Date().toISOString(), guests].map(safe_);
        const at = ids.indexOf(String(inv.id));
        if (at >= 0) sh.getRange(at + 2, 1, 1, row.length).setValues([row]);
        else toAppend.push(row);
      });
      if (toAppend.length) sh.getRange(sh.getLastRow() + 1, 1, toAppend.length, toAppend[0].length).setValues(toAppend);
    } finally {
      lock.releaseLock();
    }
    return { invites: readInvites_() };
  },

  /** Admin: delete invites by id. */
  'admin.deleteInvites': function (b) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = sheet_('invites');
      const del = (b.ids || []).map(String);
      for (let r = sh.getLastRow(); r >= 2; r--) {
        if (del.indexOf(String(sh.getRange(r, 1).getValue())) >= 0) sh.deleteRow(r);
      }
    } finally {
      lock.releaseLock();
    }
    return { invites: readInvites_() };
  },

  /** Admin: save the WhatsApp invite message template. */
  'admin.saveSettings': function (b) {
    PropertiesService.getScriptProperties().setProperty('TEMPLATE', String((b.settings || {}).template || ''));
    return {};
  },
};

// ───────────────────────── helpers ─────────────────────────

function sheet_(key) {
  const def = SHEETS[key];
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(def.name);
  if (!sh) sh = ss.insertSheet(def.name);
  if (sh.getLastRow() > 0) {
    const width = sh.getLastColumn();
    if (width < def.headers.length) {
      const current = sh.getRange(1, 1, 1, width).getValues()[0].map(String);
      const isPrefix = current.every(function (h, i) { return h === def.headers[i]; });
      if (isPrefix) {
        sh.getRange(1, width + 1, 1, def.headers.length - width)
          .setValues([def.headers.slice(width)]).setFontWeight('bold');
      }
    }
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(def.headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, def.headers.length).setFontWeight('bold');
    if (key === 'invites') sh.hideColumns(1);
    if (key === 'responses') sh.hideColumns(def.headers.length);
  }
  return sh;
}

function readInvites_() {
  const sh = sheet_('invites');
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().map(function (r) {
    return {
      id: String(r[0]), name: String(r[1]), phone: String(r[2]), group: String(r[3]), notes: String(r[4]),
      sentAt: iso_(r[5]), createdAt: iso_(r[6]),
      guests: String(r[7] || '').split('\n').map(function (g) { return g.trim(); }).filter(String),
    };
  }).filter(function (i) { return i.id; });
}

function rootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) {}
  }
  const folder = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

function submissionFolder_(label) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const root = rootFolder_();
    const found = root.getFoldersByName(label);
    return found.hasNext() ? found.next() : root.createFolder(label);
  } finally {
    lock.releaseLock();
  }
}

// Keep text as text: stops phone numbers turning into numbers and blocks formula injection.
function safe_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date || typeof v === 'number') return v;
  const s = String(v);
  return /^[=+\-@0-9]/.test(s) ? "'" + s : s;
}

function iso_(v) {
  if (!v) return '';
  return v instanceof Date ? v.toISOString() : String(v);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
