import { countryForDigits } from './countries'

// Numbers are stored as "+<code> <number>". A bare number with no "+" is
// treated as Indian (10 digits → +91), so pasted lists default to India.
export function normalizePhone(raw = '') {
  const s = String(raw).trim()
  let d = s.replace(/\D/g, '')
  if (s.startsWith('+')) return d
  if (d.startsWith('00')) return d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (d.length === 10) return '91' + d
  return d
}

export function isValidPhone(raw) {
  const d = normalizePhone(raw)
  if (d.startsWith('91')) return d.length === 12 // Indian mobiles: exactly 10 digits
  return d.length >= 8 && d.length <= 15
}

// Last 10 digits: good enough to match the same person across entries.
export const phoneKey = (raw) => normalizePhone(raw).slice(-10)

function group(dial, n) {
  if (dial === '1' && n.length === 10) return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`
  if (n.length <= 7) return n
  if (n.length === 8) return `${n.slice(0, 4)} ${n.slice(4)}`
  return `${n.slice(0, -6)} ${n.slice(-6, -3)} ${n.slice(-3)}`
}

export function prettyPhone(raw) {
  if (!isValidPhone(raw)) return String(raw || '').trim()
  const d = normalizePhone(raw)
  if (d.startsWith('91')) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`
  const c = countryForDigits(d)
  return c ? `+${c.dial} ${group(c.dial, d.slice(c.dial.length))}` : `+${d}`
}

// Opens WhatsApp (app on phones, web/desktop otherwise) with the message pre-typed.
export const whatsappLink = (raw, text = '') =>
  `https://wa.me/${normalizePhone(raw)}${text ? `?text=${encodeURIComponent(text)}` : ''}`
