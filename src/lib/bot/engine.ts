import { ConversationStage, ConversationStatus, Customer, CustomerType, MessageDirection, MessageType } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { lookupUkPostcode, looksLikeUkPostcode } from '@/lib/postcodes'
import { buildStationReply, searchStationsForCar } from '@/lib/openchargemap'
import {
  askPostcodeReply,
  atStationReply,
  checkingStationsReply,
  existingCustomerReply,
  generalAfterStationReply,
  humanRequiredReply,
  offerReplyForCar,
  payAfterChargeReply,
  paymentReply,
  processReply,
  welcomeAskCarReply
} from '@/lib/bot/replies'

function normalizeIntentText(text: string): string {
  return String(text || '').toLowerCase().trim()
}

function isPaymentIntent(text: string): boolean {
  const t = normalizeIntentText(text)
  return ['pay', 'payment', 'taptap', 'bank', 'ubl', 'transfer', 'money'].some((word) => t.includes(word))
}

function isProcessIntent(text: string): boolean {
  const t = normalizeIntentText(text)
  return ['how it work', 'how does it work', 'process', 'what to do', 'how to charge', 'start charge'].some((phrase) =>
    t.includes(phrase)
  )
}

function isOfferIntent(text: string): boolean {
  const t = normalizeIntentText(text)
  return ['offer', 'price', 'cost', 'charges', 'charge price', 'deal', 'catalog', 'how much'].some((word) =>
    t.includes(word)
  )
}

function isAtStationIntent(text: string): boolean {
  const t = normalizeIntentText(text)
  return ['i am here', 'reached', 'at station', 'machine', 'charger number', 'charger no', 'start it', 'start charging'].some(
    (phrase) => t.includes(phrase)
  )
}

function isTrustOrPayAfterIntent(text: string): boolean {
  const t = normalizeIntentText(text)
  return ['fake', 'real', 'trust', 'pay after', 'after charge', 'pay later', 'scam'].some((phrase) => t.includes(phrase))
}

function extractPotentialPostcode(text: string): string | null {
  const cleaned = String(text || '').toUpperCase()
  const match = cleaned.match(/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/)
  return match?.[0] || null
}

export async function findOrCreateCustomer(phone: string, name?: string | null): Promise<Customer> {
  const existing = await prisma.customer.findUnique({ where: { phone } })
  if (existing) return existing

  return prisma.customer.create({
    data: {
      phone,
      name: name || null,
      type: CustomerType.LEAD
    }
  })
}

export async function findOrCreateOpenConversation(customer: Customer) {
  const open = await prisma.conversation.findFirst({
    where: {
      customerId: customer.id,
      status: { not: ConversationStatus.CLOSED }
    },
    orderBy: { updatedAt: 'desc' }
  })

  if (open) return open

  return prisma.conversation.create({
    data: {
      customerId: customer.id,
      phone: customer.phone,
      stage: ConversationStage.NEW,
      status: ConversationStatus.BOT_ACTIVE
    }
  })
}

export async function saveInboundMessage(args: {
  conversationId: string
  text: string
  messageId?: string
  raw?: unknown
  type?: MessageType
}) {
  return prisma.message.create({
    data: {
      conversationId: args.conversationId,
      direction: MessageDirection.INBOUND,
      messageType: args.type || MessageType.TEXT,
      messageText: args.text,
      whatsappMessageId: args.messageId,
      rawPayload: args.raw as any
    }
  })
}

export async function saveOutboundMessage(args: { conversationId: string; text: string }) {
  return prisma.message.create({
    data: {
      conversationId: args.conversationId,
      direction: MessageDirection.OUTBOUND,
      messageType: MessageType.TEXT,
      messageText: args.text
    }
  })
}

export async function processIncomingText(args: {
  customer: Customer
  conversationId: string
  text: string
}): Promise<{ reply: string; stage: ConversationStage; status: ConversationStatus }> {
  const customer = args.customer
  const text = String(args.text || '').trim()

  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { id: args.conversationId }
  })

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { lastMessageAt: new Date() }
  })

  // Existing customers should not be routed through the new-lead sales flow.
  if (customer.type === CustomerType.EXISTING && conversation.stage === ConversationStage.NEW) {
    const updated = await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        stage: ConversationStage.HUMAN_REQUIRED,
        status: ConversationStatus.HUMAN_REQUIRED
      }
    })

    return {
      reply: existingCustomerReply(customer.name),
      stage: updated.stage,
      status: updated.status
    }
  }

  if (conversation.status === ConversationStatus.HUMAN_REQUIRED) {
    return {
      reply: 'Your message has been received. Our team will reply shortly.',
      stage: conversation.stage,
      status: conversation.status
    }
  }

  if (conversation.stage === ConversationStage.NEW) {
    const updated = await prisma.conversation.update({
      where: { id: conversation.id },
      data: { stage: ConversationStage.ASKED_CAR, status: ConversationStatus.BOT_ACTIVE }
    })

    return {
      reply: welcomeAskCarReply(),
      stage: updated.stage,
      status: updated.status
    }
  }

  if (conversation.stage === ConversationStage.ASKED_CAR) {
    const carText = text

    await prisma.customer.update({
      where: { id: customer.id },
      data: { carMake: carText }
    })

    const updated = await prisma.conversation.update({
      where: { id: conversation.id },
      data: { stage: ConversationStage.ASKED_POSTCODE }
    })

    return {
      reply: askPostcodeReply(),
      stage: updated.stage,
      status: updated.status
    }
  }

  if (conversation.stage === ConversationStage.ASKED_POSTCODE) {
    const postcode = extractPotentialPostcode(text) || text

    if (!looksLikeUkPostcode(postcode)) {
      return {
        reply: 'This postcode does not look valid. Please send your correct UK postcode, for example SW1A 1AA.',
        stage: conversation.stage,
        status: conversation.status
      }
    }

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { stage: ConversationStage.CHECKING_STATION }
    })

    try {
      const postcodeData = await lookupUkPostcode(postcode)
      const latestCustomer = await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } })
      const car = latestCustomer.carMake || text

      await prisma.customer.update({
        where: { id: customer.id },
        data: { postcode: postcodeData.postcode }
      })

      const { route, stations, rawStations } = await searchStationsForCar({
        car,
        postcode: postcodeData.postcode,
        latitude: postcodeData.latitude,
        longitude: postcodeData.longitude
      })

      await prisma.stationSearch.create({
        data: {
          customerId: customer.id,
          conversationId: conversation.id,
          car,
          postcode: postcodeData.postcode,
          networkFilter: route.networkFilter,
          stationsJson: rawStations as any
        }
      })

      const reply = buildStationReply({ route, postcode: postcodeData.postcode, stations })

      const updated = await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          stage: stations.length ? ConversationStage.STATION_SHARED : ConversationStage.HUMAN_REQUIRED,
          status: stations.length ? ConversationStatus.BOT_ACTIVE : ConversationStatus.HUMAN_REQUIRED
        }
      })

      return {
        reply: [checkingStationsReply(), '', reply].join('\n'),
        stage: updated.stage,
        status: updated.status
      }
    } catch (error) {
      console.error('Station lookup failed:', error)

      const updated = await prisma.conversation.update({
        where: { id: conversation.id },
        data: { stage: ConversationStage.HUMAN_REQUIRED, status: ConversationStatus.HUMAN_REQUIRED }
      })

      return {
        reply: 'Sorry, we could not check the stations automatically right now. Please wait while our team checks manually.',
        stage: updated.stage,
        status: updated.status
      }
    }
  }

  if (conversation.stage === ConversationStage.STATION_SHARED) {
    const latestCustomer = await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } })

    const maybePostcode = extractPotentialPostcode(text)
    if (maybePostcode && maybePostcode !== latestCustomer.postcode) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { stage: ConversationStage.ASKED_POSTCODE }
      })
      return processIncomingText({ customer: latestCustomer, conversationId: conversation.id, text: maybePostcode })
    }

    if (isAtStationIntent(text)) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { stage: ConversationStage.HUMAN_REQUIRED, status: ConversationStatus.HUMAN_REQUIRED }
      })
      return {
        reply: atStationReply(),
        stage: ConversationStage.HUMAN_REQUIRED,
        status: ConversationStatus.HUMAN_REQUIRED
      }
    }

    if (isPaymentIntent(text)) {
      return { reply: paymentReply(), stage: conversation.stage, status: conversation.status }
    }

    if (isProcessIntent(text)) {
      return { reply: processReply(), stage: conversation.stage, status: conversation.status }
    }

    if (isTrustOrPayAfterIntent(text)) {
      return { reply: payAfterChargeReply(), stage: conversation.stage, status: conversation.status }
    }

    if (isOfferIntent(text)) {
      return { reply: offerReplyForCar(latestCustomer.carMake), stage: conversation.stage, status: conversation.status }
    }

    return {
      reply: generalAfterStationReply(latestCustomer.carMake),
      stage: conversation.stage,
      status: conversation.status
    }
  }

  return {
    reply: humanRequiredReply(),
    stage: conversation.stage,
    status: conversation.status
  }
}
