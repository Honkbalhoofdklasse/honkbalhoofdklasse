'use client'

import { useRef, useState } from 'react'
import { Modal } from '@/shared/ui/Modal'

type Props = {
  playerName: string
  url: string
  initialX: number
  initialY: number
  onSaved: () => void
  onClose: () => void
}

const percent = (value: number) => Math.max(0, Math.min(100, value * 100))

export default function FocalPointEditor({
  playerName,
  url,
  initialX,
  initialY,
  onSaved,
  onClose,
}: Props) {
  const [focal, setFocal] = useState({ x: initialX, y: initialY })
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  const dragging = useRef(false)

  function followPointer(e: React.PointerEvent) {
    const rect = e.currentTarget.getBoundingClientRect()
    setFocal({
      x: percent((e.clientX - rect.left) / rect.width),
      y: percent((e.clientY - rect.top) / rect.height),
    })
  }

  async function save() {
    setState('saving')
    const res = await fetch('/api/admin/photos', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName, focalX: focal.x, focalY: focal.y }),
    })
    if (res.ok) onSaved()
    else setState('failed')
  }

  return (
    <Modal
      onClose={onClose}
      labelledBy="focal-point-title"
      overlayClassName="bh-overlay"
      panelClassName="bh-dialog"
    >
      <h2 id="focal-point-title">Banner van {playerName}</h2>
      <p className="bh-note">Sleep het rondje naar wat altijd in beeld moet blijven.</p>
      <div
        className="bh-focal"
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          followPointer(e)
        }}
        onPointerMove={(e) => dragging.current && followPointer(e)}
        onPointerUp={() => {
          dragging.current = false
        }}
      >
        <img src={url} alt="" draggable={false} />
        <span style={{ left: `${focal.x}%`, top: `${focal.y}%` }} />
      </div>
      <p className="bh-note">Zo komt hij op de site:</p>
      <img
        src={url}
        alt=""
        className="bh-focal-result"
        style={{ objectPosition: `${focal.x}% ${focal.y}%` }}
      />
      {state === 'failed' && <p className="bh-message bad">Opslaan lukte niet.</p>}
      <div className="bh-actions">
        <button type="button" className="bh-button" onClick={save} disabled={state === 'saving'}>
          Opslaan
        </button>
        <button type="button" className="bh-button quiet" onClick={onClose}>
          Annuleren
        </button>
      </div>
    </Modal>
  )
}
