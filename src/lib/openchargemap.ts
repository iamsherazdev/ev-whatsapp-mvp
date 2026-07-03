import { getEnv, getEnvNumber } from '@/lib/env'

export type CarRoute = {
  code: 'TESLA_CUSTOMER_IONITY' | 'NON_TESLA_TESLA_PUBLIC' | 'MG_MANUAL_CHECK' | 'UNKNOWN_CAR'
  label: string
  preferredOperators: string[]
  offerText: string
  searchLabel: string
  networkFilter: string
}

export type StationForBot = {
  ocmId: number | string
  name: string
  operator: string
  address: string
  postcode: string | null
  distanceKm: number | null
  connections: string
  googleMapsUrl: string | null
  ocmUrl: string | null
}

let referenceDataCache: { expiresAt: number; data: any } | null = null

function cleanText(value: unknown): string {
  return String(value ?? '').trim()
}

function normalizeText(value: unknown): string {
  return cleanText(value).toLowerCase()
}

export function detectCarRoute(carInput: string): CarRoute {
  const car = normalizeText(carInput)

  if (!car) {
    return {
      code: 'UNKNOWN_CAR',
      label: 'Unknown car',
      preferredOperators: [],
      offerText: 'Please share your car make/model so we can check the correct offer.',
      searchLabel: 'supported charging station options',
      networkFilter: 'all'
    }
  }

  const isTesla =
    car.includes('tesla') ||
    car.includes('model 3') ||
    car.includes('model y') ||
    car.includes('model s') ||
    car.includes('model x')

  if (isTesla) {
    return {
      code: 'TESLA_CUSTOMER_IONITY',
      label: 'Tesla customer',
      preferredOperators: ['ionity'],
      offerText: 'For Tesla models, we currently have Ionity charging offers starting from £10 per complete charge.',
      searchLabel: 'Ionity charging station options',
      networkFilter: 'ionity'
    }
  }

  if (car.includes('mg')) {
    return {
      code: 'MG_MANUAL_CHECK',
      label: 'MG customer',
      preferredOperators: [],
      offerText: 'For MG, charging options can depend on the nearest supported station. Our team can confirm the best available option for your postcode.',
      searchLabel: 'supported charging station options',
      networkFilter: 'all'
    }
  }

  return {
    code: 'NON_TESLA_TESLA_PUBLIC',
    label: 'Non-Tesla customer',
    preferredOperators: ['tesla'],
    offerText: 'Our Tesla Public Charging offers start from £5 per complete charge. The exact available offer can depend on the station and package selected.',
    searchLabel: 'Tesla Public Charging candidate station options',
    networkFilter: 'tesla'
  }
}

function getOperatorTitle(operator: any): string {
  if (!operator) return ''
  return operator.Title || operator.title || operator.Description || operator.description || ''
}

function getStationAddress(station: any): string {
  const address = station?.AddressInfo || {}
  return [
    address.Title,
    address.AddressLine1,
    address.AddressLine2,
    address.Town,
    address.StateOrProvince,
    address.Postcode
  ]
    .filter(Boolean)
    .join(', ')
}

function getConnectionSummary(station: any): string {
  const connections = station?.Connections || []

  if (!connections.length) return 'Connector details not available'

  return connections
    .slice(0, 3)
    .map((connection: any) => {
      const type =
        connection?.ConnectionType?.Title ||
        connection?.ConnectionType?.FormalName ||
        connection?.ConnectionType?.description ||
        'Connector'

      const power = connection?.PowerKW ? `${connection.PowerKW}kW` : null
      const quantity = connection?.Quantity ? `x${connection.Quantity}` : null

      return [type, power, quantity].filter(Boolean).join(' ')
    })
    .join(', ')
}

function mapStation(station: any): StationForBot {
  const address = station?.AddressInfo || {}
  const operator = getOperatorTitle(station?.OperatorInfo)
  const latitude = address.Latitude
  const longitude = address.Longitude

  return {
    ocmId: station.ID,
    name: address.Title || operator || 'Charging Station',
    operator: operator || 'Unknown Operator',
    address: getStationAddress(station),
    postcode: address.Postcode || null,
    distanceKm: typeof address.Distance === 'number' ? Number(address.Distance.toFixed(2)) : null,
    connections: getConnectionSummary(station),
    googleMapsUrl:
      latitude && longitude ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}` : null,
    ocmUrl: station.ID ? `https://openchargemap.org/site/poi/details/${station.ID}` : null
  }
}

async function fetchOcmJson(path: string, params?: Record<string, string | number>) {
  const apiKey = getEnv('OPENCHARGEMAP_API_KEY')
  const clientName = getEnv('OCM_CLIENT_NAME', 'ev-whatsapp-mvp')

  if (!apiKey) {
    throw new Error('Missing OPENCHARGEMAP_API_KEY')
  }

  const url = new URL(`https://api.openchargemap.io/v3/${path}`)

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value))
    }
  }

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'X-API-Key': apiKey,
      'User-Agent': clientName
    },
    cache: 'no-store'
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    console.error('OpenChargeMap API error:', response.status, data)
    throw new Error(`OpenChargeMap API error: ${response.status}`)
  }

  return data
}

async function getReferenceData() {
  if (referenceDataCache && referenceDataCache.expiresAt > Date.now()) {
    return referenceDataCache.data
  }

  const data = await fetchOcmJson('referencedata')
  referenceDataCache = {
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    data
  }

  return data
}

async function findOperatorIds(keywords: string[]): Promise<number[]> {
  if (!keywords.length) return []

  const referenceData = await getReferenceData()
  const operators = referenceData?.Operators || []
  const lowerKeywords = keywords.map(normalizeText)

  return operators
    .filter((operator: any) => {
      const title = normalizeText(getOperatorTitle(operator))
      return lowerKeywords.some((keyword) => title.includes(keyword))
    })
    .map((operator: any) => operator.ID)
    .filter(Boolean)
}

export async function searchStationsForCar(args: {
  car: string
  postcode: string
  latitude: number
  longitude: number
}): Promise<{ route: CarRoute; stations: StationForBot[]; rawStations: any[] }> {
  const route = detectCarRoute(args.car)
  const distance = getEnvNumber('DEFAULT_SEARCH_DISTANCE_KM', 25)
  const maxresults = getEnvNumber('DEFAULT_MAX_RESULTS', 8)
  const client = getEnv('OCM_CLIENT_NAME', 'ev-whatsapp-mvp')

  let operatorIds: number[] = []
  if (route.preferredOperators.length) {
    operatorIds = await findOperatorIds(route.preferredOperators)
  }

  const baseParams: Record<string, string | number> = {
    output: 'json',
    countrycode: 'GB',
    latitude: args.latitude,
    longitude: args.longitude,
    distance,
    distanceunit: 'km',
    maxresults,
    compact: 'false',
    verbose: 'true',
    includecomments: 'false',
    client
  }

  if (operatorIds.length) {
    baseParams.operatorid = operatorIds.join(',')
  }

  let rawStations = await fetchOcmJson('poi', baseParams)

  if ((!Array.isArray(rawStations) || rawStations.length === 0) && operatorIds.length) {
    const fallbackParams = { ...baseParams }
    delete fallbackParams.operatorid
    rawStations = await fetchOcmJson('poi', fallbackParams)
  }

  const rawArray = Array.isArray(rawStations) ? rawStations : []

  let stations = rawArray
    .map(mapStation)
    .filter((station) => station.address)
    .sort((a, b) => {
      if (a.distanceKm === null) return 1
      if (b.distanceKm === null) return -1
      return a.distanceKm - b.distanceKm
    })

  if (route.preferredOperators.length) {
    const preferredStations = stations.filter((station) => {
      const text = normalizeText(`${station.name} ${station.operator} ${station.address}`)
      return route.preferredOperators.some((keyword) => text.includes(normalizeText(keyword)))
    })

    if (preferredStations.length) stations = preferredStations
  }

  return { route, stations, rawStations: rawArray }
}

export function buildStationReply(args: { route: CarRoute; postcode: string; stations: StationForBot[] }): string {
  const { route, postcode, stations } = args

  if (!stations.length) {
    return [
      route.offerText,
      '',
      `We checked near ${postcode}, but we could not find a suitable ${route.searchLabel} from Open Charge Map at the moment.`,
      '',
      'Please send another nearby postcode, or wait while our team checks manually.'
    ].join('\n')
  }

  const stationLines = stations.slice(0, 3).map((station, index) => {
    const distance = station.distanceKm !== null ? ` — approx. ${station.distanceKm} km away` : ''

    return [
      `${index + 1}. ${station.name}${distance}`,
      `   ${station.address}`,
      `   Operator: ${station.operator}`,
      `   Connectors: ${station.connections}`,
      station.googleMapsUrl ? `   Map: ${station.googleMapsUrl}` : ''
    ]
      .filter(Boolean)
      .join('\n')
  })

  return [
    route.offerText,
    '',
    `These are nearby ${route.searchLabel}:`,
    '',
    ...stationLines,
    '',
    'Important: Live charger availability can change, so please message us before visiting and our team will confirm.',
    '',
    'When you reach the station, send us:',
    '1. Station postcode',
    '2. Machine/charger number',
    '3. Your selected offer',
    '',
    'Then we will start the charging from our side.'
  ].join('\n')
}
