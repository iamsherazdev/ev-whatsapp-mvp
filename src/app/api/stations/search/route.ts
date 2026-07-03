import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { lookupUkPostcode } from '@/lib/postcodes'
import { buildStationReply, searchStationsForCar } from '@/lib/openchargemap'

const SearchSchema = z.object({
  car: z.string().min(1),
  postcode: z.string().min(1)
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const input = SearchSchema.parse(body)

    const postcodeData = await lookupUkPostcode(input.postcode)
    const { route, stations } = await searchStationsForCar({
      car: input.car,
      postcode: postcodeData.postcode,
      latitude: postcodeData.latitude,
      longitude: postcodeData.longitude
    })

    return NextResponse.json({
      ok: true,
      route,
      postcode: postcodeData.postcode,
      stations,
      message: buildStationReply({ route, postcode: postcodeData.postcode, stations })
    })
  } catch (error) {
    console.error('Station search API failed:', error)
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Station search failed' },
      { status: 400 }
    )
  }
}
