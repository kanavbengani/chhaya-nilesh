import { useEffect, useState } from 'react'
import { fetchInvite } from './api'
import { getInviteId } from './invite'

// Looks up the invite behind a personal link (?i=…) once per visit.
let pending = null

export function loadInvite() {
  const id = getInviteId()
  if (!id) return Promise.resolve(null)
  const key = `wedding-invite:${id}`
  const cached = sessionStorage.getItem(key)
  if (cached) return Promise.resolve(JSON.parse(cached))
  if (!pending) {
    pending = fetchInvite(id)
      .then((res) => {
        const invite = res.invite || null
        sessionStorage.setItem(key, JSON.stringify(invite))
        return invite
      })
      .catch(() => {
        pending = null
        return null
      })
  }
  return pending
}

export function useInvite() {
  const [state, setState] = useState(() => ({ loading: Boolean(getInviteId()), invite: null }))
  useEffect(() => {
    let alive = true
    loadInvite().then((invite) => alive && setState({ loading: false, invite }))
    return () => { alive = false }
  }, [])
  return state
}
