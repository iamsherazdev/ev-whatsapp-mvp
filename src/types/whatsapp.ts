export type WhatsAppTextMessage = {
  from: string
  id: string
  timestamp?: string
  type: string
  text?: {
    body?: string
  }
  image?: {
    id?: string
    mime_type?: string
    sha256?: string
  }
}

export type WhatsAppWebhookBody = {
  object?: string
  entry?: Array<{
    id?: string
    changes?: Array<{
      field?: string
      value?: {
        messaging_product?: string
        metadata?: {
          display_phone_number?: string
          phone_number_id?: string
        }
        contacts?: Array<{
          profile?: { name?: string }
          wa_id?: string
        }>
        messages?: WhatsAppTextMessage[]
        statuses?: unknown[]
      }
    }>
  }>
}

export type ParsedIncomingWhatsAppMessage = {
  from: string
  messageId: string
  text: string
  type: string
  raw: unknown
  contactName?: string
}
