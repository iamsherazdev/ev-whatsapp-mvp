import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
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

  return NextResponse.json({ ok: true, conversations })
}
