import { NextRequest, NextResponse } from 'next/server'
import { MessageType } from '@prisma/client'
import { getEnv } from '@/lib/env'
import { parseIncomingWhatsAppMessages, sendWhatsAppText } from '@/lib/whatsapp'
import {
  findOrCreateCustomer,
  findOrCreateOpenConversation,
  processIncomingText,
  saveInboundMessage,
  saveOutboundMessage
} from '@/lib/bot/engine'
import type { WhatsAppWebhookBody } from '@/types/whatsapp'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const mode = url.searchParams.get('hub.mode')
  const token = url.searchParams.get('hub.verify_token')
  const challenge = url.searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === getEnv('WHATSAPP_VERIFY_TOKEN')) {
    return new NextResponse(challenge ?? '', { status: 200 })
  }

  return NextResponse.json({ error: 'Webhook verification failed' }, { status: 403 })
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as WhatsAppWebhookBody
  const messages = parseIncomingWhatsAppMessages(body)

  const results = []

  for (const incoming of messages) {
    try {
      const customer = await findOrCreateCustomer(incoming.from, incoming.contactName)
      const conversation = await findOrCreateOpenConversation(customer)

      await saveInboundMessage({
        conversationId: conversation.id,
        text: incoming.text,
        messageId: incoming.messageId,
        raw: incoming.raw,
        type: incoming.type === 'image' ? MessageType.IMAGE : MessageType.TEXT
      })

      const { reply } = await processIncomingText({
        customer,
        conversationId: conversation.id,
        text: incoming.text
      })

      await sendWhatsAppText(incoming.from, reply)
      await saveOutboundMessage({ conversationId: conversation.id, text: reply })

      results.push({ from: incoming.from, ok: true })
    } catch (error) {
      console.error('WhatsApp webhook processing failed:', error)
      results.push({ from: incoming.from, ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results })
}
