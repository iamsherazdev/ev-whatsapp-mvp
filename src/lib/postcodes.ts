export type PostcodeLookupResult = {
  postcode: string
  latitude: number
  longitude: number
  country?: string
  region?: string | null
  adminDistrict?: string | null
}

export function normalizePostcode(value: string): string {
  return String(value ?? '').trim().replace(/\s+/g, '').toUpperCase()
}

export function looksLikeUkPostcode(value: string): boolean {
  const postcode = String(value ?? '').trim().toUpperCase()
  // Practical UK postcode matcher, good enough for flow detection.
  return /^([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/.test(postcode)
}

export async function lookupUkPostcode(rawPostcode: string): Promise<PostcodeLookupResult> {
  const postcode = normalizePostcode(rawPostcode)

  if (!postcode) {
    throw new Error('Postcode is required')
  }

  const response = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  })

  const data = await response.json().catch(() => null)

  if (!response.ok || data?.status !== 200 || !data?.result) {
    throw new Error('Invalid UK postcode')
  }

  return {
    postcode: data.result.postcode,
    latitude: data.result.latitude,
    longitude: data.result.longitude,
    country: data.result.country,
    region: data.result.region,
    adminDistrict: data.result.admin_district
  }
}
