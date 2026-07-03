import Link from 'next/link'
import { ConversationStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'

function statusClass(status: ConversationStatus) {
  if (status === 'HUMAN_REQUIRED') return 'badge danger'
  if (status === 'CLOSED') return 'badge'
  return 'badge warning'
}

export default async function AdminPage() {
  const conversations = await prisma.conversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    include: {
      customer: true,
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    },
    take: 100
  })

  return (
    <main className="container">
      <div className="header">
        <div>
          <h1>Admin Inbox</h1>
          <p className="muted">Conversations from WhatsApp Cloud API webhook.</p>
        </div>
        <nav className="nav">
          <Link href="/">Home</Link>
        </nav>
      </div>

      <div className="card list">
        {conversations.length === 0 ? (
          <p className="muted">No conversations yet. Send a webhook test or connect WhatsApp.</p>
        ) : (
          conversations.map((conversation) => {
            const latest = conversation.messages[0]
            return (
              <Link className="list-item" href={`/admin/conversations/${conversation.id}`} key={conversation.id}>
                <div>
                  <strong>{conversation.customer.name || conversation.phone}</strong>{' '}
                  <span className={statusClass(conversation.status)}>{conversation.status}</span>
                  <span className="badge">{conversation.stage}</span>
                  <span className="badge">{conversation.customer.type}</span>
                </div>
                <p className="muted">{latest?.messageText || 'No messages yet'}</p>
                <small className="muted">Last message: {conversation.lastMessageAt.toLocaleString()}</small>
              </Link>
            )
          })
        )}
      </div>
    </main>
  )
}
