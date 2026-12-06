// Thin gold divider with a small lotus-like centrepiece.
export default function Ornament({ className = '' }) {
  return (
    <svg className={`ornament ${className}`} viewBox="0 0 240 24" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M4 12 H92" />
        <path d="M148 12 H236" />
        <path d="M120 3 C126 8 126 16 120 21 C114 16 114 8 120 3 Z" />
        <path d="M120 12 C112 6 104 7 100 12 C104 17 112 18 120 12 Z" />
        <path d="M120 12 C128 6 136 7 140 12 C136 17 128 18 120 12 Z" />
      </g>
      <circle cx="96" cy="12" r="1.6" fill="currentColor" />
      <circle cx="144" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}
