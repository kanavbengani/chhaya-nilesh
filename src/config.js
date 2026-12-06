// ─────────────────────────────────────────────────────────────
//  All wedding details live here. Edit this file to update the site.
//  Empty strings ("") are shown as "Details coming soon".
// ─────────────────────────────────────────────────────────────

export const wedding = {
  bride: 'Chhaya',
  groom: 'Nilesh',

  // Main ceremony date/time (ISO, IST). Drives the countdown. Set to null to hide it.
  // e.g. '2027-05-15T18:00:00+05:30'
  date: null,
  dateText: 'May 2027', // shown wherever the date appears, e.g. "15 – 17 May 2027"
  city: 'Mumbai',
  hashtag: '', // e.g. '#ChhayaWedsNilesh'

  welcome:
    'With the blessings of our families, we invite you to celebrate the wedding of Chhaya and Nilesh in Mumbai this May. Your presence would make our celebrations complete.',

  // Last day for guests to fill the travel & guest details form.
  rsvpBy: '', // e.g. '15 April 2027'

  venue: {
    name: 'Lemon Tree Hotel',
    area: 'Mumbai',
    address: '', // full street address
    mapsUrl: '', // Google Maps share link
    phone: '',
    notes: '',
  },

  // Events shown on the Celebrations page (everyone attends all of them).
  events: [
    { id: 'haldi', name: 'Haldi', date: '', time: '', location: '', attire: '', description: '' },
    { id: 'mehendi', name: 'Mehendi', date: '', time: '', location: '', attire: '', description: '' },
    { id: 'wedding', name: 'Wedding Ceremony', date: '', time: '', location: '', attire: '', description: '' },
    { id: 'reception', name: 'Reception', date: '', time: '', location: '', attire: '', description: '' },
  ],

  // Public address of the site, used in WhatsApp invite links. Leave '' to use
  // whatever address the admin page is opened on.
  siteUrl: '',

  // Default WhatsApp invite (editable from the admin page too).
  // {name} → the invitee's name, {link} → their personal link to the website.
  inviteMessage: `Namaste {name} 🙏

With great joy, we invite you to celebrate the wedding of *Chhaya & Nilesh* at Lemon Tree Hotel, Mumbai in May 2027.

Please share your travel plans and ID details for the hotel here:
{link}

We can't wait to celebrate with you!`,

  // Point people here with questions.
  contacts: [
    // { name: 'Name', role: 'Bride\'s family', phone: '+91 98xxxxxx' },
  ],

  travel: {
    airports: ['Chhatrapati Shivaji Maharaj International Airport (BOM)'],
    stations: [
      'Chhatrapati Shivaji Maharaj Terminus (CSMT)',
      'Mumbai Central',
      'Dadar',
      'Lokmanya Tilak Terminus (LTT)',
      'Bandra Terminus',
      'Borivali',
    ],
    weather:
      'May is peak summer in Mumbai: warm and humid, usually 28–34 °C, just before the monsoon. Light cottons, sunglasses and plenty of water are your friends.',
  },
}
