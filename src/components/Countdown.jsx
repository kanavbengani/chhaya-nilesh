import { useEffect, useState } from 'react'

const parts = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [
    ['Days', Math.floor(s / 86400)],
    ['Hours', Math.floor((s % 86400) / 3600)],
    ['Minutes', Math.floor((s % 3600) / 60)],
    ['Seconds', s % 60],
  ]
}

export default function Countdown({ date }) {
  const target = new Date(date).getTime()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (Number.isNaN(target)) return null
  if (target - now <= 0) return <p className="countdown__done">Today’s the day!</p>
  return (
    <div className="countdown" role="timer" aria-label="Time until the wedding">
      {parts(target - now).map(([label, value]) => (
        <div className="countdown__unit" key={label}>
          <span className="countdown__value">{String(value).padStart(2, '0')}</span>
          <span className="countdown__label">{label}</span>
        </div>
      ))}
    </div>
  )
}
