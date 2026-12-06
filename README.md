# Chhaya & Nilesh: Wedding Website

React (Vite) site, mobile-first, backed by **Google Sheets + Google Drive**.

| Page | Path | What it does |
| --- | --- | --- |
| Home | `/` | Invitation, at-a-glance cards, countdown (once a date is set) |
| Celebrations | `/celebrations` | Events, venue, travel info, contacts |
| Travel & RSVP | `/rsvp` | Guest form: contact (WhatsApp number with country code, India by default), everyone in the party (name, optional phone for additional guests, age group, dietary preference, ID upload), travel mode with arrival/departure + pickup/drop, notes |
| Admin | `/admin` | Password-protected: invite list with one-tap WhatsApp invites, live responses, arrivals by day |

## Editing content

Date, venue, events, contacts, travel tips and the default WhatsApp message all live in
**`src/config.js`**. Set `siteUrl` to the public address once the site is live so invite links
point there.

## Running locally

```bash
npm install
npm run dev        # http://localhost:5173  (admin at /admin)
npm run build      # static output in dist/
```

Without a backend configured the site runs in **demo mode**: responses and invites are saved
only in your browser, and any admin password works.

## Connecting Google Sheets + Drive (one-time, ~5 minutes)

1. Create a new Google Sheet (e.g. "Chhaya & Nilesh – Guests").
2. **Extensions → Apps Script**. Delete the sample code and paste in
   `google-apps-script/Code.gs`.
3. At the top of the script, change `ADMIN_PASSWORD` to a long private password. This is the
   password for `/admin`; share it only with the family.
4. Pick the `setup` function in the toolbar and press **Run**. Approve the permissions prompt
   (it's your own script asking to use your Sheet and Drive). This creates the
   **Responses**, **Guests** and **Invites** tabs and a private Drive folder
   **"Chhaya & Nilesh – Guest IDs"**.
5. **Deploy → New deployment → Web app**. Execute as: **Me**; Who has access: **Anyone**.
   Copy the web app URL (ends in `/exec`).
6. Put it in `.env.local` as `VITE_SHEETS_API_URL=...` (and in your host's environment
   variables), then restart `npm run dev` or redeploy.

If you edit `Code.gs` later: **Deploy → Manage deployments → Edit → Version: New version**.
The URL stays the same.

### Where things end up

- **Responses** tab: one row per family (travel details, pickup/drop, notes, link to ID folder).
- **Guests** tab: one row per person (name, phone if given, age group, diet, ID type, ID file links), which is handy as
  the rooming / check-in list for the hotel.
- **Invites** tab: the list managed from `/admin`.
- **Drive → Chhaya & Nilesh – Guest IDs**: one subfolder per family (`REF · Name`).
  Files are private to the Sheet owner; share the folder with family members who need it.

### Security notes

- Guests can only *add* responses and upload ID files; reading anything or editing invites
  requires the admin password.
- Text is stored as plain text in the Sheet (formula injection is blocked).
- Pick a strong admin password: the `/admin` page itself is public, only the data is protected.

## WhatsApp invites

Log in from **Family login** in the site footer (or go to `/admin`). Under Invites, add people one
by one or paste a list (`name, phone, other guests…` per line, or columns copied from a
spreadsheet). **Send invite** shows the personalised message from your default (edit the default
under **Default message**). Tweak it for that person if you like, then **Open WhatsApp** opens
the chat with it typed in; just tap send. Tap any invite or response to see everything about that
family in one place. Numbers without a country code are treated as Indian (+91).

Each invite can also list the **other guests in the party**. When someone opens their personal
link, the site greets them by name and pre-fills the form (their name, number and one card per
guest with names filled in). They can still change anything. The lookup returns only those
fields, and only for someone holding that exact link.

## Deploying (GitHub Pages)

Every push to `main` builds and deploys the site via `.github/workflows/deploy.yml`.

- The Apps Script URL comes from the repository variable **`VITE_SHEETS_API_URL`**
  (Settings → Secrets and variables → Actions → Variables). Change it there, then re-run the
  workflow (Actions → Deploy to GitHub Pages → Run workflow).
- The site is served from `https://<user>.github.io/<repo>/`; the workflow sets the base path
  automatically. `404.html` is a copy of the app so links like `/rsvp` and `/admin` work.
- **Never commit a real `ADMIN_PASSWORD`** in `google-apps-script/Code.gs`: set it only in
  the Apps Script editor. `.env.local` is git-ignored.

Other static hosts (Vercel, Netlify) also work: build `npm run build`, output `dist`,
env var `VITE_SHEETS_API_URL` (`vercel.json` is included for SPA routing).
