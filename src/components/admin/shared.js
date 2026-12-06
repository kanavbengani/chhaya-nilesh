import { wedding } from '../../config'
import { siteRoot } from '../../lib/assets'
import { fmtDate, fmtTime } from '../../lib/format'
import { MODES } from '../../pages/Rsvp'
import { AGE_GROUPS, ID_TYPES } from '../form/GuestCard'

const siteBase = () => (wedding.siteUrl || siteRoot()).replace(/\/$/, '')

export const inviteLink = (inv) => `${siteBase()}/?i=${inv.id}`
export const buildMessage = (template, inv) =>
  template.replaceAll('{name}', (inv.name || '').trim()).replaceAll('{link}', inviteLink(inv))

export const pick = (list, v) => list.find(([k]) => k === v)?.[1] || v || ''
export const ageLabel = (v) => pick(AGE_GROUPS, v).replace(/ \(.*\)/, '')
export const idTypeLabel = (v) => pick(ID_TYPES, v)
export const modeLabel = (m) => MODES.find((x) => x.id === m)?.label || m || ''

export const legLine = (leg) =>
  leg?.date ? [fmtDate(leg.date), fmtTime(leg.time), leg.ref, leg.point].filter(Boolean).join(' · ') : ''

export const statusOf = (invite, response) => (response ? 'responded' : invite?.sentAt ? 'sent' : 'pending')
export const STATUS_LABEL = { responded: 'Responded', sent: 'Sent', pending: 'To send' }
