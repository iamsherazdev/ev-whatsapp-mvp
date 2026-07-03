import { NextRequest, NextResponse } from 'next/server'
import { ConversationStage, ConversationStatus, MessageDirection, MessageType } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { sendWhatsAppText } from '@/lib/whatsapp'

type Params = { params: Promise<{ id: string }> }

const ReplySchema = z.object({
  message: z.string().min(1)
})

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const body = await req.json()
    const input = ReplySchema.parse(body)

    const conversation = await prisma.conversation.findUnique({ where: { id } })
    if (!conversation) {
      return NextResponse.json({ ok: false, error: 'Conversation not found' }, { status: 404 })
    }

    await sendWhatsAppText(conversation.phone, input.message)

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: MessageDirection.OUTBOUND,
        messageType: MessageType.TEXT,
        messageText: input.message
      }
    })

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        status: ConversationStatus.HUMAN_REQUIRED,
        stage: ConversationStage.HUMAN_REQUIRED,
        lastMessageAt: new Date()
      }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Admin reply failed:', error)
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Reply failed' }, { status: 400 })
  }
}
