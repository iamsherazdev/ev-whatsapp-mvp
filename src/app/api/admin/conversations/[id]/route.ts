import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      customer: true,
      messages: {
        orderBy: { createdAt: 'asc' }
      },
      stationSearches: {
        orderBy: { createdAt: 'desc' },
        take: 3
      },
      payments: {
        orderBy: { createdAt: 'desc' }
      },
      chargingSessions: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!conversation) {
    return NextResponse.json({ ok: false, error: 'Conversation not found' }, { status: 404 })
  }

  return NextResponse.json({ ok: true, conversation })
}
