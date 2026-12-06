// Talks to the Google Apps Script web app (Sheets + Drive).
// With no URL configured, a localStorage "demo" backend is used instead so the
// site and admin view can be tried out; nothing leaves the browser in that case.

const API_URL = import.meta.env.VITE_SHEETS_API_URL
export const isConfigured = Boolean(API_URL)

export class ApiError extends Error {
  constructor(message, { auth = false } = {}) {
    super(message)
    this.auth = auth
  }
}

async function remote(action, payload = {}) {
  let res
  try {
    // text/plain keeps this a "simple" request, so no CORS preflight (Apps Script can't answer one).
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
    })
  } catch {
    throw new ApiError('Network problem. Please check your connection and try again.')
  }
  let data
  try {
    data = await res.json()
  } catch {
    throw new ApiError('The server sent an unexpected response. Please try again.')
  }
  if (!data.ok) throw new ApiError(data.error || 'Something went wrong.', { auth: data.auth === false })
  return data
}

// ───────── demo backend (localStorage) ─────────
const DB_KEY = 'wedding-demo-db'
const load = () => JSON.parse(localStorage.getItem(DB_KEY) || '{"responses":[],"invites":[],"settings":{}}')
const save = (db) => localStorage.setItem(DB_KEY, JSON.stringify(db))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const demo = {
  async invite({ id }) {
    await wait(300)
    const inv = load().invites.find((i) => i.id === id)
    return { invite: inv ? { name: inv.name, phone: inv.phone, guests: inv.guests || [] } : null }
  },
  async upload({ fileName }) {
    await wait(250)
    return { url: '#demo-' + encodeURIComponent(fileName), folderUrl: '#demo-folder' }
  },
  async submit({ submission }) {
    await wait(500)
    const db = load()
    db.responses.push({ ...submission, submittedAt: new Date().toISOString() })
    save(db)
    return { ref: submission.id.slice(0, 8).toUpperCase() }
  },
  async 'admin.list'() {
    await wait(200)
    return { ...load(), sheetUrl: '', folderUrl: '' }
  },
  async 'admin.saveInvites'({ invites }) {
    const db = load()
    invites.forEach((inv) => {
      const i = db.invites.findIndex((x) => x.id === inv.id)
      const row = { createdAt: new Date().toISOString(), ...inv }
      if (i >= 0) db.invites[i] = row
      else db.invites.push(row)
    })
    save(db)
    return { invites: db.invites }
  },
  async 'admin.deleteInvites'({ ids }) {
    const db = load()
    db.invites = db.invites.filter((x) => !ids.includes(x.id))
    save(db)
    return { invites: db.invites }
  },
  async 'admin.saveSettings'({ settings }) {
    const db = load()
    db.settings = settings
    save(db)
    return {}
  },
}

const call = (action, payload) => (isConfigured ? remote(action, payload) : demo[action](payload))

// ───────── public API ─────────
export const fetchInvite = (id) => call('invite', { id })
export const uploadIdFile = (p) => call('upload', p)
export const submitResponse = (submission) => call('submit', { submission })
export const adminList = (key) => call('admin.list', { key })
export const adminSaveInvites = (key, invites) => call('admin.saveInvites', { key, invites })
export const adminDeleteInvites = (key, ids) => call('admin.deleteInvites', { key, ids })
export const adminSaveSettings = (key, settings) => call('admin.saveSettings', { key, settings })
