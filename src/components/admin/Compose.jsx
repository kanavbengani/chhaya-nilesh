import { useState } from 'react'
import { prettyPhone, whatsappLink } from '../../lib/phone'
import { buildMessage } from './shared'

// The personalised invite, editable just for this person before WhatsApp opens.
export default function Compose({ invite, template, onSent, onCancel }) {
  const original = buildMessage(template, invite)
  const [text, setText] = useState(original)

  return (
    <div className="stack">
      <p className="muted">
        To <strong>{invite.name}</strong> · {prettyPhone(invite.phone)}
      </p>
      <div className="field">
        <label htmlFor="compose">Message</label>
        <textarea id="compose" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="field__hint">
          Changes here are only for this message. Keep their link in it so their form is pre-filled.
          {text !== original && (
            <> <button type="button" className="link-btn" onClick={() => setText(original)}>Undo changes</button></>
          )}
        </p>
      </div>
      <div className="row-end">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <a
          className={`btn btn--wa ${text.trim() ? '' : 'btn--disabled'}`}
          href={whatsappLink(invite.phone, text)}
          target="_blank"
          rel="noreferrer"
          aria-disabled={!text.trim()}
          onClick={(e) => (text.trim() ? onSent(invite) : e.preventDefault())}
        >
          Open WhatsApp
        </a>
      </div>
    </div>
  )
}
