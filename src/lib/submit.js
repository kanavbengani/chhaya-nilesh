import { uploadIdFile, submitResponse } from './api'
import { compressImage } from './image'
import { getInviteId } from './invite'

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1])
    r.onerror = () => reject(new Error(`Couldn't read ${file.name}`))
    r.readAsDataURL(file)
  })

const slug = (s) => (s || 'guest').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'guest'

const mimeOf = (file) => {
  if (file.type) return file.type
  if (/\.heic$/i.test(file.name)) return 'image/heic'
  if (/\.heif$/i.test(file.name)) return 'image/heif'
  if (/\.pdf$/i.test(file.name)) return 'application/pdf'
  return 'image/jpeg'
}

/**
 * Uploads each guest's ID files one at a time into a Drive folder for this
 * party, then saves the party's details as a row in the Sheet.
 */
export async function submitGuestDetails(form, onProgress = () => {}) {
  const id = crypto.randomUUID()
  const ref = id.slice(0, 8).toUpperCase()
  const folder = `${ref} · ${form.contact.name.trim()}`
  const total = form.guests.reduce((n, g) => n + g.files.length, 0)
  let done = 0
  let folderUrl = ''

  const guests = []
  for (const [i, g] of form.guests.entries()) {
    const idFiles = []
    for (const [k, original] of g.files.entries()) {
      onProgress(`Uploading ID ${done + 1} of ${total}…`)
      const file = await compressImage(original)
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const fileName = `Guest ${i + 1} - ${slug(g.name)} - ${k + 1}.${ext}`
      const res = await uploadIdFile({ folder, fileName, mimeType: mimeOf(file), data: await toBase64(file) }).catch((e) => {
        throw new Error(`Couldn't upload ${original.name}: ${e.message}`)
      })
      folderUrl = res.folderUrl
      idFiles.push({ name: fileName, url: res.url })
      done++
    }
    guests.push({
      name: g.name.trim(),
      phone: i > 0 ? g.phone.trim() : '',
      ageGroup: g.ageGroup,
      diet: g.diet,
      dietOther: g.diet === 'other' ? g.dietOther.trim() : '',
      idType: g.idType,
      idFiles,
    })
  }

  const t = form.travel
  const submission = {
    id,
    inviteId: getInviteId(),
    contact: {
      name: form.contact.name.trim(),
      phone: form.contact.phone.trim(),
      email: form.contact.email.trim(),
      city: form.contact.city.trim(),
    },
    guests,
    travel: {
      mode: t.mode,
      arrival: { ...t.arrival },
      departure: { ...t.departure },
      needsPickup: t.mode !== 'local' && t.mode !== 'car' && t.needsPickup,
      needsDrop: t.mode !== 'local' && t.mode !== 'car' && t.needsDrop,
    },
    notes: form.notes.trim(),
    folderUrl,
  }

  onProgress('Saving your details…')
  await submitResponse(submission)
  return { ref, submission }
}
