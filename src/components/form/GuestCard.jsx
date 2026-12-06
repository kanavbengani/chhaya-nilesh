import Field, { describe } from './Field'
import FileDrop from './FileDrop'
import PhoneInput from './PhoneInput'

export const ID_TYPES = [
  ['aadhaar', 'Aadhaar card'],
  ['passport', 'Passport'],
  ['driving_licence', 'Driving licence'],
  ['voter_id', 'Voter ID'],
  ['pan', 'PAN card'],
  ['birth_certificate', 'Birth certificate (children)'],
  ['other', 'Other government ID'],
]
export const AGE_GROUPS = [
  ['adult', 'Adult (13+)'],
  ['child', 'Child (5–12)'],
  ['infant', 'Infant (under 5)'],
]

export const DIETS = [
  ['veg', 'Vegetarian'],
  ['half_jain', 'Half Jain'],
  ['full_jain', 'Full Jain'],
  ['other', 'Other'],
]

export const dietLabel = (g) => (g.diet === 'other' ? g.dietOther || 'Other' : DIETS.find(([k]) => k === g.diet)?.[1] || '')

export const idRequired = () => true // ID proof is mandatory for every guest

export default function GuestCard({ index, guest, errors, onChange, onRemove, canRemove }) {
  const p = `guests.${index}`
  const set = (key) => (e) => onChange({ [key]: e.target.value })
  const err = (k) => errors[`${p}.${k}`]
  const fid = (k) => `g${index}-${k}`

  return (
    <article className="guest">
      <header className="guest__head">
        <span className="guest__badge">Guest {index + 1}{index === 0 && ' · you'}</span>
        {canRemove && (
          <button type="button" className="link-btn" onClick={onRemove}>Remove</button>
        )}
      </header>
      <div className="grid-2">
        <Field id={fid('name')} label="Full name, as on ID" error={err('name')} className="span-2">
          <input {...describe(fid('name'), err('name'))} value={guest.name} onChange={(e) => onChange({ name: e.target.value, mirrored: false })} autoComplete={index === 0 ? 'name' : 'off'} autoCapitalize="words" enterKeyHint="next" />
        </Field>
        {index > 0 && (
          <Field id={fid('phone')} label="Their phone / WhatsApp" optional error={err('phone')} className="span-2">
            <PhoneInput
              id={fid('phone')}
              value={guest.phone}
              onChange={(phone) => onChange({ phone })}
              invalid={Boolean(err('phone'))}
              describedBy={err('phone') ? `${fid('phone')}-error` : undefined}
              placeholder="Only if different from yours"
            />
          </Field>
        )}
        <Field id={fid('age')} label="Age group">
          <select {...describe(fid('age'))} value={guest.ageGroup} onChange={set('ageGroup')}>
            {AGE_GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field id={fid('diet')} label="Dietary preference">
          <select {...describe(fid('diet'))} value={guest.diet} onChange={set('diet')}>
            {DIETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        {guest.diet === 'other' && (
          <Field id={fid('dietother')} label="Tell us briefly" error={err('dietOther')}>
            <input {...describe(fid('dietother'), err('dietOther'))} value={guest.dietOther} onChange={set('dietOther')} placeholder="e.g. no onion-garlic, nut allergy" maxLength={120} />
          </Field>
        )}
        <Field id={fid('idtype')} label="ID type" className={guest.diet === 'other' ? '' : 'span-2'}>
          <select {...describe(fid('idtype'))} value={guest.idType} onChange={set('idType')}>
            {ID_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <div className="span-2">
          <FileDrop
            id={fid('files')}
            files={guest.files}
            required={idRequired(guest)}
            error={err('files')}
            onChange={(files) => onChange({ files })}
          />
        </div>
      </div>
    </article>
  )
}
