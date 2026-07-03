'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function ReplyForm({ conversationId }: { conversationId: string }) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`/api/admin/conversations/${conversationId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      })

      const data = await response.json()
      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Reply failed')
      }

      setMessage('')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reply failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <textarea
        rows={4}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Type manual WhatsApp reply..."
      />
      {error ? <p className="muted">Error: {error}</p> : null}
      <button type="submit" disabled={loading || !message.trim()}>
        {loading ? 'Sending...' : 'Send Reply'}
      </button>
    </form>
  )
}
