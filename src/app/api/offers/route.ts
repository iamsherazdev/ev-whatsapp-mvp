import { NextRequest, NextResponse } from 'next/server'
import { CarType, NetworkType } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

const CreateOfferSchema = z.object({
  title: z.string().min(1),
  network: z.nativeEnum(NetworkType),
  carType: z.nativeEnum(CarType),
  price: z.string().min(1),
  currency: z.string().default('GBP'),
  description: z.string().optional(),
  isActive: z.boolean().default(true)
})

export async function GET() {
  const offers = await prisma.offer.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ ok: true, offers })
}

export async function POST(req: NextRequest) {
  try {
    const input = CreateOfferSchema.parse(await req.json())
    const offer = await prisma.offer.create({ data: input })
    return NextResponse.json({ ok: true, offer })
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Offer save failed' }, { status: 400 })
  }
}
