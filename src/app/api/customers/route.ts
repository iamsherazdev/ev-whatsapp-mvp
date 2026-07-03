import { NextRequest, NextResponse } from 'next/server'
import { CustomerStatus, CustomerType } from '@prisma/client'
import { z } from 'zod'
import { normalizePhone } from '@/lib/phone'
import { prisma } from '@/lib/prisma'

const CreateCustomerSchema = z.object({
  phone: z.string().min(1),
  name: z.string().optional(),
  type: z.nativeEnum(CustomerType).optional(),
  status: z.nativeEnum(CustomerStatus).optional(),
  carMake: z.string().optional(),
  carModel: z.string().optional(),
  postcode: z.string().optional(),
  notes: z.string().optional()
})

export async function GET() {
  const customers = await prisma.customer.findMany({ orderBy: { updatedAt: 'desc' }, take: 100 })
  return NextResponse.json({ ok: true, customers })
}

export async function POST(req: NextRequest) {
  try {
    const input = CreateCustomerSchema.parse(await req.json())
    const phone = normalizePhone(input.phone)

    const customer = await prisma.customer.upsert({
      where: { phone },
      update: {
        name: input.name,
        type: input.type,
        status: input.status,
        carMake: input.carMake,
        carModel: input.carModel,
        postcode: input.postcode,
        notes: input.notes
      },
      create: {
        phone,
        name: input.name,
        type: input.type ?? CustomerType.EXISTING,
        status: input.status ?? CustomerStatus.ACTIVE,
        carMake: input.carMake,
        carModel: input.carModel,
        postcode: input.postcode,
        notes: input.notes
      }
    })

    return NextResponse.json({ ok: true, customer })
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Customer save failed' }, { status: 400 })
  }
}
