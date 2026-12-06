// Country calling codes offered in phone fields. India first (the default),
// then countries guests are most likely to be coming from, then the rest A–Z.
// Anyone not listed can type a full number starting with "+".
const flag = (iso) => String.fromCodePoint(...[...iso].map((c) => 0x1f1a5 + c.charCodeAt(0)))

const LIST = [
  ['IN', 'India', '91'],
  ['US', 'United States', '1'],
  ['GB', 'United Kingdom', '44'],
  ['AE', 'United Arab Emirates', '971'],
  ['CA', 'Canada', '1'],
  ['SG', 'Singapore', '65'],
  ['AU', 'Australia', '61'],
  ['BH', 'Bahrain', '973'],
  ['BD', 'Bangladesh', '880'],
  ['BE', 'Belgium', '32'],
  ['CN', 'China', '86'],
  ['FR', 'France', '33'],
  ['DE', 'Germany', '49'],
  ['HK', 'Hong Kong', '852'],
  ['ID', 'Indonesia', '62'],
  ['IE', 'Ireland', '353'],
  ['IT', 'Italy', '39'],
  ['JP', 'Japan', '81'],
  ['KE', 'Kenya', '254'],
  ['KW', 'Kuwait', '965'],
  ['MY', 'Malaysia', '60'],
  ['MU', 'Mauritius', '230'],
  ['NP', 'Nepal', '977'],
  ['NL', 'Netherlands', '31'],
  ['NZ', 'New Zealand', '64'],
  ['NG', 'Nigeria', '234'],
  ['OM', 'Oman', '968'],
  ['PH', 'Philippines', '63'],
  ['PT', 'Portugal', '351'],
  ['QA', 'Qatar', '974'],
  ['SA', 'Saudi Arabia', '966'],
  ['ZA', 'South Africa', '27'],
  ['KR', 'South Korea', '82'],
  ['ES', 'Spain', '34'],
  ['LK', 'Sri Lanka', '94'],
  ['SE', 'Sweden', '46'],
  ['CH', 'Switzerland', '41'],
  ['TZ', 'Tanzania', '255'],
  ['TH', 'Thailand', '66'],
  ['UG', 'Uganda', '256'],
]

export const COUNTRIES = LIST.map(([iso, name, dial]) => ({ iso, name, dial, flag: flag(iso) }))
export const DEFAULT_COUNTRY = COUNTRIES[0]

// Longest matching calling code at the start of a digit string.
export function countryForDigits(digits, preferIso) {
  let best = null
  for (const c of COUNTRIES) {
    if (digits.startsWith(c.dial) && (!best || c.dial.length > best.dial.length || (c.dial === best.dial && c.iso === preferIso))) best = c
  }
  return best
}
