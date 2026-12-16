'use client'

import { useCallback, useEffect, useState } from 'react'
import type { AdminUser } from '@/features/admin/api/admin-user'
import UserCard from '@/features/admin/components/UserCard'

type Message = { text: string; bad: boolean }

const send = (method: 'POST' | 'PATCH' | 'DELETE', body: unknown) =>
  fetch('/admin/api/users', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

export default function UsersScreen() {
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [newEmail, setNewEmail] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState<Message | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/admin/api/users')
    setUsers(res.ok ? await res.json() : [])
    if (!res.ok) setMessage({ text: 'De gebruikers laden niet. Log opnieuw in.', bad: true })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function run(email: string, request: Promise<Response>, done: string) {
    setSaving(email)
    const res = await request
    setMessage(
      res.ok ? { text: done, bad: false } : { text: `Dat lukte niet voor ${email}.`, bad: true },
    )
    await load()
    setSaving(null)
    return res.ok
  }

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const email = newEmail.trim()
    const added = await run(
      email,
      send('POST', { email }),
      `${email} staat erbij. Zet hieronder aan waar diegene bij mag.`,
    )
    if (added) setNewEmail('')
  }

  function remove(email: string) {
    if (!confirm(`Mag ${email} niet meer in het beheer?`)) return
    run(email, send('DELETE', { email }), `${email} heeft geen toegang meer.`)
  }

  return (
    <>
      <form onSubmit={add} className="bh-inline-form">
        <input
          type="email"
          required
          aria-label="Google-adres van de nieuwe gebruiker"
          placeholder="Google-adres"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          className="bh-input"
        />
        <button type="submit" className="bh-button" disabled={saving !== null || !newEmail.trim()}>
          Toevoegen
        </button>
      </form>
      {message && (
        <p role="status" className={`bh-message ${message.bad ? 'bad' : ''}`}>
          {message.text}
        </p>
      )}
      {users === null && <p className="bh-note">Gebruikers laden</p>}
      <ul className="bh-columns">
        {users?.map((user) => (
          <UserCard
            key={user.email}
            user={user}
            saving={saving !== null}
            onChange={(key, value) =>
              run(
                user.email,
                send('PATCH', { email: user.email, key, value }),
                `Opgeslagen voor ${user.email}.`,
              )
            }
            onRemove={() => remove(user.email)}
          />
        ))}
      </ul>
    </>
  )
}
