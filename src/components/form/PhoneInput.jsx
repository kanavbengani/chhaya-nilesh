import { useEffect, useState } from 'react'
import { COUNTRIES, DEFAULT_COUNTRY, countryForDigits } from '../../lib/countries'

const byIso = (iso) => COUNTRIES.find((c) => c.iso === iso) || DEFAULT_COUNTRY

// Split "+44 7700 900123" into a country and the rest of the number.
function split(value, preferIso) {
  const v = String(value || '').trim()
  if (!v.startsWith('+')) return { country: null, national: v }
  const digits = v.replace(/\D/g, '')
  const country = countryForDigits(digits, preferIso)
  if (!country) return { country: null, national: v }
  // Drop the code's digits from the typed text, keeping the person's own spacing.
  let seen = 0
  let i = 1
  while (i < v.length && seen < country.dial.length) {
    if (/\d/.test(v[i])) seen++
    i++
  }
  return { country, national: v.slice(i).trim() }
}

/**
 * Country-code picker (defaults to India) + number box. The value is one
 * string, "+<code> <number>", or '' when empty. Typing a full number that
 * starts with "+" also works and switches the country automatically.
 */
export default function PhoneInput({ id, value, onChange, invalid, describedBy, placeholder = '98765 43210', ...rest }) {
  const [iso, setIso] = useState(() => split(value).country?.iso || DEFAULT_COUNTRY.iso)
  const parsed = split(value, iso)

  useEffect(() => {
    if (parsed.country && parsed.country.dial !== byIso(iso).dial) setIso(parsed.country.iso)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  const country = byIso(iso)
  const national = parsed.country ? parsed.national : String(value || '')

  const emit = (c, n) => {
    const t = n.trim()
    if (!t) return onChange('')
    if (t.startsWith('+')) return onChange(t)
    onChange(`+${c.dial} ${t.replace(/^0+/, '')}`) // drop a trunk "0" (e.g. 098765… → 98765…)
  }

  return (
    <div className={`phone ${invalid ? 'phone--invalid' : ''}`}>
      <label className="phone__cc">
        <span aria-hidden="true">{country.flag} +{country.dial}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5" /></svg>
        <select
          value={iso}
          aria-label="Country code"
          onChange={(e) => {
            const c = byIso(e.target.value)
            setIso(c.iso)
            emit(c, national)
          }}
        >
          {COUNTRIES.map((c) => (
            <option key={c.iso} value={c.iso}>{c.flag} {c.name} (+{c.dial})</option>
          ))}
        </select>
      </label>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={national}
        placeholder={country.iso === 'IN' ? placeholder : 'Phone number'}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => emit(country, e.target.value)}
        {...rest}
      />
    </div>
  )
}
