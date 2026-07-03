import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="container">
      <div className="header">
        <div>
          <h1>EV WhatsApp MVP</h1>
          <p className="muted">Local starter for WhatsApp lead capture, station lookup, and human inbox.</p>
        </div>
        <nav className="nav">
          <Link href="/admin">Admin Inbox</Link>
        </nav>
      </div>

      <section className="card">
        <h2>Local MVP status</h2>
        <p>
          Start with the admin inbox, then connect WhatsApp Cloud API when you are ready. In local mode,
          <code> MOCK_WHATSAPP=true </code> logs outbound WhatsApp replies instead of sending them.
        </p>
        <p>
          <Link href="/admin">Open Admin Inbox →</Link>
        </p>
      </section>
    </main>
  )
}
