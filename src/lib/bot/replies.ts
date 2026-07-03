import { detectCarRoute } from '@/lib/openchargemap'

export function welcomeAskCarReply(): string {
  return 'Hi, thanks for contacting us. We can help you with EV charging offers. Which car are you using?'
}

export function askPostcodeReply(): string {
  return 'Okay. Please share your postcode so we can check the nearest available charging stations near you.'
}

export function checkingStationsReply(): string {
  return 'Thank you. Please wait while we check the nearest available charging stations for your postcode.'
}

export function existingCustomerReply(name?: string | null): string {
  if (name) {
    return `Hi ${name}, welcome back. I’m passing this to our team so they can help you with your charging request.`
  }

  return 'Welcome back. I’m passing this to our team so they can help you with your charging request.'
}

export function paymentReply(): string {
  return [
    'We take payment through TapTap Send. You need to create a TapTap Send account, add a recipient, select country as Pakistan, and use our UBL account details.',
    '',
    'Once payment is done, please send us the payment screenshot here so we can confirm and proceed.',
    '',
    'Note: Add your saved /ubl details here in WhatsApp quick replies or in the admin dashboard later.'
  ].join('\n')
}

export function processReply(): string {
  return [
    'The process is simple:',
    '',
    '1. Visit the supported charging station.',
    '2. Park your car at the charger.',
    '3. Connect your car to the charger.',
    '4. Send us the station postcode and machine/charger number.',
    '5. We will start the charging from our side.',
    '6. Once charging is complete, you can unplug and leave.'
  ].join('\n')
}

export function atStationReply(): string {
  return 'Great. Please send us the station postcode and machine/charger number shown on the charging unit. Our team will then help start the charging.'
}

export function payAfterChargeReply(): string {
  return 'No problem. For new customers who are unsure, we can allow payment after the charging is completed.'
}

export function offerReplyForCar(car?: string | null): string {
  const route = detectCarRoute(car || '')

  if (route.code === 'TESLA_CUSTOMER_IONITY') {
    return 'For your Tesla, we currently have Ionity charging offers starting from £10 per complete charge. Other Ionity offers are also available in our WhatsApp Catalog.'
  }

  if (route.code === 'MG_MANUAL_CHECK') {
    return 'For your MG, charging options can depend on the nearest supported station. Our team can confirm the best available option for your postcode.'
  }

  if (route.code === 'NON_TESLA_TESLA_PUBLIC') {
    return `For your ${car}, our Tesla Public Charging offers start from £5 per complete charge. The exact available offer can depend on the station and package selected from our WhatsApp Catalog.`
  }

  return 'Our offers start from £5 per complete charge. May I know which car you are using so I can guide you with the correct offer?'
}

export function generalAfterStationReply(car?: string | null): string {
  return [
    offerReplyForCar(car),
    '',
    'You can use one of the supported nearby stations we shared. When you reach the station, send us the station postcode and machine/charger number.'
  ].join('\n')
}

export function humanRequiredReply(): string {
  return 'Thank you. I’m passing this to our team now so they can check and guide you properly.'
}
