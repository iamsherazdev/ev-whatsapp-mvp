import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MessageDirection } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { ReplyForm } from '@/components/ReplyForm'

type PageProps = { params: Promise<{ id: string }> }

function messageClass(direction: MessageDirection) {
  if (direction === 'INBOUND') return 'message inbound'
  if (direction === 'OUTBOUND') return 'message outbound'
  return 'message system'
}

export default async function ConversationPage({ params }: PageProps) {
  const { id } = await params

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      customer: true,
      messages: { orderBy: { createdAt: 'asc' } },
      stationSearches: { orderBy: { createdAt: 'desc' }, take: 3 },
      payments: { orderBy: { createdAt: 'desc' } },
      chargingSessions: { orderBy: { createdAt: 'desc' } }
    }
  })

  if (!conversation) notFound()

  return (
    <main className="container">
      <div className="header">
        <div>
          <h1>{conversation.customer.name || conversation.phone}</h1>
          <p className="muted">
            {conversation.phone} · {conversation.status} · {conversation.stage} · {conversation.customer.type}
          </p>
        </div>
        <nav className="nav">
          <Link href="/admin">← Inbox</Link>
        </nav>
      </div>

      <div className="grid">
        <aside className="card">
          <h2>Customer</h2>
          <p><strong>Phone:</strong> {conversation.customer.phone}</p>
          <p><strong>Car:</strong> {conversation.customer.carMake || 'Not captured'} {conversation.customer.carModel || ''}</p>
          <p><strong>Postcode:</strong> {conversation.customer.postcode || 'Not captured'}</p>
          <p><strong>Type:</strong> {conversation.customer.type}</p>
          <p><strong>Status:</strong> {conversation.customer.status}</p>
          {conversation.customer.notes ? <p><strong>Notes:</strong> {conversation.customer.notes}</p> : null}

          <h2>Recent station searches</h2>
          {conversation.stationSearches.length === 0 ? (
            <p className="muted">No station searches yet.</p>
          ) : (
            conversation.stationSearches.map((search) => (
              <div key={search.id} className="list-item">
                <strong>{search.postcode}</strong>
                <p className="muted">{search.car} · {search.networkFilter}</p>
                <small>{search.createdAt.toLocaleString()}</small>
              </div>
            ))
          )}
        </aside>

        <section className="card">
          <h2>Messages</h2>
          <div className="message-list">
            {conversation.messages.map((message) => (
              <div className={messageClass(message.direction)} key={message.id}>
                <small className="muted">{message.direction} · {message.createdAt.toLocaleString()}</small>
                <div>{message.messageText}</div>
              </div>
            ))}
          </div>

          <h2>Manual reply</h2>
          <ReplyForm conversationId={conversation.id} />
        </section>
      </div>
    </main>
  )
}
