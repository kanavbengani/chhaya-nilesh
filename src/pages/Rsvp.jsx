import { useEffect, useRef, useState } from 'react'
import { MANDALA } from '../lib/assets'
import { Link } from 'react-router-dom'
import { wedding } from '../config'
import Ornament from '../components/Ornament'
import Field, { describe } from '../components/form/Field'
import GuestCard, { idRequired } from '../components/form/GuestCard'
import { submitGuestDetails } from '../lib/submit'
import { isConfigured } from '../lib/api'
import { isValidPhone } from '../lib/phone'
import PhoneInput from '../components/form/PhoneInput'
import { useInvite } from '../lib/useInvite'

const MAX_GUESTS = 12
let guestKey = 0
const newGuest = (name = '', mirrored = true) => ({ key: ++guestKey, name, mirrored, phone: '', ageGroup: 'adult', diet: 'veg', dietOther: '', idType: 'aadhaar', files: [] })
const emptyLeg = () => ({ ref: '', point: '', date: '', time: '' })

const initialForm = () => ({
  contact: { name: '', phone: '', email: '', city: '' },
  guests: [newGuest()],
  travel: { mode: '', arrival: emptyLeg(), departure: emptyLeg(), needsPickup: false, needsDrop: false },
  notes: '',
})

export const MODES = [
  { id: 'local', label: 'Local', hint: 'Already in Mumbai', icon: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6' },
  { id: 'car', label: 'By road', hint: 'Car or cab', icon: 'M5 16h14M6 16l1.5-5h9L18 16M7 16v2M17 16v2M8 13.5h.01M16 13.5h.01' },
  { id: 'train', label: 'Train', hint: 'Into a Mumbai station', icon: 'M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M9 20l-1.5 1.5M15 20l1.5 1.5M9 14.5h.01M15 14.5h.01' },
  { id: 'flight', label: 'Flight', hint: 'Landing at BOM', icon: 'M2.5 13.5l19-7-5 15-4.5-5.5zM12 16l9.5-9.5' },
  { id: 'bus', label: 'Bus', hint: 'Intercity coach', icon: 'M6 4h12a1 1 0 0 1 1 1v12H5V5a1 1 0 0 1 1-1zM5 11h14M7 17v2.5M17 17v2.5M8 14h.01M16 14h.01' },
]

// Everyone stays at the hotel, so arrival/departure double as check-in/check-out.
const LEG_FIELDS = {
  flight: { ref: 'Flight number', refPh: 'e.g. 6E 2134', point: 'Airport / terminal', pointPh: 'e.g. BOM Terminal 2', list: 'airports', pickup: 'airport' },
  train: { ref: 'Train name & number', refPh: 'e.g. 12951 Rajdhani Express', point: 'Station', pointPh: 'e.g. Mumbai Central', list: 'stations', pickup: 'station' },
  bus: { ref: 'Bus operator', refPh: 'e.g. VRL Travels', point: 'Drop-off point', pointPh: 'e.g. Dadar East', pickup: 'drop-off point' },
  car: {},
  local: { arrive: 'Checking in to the hotel', leave: 'Checking out' },
}

function validate(f) {
  const e = {}
  const req = (cond, key, msg) => { if (!cond) e[key] = msg }
  req(f.contact.name.trim(), 'contact.name', 'Please enter your name.')
  req(isValidPhone(f.contact.phone), 'contact.phone', 'Please enter a valid phone number.')
  if (f.contact.email.trim()) req(/^\S+@\S+\.\S+$/.test(f.contact.email.trim()), 'contact.email', 'That email doesn’t look right.')
  f.guests.forEach((g, i) => {
    req(g.name.trim(), `guests.${i}.name`, 'Please enter this guest’s name.')
    if (i > 0 && g.phone.trim()) req(isValidPhone(g.phone), `guests.${i}.phone`, 'That number doesn’t look right (or leave it blank).')
    if (g.diet === 'other') req(g.dietOther.trim(), `guests.${i}.dietOther`, 'Please describe the dietary preference.')
    if (idRequired(g)) req(g.files.length, `guests.${i}.files`, 'Please upload an ID for this guest.')
  })
  const t = f.travel
  req(t.mode, 'travel.mode', 'Please choose how you’re travelling.')
  if (t.mode) {
    const L = LEG_FIELDS[t.mode]
    req(t.arrival.date, 'travel.arrival.date', 'Arrival date, please.')
    if (L.ref) req(t.arrival.time, 'travel.arrival.time', 'Arrival time, please.')
    req(t.departure.date, 'travel.departure.date', 'Departure date, please.')
    if (t.arrival.date && t.departure.date && t.departure.date < t.arrival.date)
      e['travel.departure.date'] = 'Departure can’t be before arrival.'
  }
  return e
}

function Section({ num, title, intro, children }) {
  return (
    <section className="form-card">
      <header className="form-card__head">
        <span className="form-card__num">{num}</span>
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
      </header>
      {children}
    </section>
  )
}

function Leg({ kind, mode, value, errors, onChange }) {
  const L = LEG_FIELDS[mode]
  const err = (k) => errors[`travel.${kind}.${k}`]
  const id = (k) => `${kind}-${k}`
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value })
  const title = kind === 'arrival' ? L.arrive || 'Arriving in Mumbai' : L.leave || 'Leaving Mumbai'
  const timeOptional = kind === 'departure' || !L.ref
  return (
    <fieldset className="leg">
      <legend>{title}</legend>
      <div className="grid-2">
        {L.ref && (
          <Field id={id('ref')} label={L.ref} optional className="span-2-sm">
            <input {...describe(id('ref'))} value={value.ref} placeholder={L.refPh} onChange={set('ref')} autoCapitalize="characters" />
          </Field>
        )}
        {L.point && (
          <Field id={id('point')} label={L.point} optional className="span-2-sm">
            <input {...describe(id('point'))} value={value.point} placeholder={L.pointPh} list={L.list ? `list-${L.list}` : undefined} onChange={set('point')} />
          </Field>
        )}
        <Field id={id('date')} label="Date" error={err('date')}>
          <input type="date" {...describe(id('date'), err('date'))} value={value.date} onChange={set('date')} />
        </Field>
        <Field id={id('time')} label={L.ref ? 'Time' : 'Approx. time'} error={err('time')} optional={timeOptional}>
          <input type="time" {...describe(id('time'), err('time'))} value={value.time} onChange={set('time')} />
        </Field>
      </div>
    </fieldset>
  )
}

function Success({ result, onReset }) {
  const { submission, ref } = result
  const n = submission.guests.length
  const mode = MODES.find((m) => m.id === submission.travel.mode)
  return (
    <section className="success">
      <img className="success__mandala" src={MANDALA} alt="" aria-hidden="true" />
      <p className="eyebrow">Thank you</p>
      <h1>We can’t wait to see you, {submission.contact.name.split(' ')[0]}!</h1>
      <Ornament />
      <p className="lede">
        We’ve received details for {n} {n === 1 ? 'guest' : 'guests'}
        {mode && mode.id !== 'local' && <> travelling by {mode.label.toLowerCase()}</>}. If anything changes, just fill
        the form again and we’ll use your latest entry.
      </p>
      <p className="success__ref">Reference <strong>{ref}</strong></p>
      {!isConfigured && (
        <p className="notice">Preview mode: saved in this browser only. Connect Google Sheets to start collecting responses.</p>
      )}
      <div className="hero__actions">
        <Link to="/celebrations" className="btn btn--ghost">See the celebrations</Link>
        <button type="button" className="btn btn--primary" onClick={onReset}>Submit for another family</button>
      </div>
    </section>
  )
}

export default function Rsvp() {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ state: 'idle', message: '' })
  const [result, setResult] = useState(null)
  const { invite } = useInvite()
  const [prefilled, setPrefilled] = useState(false)
  const didPrefill = useRef(false)

  // Personal invite link → fill in what the family already told us (only if the guest hasn't started typing).
  useEffect(() => {
    if (!invite || didPrefill.current) return
    didPrefill.current = true
    const names = [invite.name, ...(invite.guests || [])].map((n) => (n || '').trim()).filter(Boolean).slice(0, MAX_GUESTS)
    setForm((f) => {
      const untouched = !f.contact.name && !f.contact.phone && f.guests.length === 1 && !f.guests[0].name && !f.guests[0].files.length
      if (!untouched || !names.length) return f
      setPrefilled(true)
      return {
        ...f,
        contact: { ...f.contact, name: invite.name || '', phone: invite.phone || '' },
        guests: names.map((n, i) => newGuest(n, i === 0)),
      }
    })
  }, [invite])

  const touch = (keys) => setErrors((e) => {
    if (!keys.some((k) => e[k])) return e
    const n = { ...e }
    keys.forEach((k) => delete n[k])
    return n
  })

  const setContact = (key) => (ev) => {
    const value = ev.target.value
    setForm((f) => {
      const next = { ...f, contact: { ...f.contact, [key]: value } }
      if (key === 'name' && f.guests[0].mirrored) next.guests = [{ ...f.guests[0], name: value }, ...f.guests.slice(1)]
      return next
    })
    touch([`contact.${key}`, ...(key === 'name' ? ['guests.0.name'] : [])])
  }

  const setPartySize = (n) => {
    const size = Math.min(MAX_GUESTS, Math.max(1, n))
    setForm((f) => ({
      ...f,
      guests: size > f.guests.length
        ? [...f.guests, ...Array.from({ length: size - f.guests.length }, () => newGuest('', false))]
        : f.guests.slice(0, size),
    }))
  }

  const updateGuest = (i, patch) => {
    setForm((f) => ({ ...f, guests: f.guests.map((g, j) => (j === i ? { ...g, ...patch } : g)) }))
    touch(Object.keys(patch).map((k) => `guests.${i}.${k}`))
  }
  const removeGuest = (i) => {
    setForm((f) => ({ ...f, guests: f.guests.filter((_, j) => j !== i) }))
    setErrors({})
  }

  const setTravel = (patch) => {
    setForm((f) => ({ ...f, travel: { ...f.travel, ...patch } }))
    touch(['travel.mode', 'travel.arrival.date', 'travel.arrival.time', 'travel.departure.date'])
  }

  const onSubmit = async (ev) => {
    ev.preventDefault()
    const e = validate(form)
    setErrors(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => {
        const first = document.querySelector('[data-error]')
        first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        first?.querySelector('input, select, textarea')?.focus({ preventScroll: true })
      })
      return
    }
    setStatus({ state: 'sending', message: 'Sending…' })
    try {
      const res = await submitGuestDetails(form, (message) => setStatus({ state: 'sending', message }))
      setResult(res)
      setStatus({ state: 'idle', message: '' })
      window.scrollTo({ top: 0 })
    } catch (err) {
      setStatus({ state: 'error', message: err.message || 'Something went wrong. Please try again.' })
    }
  }

  const reset = () => {
    setForm(initialForm())
    setErrors({})
    setResult(null)
    window.scrollTo({ top: 0 })
  }

  if (result) return <Success result={result} onReset={reset} />

  const { contact, guests, travel } = form
  const L = LEG_FIELDS[travel.mode]
  const sending = status.state === 'sending'
  const errorCount = Object.keys(errors).length

  return (
    <>
      <section className="page-hero page-hero--compact">
        <p className="eyebrow">Travel &amp; guest details</p>
        <h1>Help us host you</h1>
        <Ornament />
        <p className="lede">
          A few quick details so we can arrange your rooms, pickups and check-in at {wedding.venue.name}.
          {wedding.rsvpBy && <> Kindly fill this in by <strong>{wedding.rsvpBy}</strong>.</>} Keep everyone’s ID handy.
        </p>
      </section>

      <form className="rsvp" onSubmit={onSubmit} noValidate>
        {!isConfigured && (
          <p className="notice">Preview mode: Google Sheets isn’t connected yet, so responses are only saved in this browser.</p>
        )}
        {prefilled && (
          <p className="callout callout--welcome">
            Welcome, {invite.name.split(' ')[0]}! We’ve filled in the details we have. Please check that every name matches
            their ID, add anyone missing, and upload the IDs.
          </p>
        )}

        <Section num="01" title="Your details" intro="So we can reach you about your travel and stay.">
          <div className="grid-2">
            <Field id="c-name" label="Your full name" error={errors['contact.name']}>
              <input {...describe('c-name', errors['contact.name'])} value={contact.name} onChange={setContact('name')} autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
            </Field>
            <Field id="c-phone" label="WhatsApp number" error={errors['contact.phone']}>
              <PhoneInput
                id="c-phone"
                value={contact.phone}
                onChange={(phone) => setContact('phone')({ target: { value: phone } })}
                invalid={Boolean(errors['contact.phone'])}
                describedBy={errors['contact.phone'] ? 'c-phone-error' : undefined}
                enterKeyHint="next"
              />
            </Field>
            <Field id="c-email" label="Email" optional error={errors['contact.email']}>
              <input type="email" inputMode="email" {...describe('c-email', errors['contact.email'])} value={contact.email} onChange={setContact('email')} autoComplete="email" autoCapitalize="none" enterKeyHint="next" />
            </Field>
            <Field id="c-city" label="Travelling from" optional>
              <input {...describe('c-city')} value={contact.city} onChange={setContact('city')} placeholder="City" autoComplete="address-level2" autoCapitalize="words" enterKeyHint="done" />
            </Field>
          </div>
        </Section>

        <Section num="02" title="Who’s coming" intro="Add everyone in your party. The hotel needs ID proof for every guest at check-in.">
          <div className="stepper-row">
            <span className="stepper-row__label" id="party-label">Number of people<br /><small>including you</small></span>
            <div className="stepper" role="group" aria-labelledby="party-label">
              <button type="button" onClick={() => setPartySize(guests.length - 1)} disabled={guests.length <= 1} aria-label="One fewer person">−</button>
              <output aria-live="polite">{guests.length}</output>
              <button type="button" onClick={() => setPartySize(guests.length + 1)} disabled={guests.length >= MAX_GUESTS} aria-label="One more person">+</button>
            </div>
          </div>
          <div className="guests">
            {guests.map((g, i) => (
              <GuestCard
                key={g.key}
                index={i}
                guest={g}
                errors={errors}
                canRemove={guests.length > 1 && i > 0}
                onChange={(patch) => updateGuest(i, patch)}
                onRemove={() => removeGuest(i)}
              />
            ))}
          </div>
          <p className="fine-print">ID proof is required for everyone, including children (a birth certificate is fine for kids). IDs are stored privately and shared only with the hotel.</p>
        </Section>

        <Section num="03" title="Getting there" intro="Haven’t booked yet? Share your best estimate and send the form again once you have.">
          <fieldset className="modes" data-error={errors['travel.mode'] ? 'travel.mode' : undefined}>
            <legend className="sr-only">How are you travelling?</legend>
            {MODES.map((m) => (
              <label key={m.id} className={`mode ${travel.mode === m.id ? 'mode--on' : ''}`}>
                <input type="radio" name="mode" value={m.id} checked={travel.mode === m.id} onChange={() => setTravel({ mode: m.id })} />
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.icon} /></svg>
                <span className="mode__label">{m.label}</span>
                <span className="mode__hint">{m.hint}</span>
              </label>
            ))}
          </fieldset>
          {errors['travel.mode'] && <p className="field__error" role="alert">{errors['travel.mode']}</p>}

          {travel.mode && (
            <div className="legs">
              {travel.mode === 'local' && (
                <p className="callout">Wonderful! Just let us know when you’ll check in and out of the hotel.</p>
              )}
              <Leg kind="arrival" mode={travel.mode} value={travel.arrival} errors={errors} onChange={(arrival) => setTravel({ arrival })} />
              <Leg kind="departure" mode={travel.mode} value={travel.departure} errors={errors} onChange={(departure) => setTravel({ departure })} />
              {L.pickup && (
                <div className="checks">
                  <label className="check">
                    <input type="checkbox" checked={travel.needsPickup} onChange={(e) => setTravel({ needsPickup: e.target.checked })} />
                    <span>Pickup from the {L.pickup} when we arrive</span>
                  </label>
                  <label className="check">
                    <input type="checkbox" checked={travel.needsDrop} onChange={(e) => setTravel({ needsDrop: e.target.checked })} />
                    <span>Drop to the {L.pickup} when we leave</span>
                  </label>
                </div>
              )}
            </div>
          )}
          <datalist id="list-airports">{wedding.travel.airports.map((a) => <option key={a} value={a} />)}</datalist>
          <datalist id="list-stations">{wedding.travel.stations.map((s) => <option key={s} value={s} />)}</datalist>
        </Section>

        <Section num="04" title="Anything else?">
          <Field id="notes" label="Notes for the family" optional>
            <textarea {...describe('notes')} rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Accessibility needs, room requests, or if some of your party is travelling separately…" />
          </Field>
        </Section>

        <div className="submit-bar">
          {errorCount > 0 && !sending && <p className="field__error" role="alert">A few things need your attention above.</p>}
          {status.state === 'error' && <p className="field__error" role="alert">{status.message}</p>}
          <button type="submit" className="btn btn--primary btn--lg" disabled={sending}>
            {sending ? <><span className="spinner" aria-hidden="true" /> {status.message}</> : 'Submit details'}
          </button>
        </div>
      </form>
    </>
  )
}
