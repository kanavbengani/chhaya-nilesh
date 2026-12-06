// Remembers which invite link a guest arrived from (?i=<inviteId>), so their
// response can be matched to the invite list even if they use another phone number.
const KEY = 'wedding-invite-id'

export function captureInviteId() {
  const id = new URLSearchParams(window.location.search).get('i')
  if (id && /^[\w-]{6,64}$/.test(id)) localStorage.setItem(KEY, id)
}

export const getInviteId = () => localStorage.getItem(KEY) || null
