import { useEffect, useRef, useState } from 'react'

const MAX_BYTES = 10 * 1024 * 1024
const MAX_FILES = 3
const OK_TYPE = (f) => f.type.startsWith('image/') || f.type === 'application/pdf' || /\.(heic|heif)$/i.test(f.name)
const size = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)

function Thumb({ file }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!file.type.startsWith('image/')) return
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])
  if (url) return <img className="file__thumb" src={url} alt="" />
  return <span className="file__thumb file__thumb--doc">{file.type === 'application/pdf' ? 'PDF' : 'IMG'}</span>
}

export default function FileDrop({ id, files, onChange, error, required }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)
  const [problem, setProblem] = useState('')

  const add = (list) => {
    const incoming = Array.from(list)
    const bad = incoming.find((f) => !OK_TYPE(f))
    const big = incoming.find((f) => f.size > MAX_BYTES)
    if (bad) return setProblem(`“${bad.name}” isn’t a photo or PDF.`)
    if (big) return setProblem(`“${big.name}” is over 10 MB. Try a smaller photo.`)
    const next = [...files, ...incoming].slice(0, MAX_FILES)
    setProblem(incoming.length + files.length > MAX_FILES ? `Up to ${MAX_FILES} files per guest.` : '')
    onChange(next)
  }

  return (
    <div className={`filedrop ${drag ? 'filedrop--drag' : ''} ${error ? 'filedrop--error' : ''}`} data-error={error ? id : undefined}>
      <label
        htmlFor={id}
        className="filedrop__zone"
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M14 10h4M14 13h4M6.5 16c.6-1.4 1.6-2 2.5-2s1.9.6 2.5 2" /></svg>
        <span className="filedrop__title">
          {files.length ? 'Add another side / page' : 'Upload ID photo or PDF'}
          {!required && <span className="field__optional"> (optional)</span>}
        </span>
        <span className="filedrop__sub">Take a photo or choose a file · front &amp; back if needed · max 10 MB</span>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/*,application/pdf,.heic,.heif"
          multiple
          className="sr-only"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => { add(e.target.files); e.target.value = '' }}
        />
      </label>

      {files.length > 0 && (
        <ul className="filedrop__list">
          {files.map((f, i) => (
            <li className="file" key={`${f.name}-${f.size}-${i}`}>
              <Thumb file={f} />
              <span className="file__name">{f.name}</span>
              <span className="file__size">{size(f.size)}</span>
              <button type="button" className="file__remove" onClick={() => onChange(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {(problem || error) && <p className="field__error" id={`${id}-error`} role="alert">{problem || error}</p>}
    </div>
  )
}
