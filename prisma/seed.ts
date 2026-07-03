import { PrismaClient, CarType, CustomerType, NetworkType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.offer.createMany({
    data: [
      {
        title: 'Tesla Public Charging — Complete Charge',
        network: NetworkType.TESLA_PUBLIC,
        carType: CarType.NON_TESLA,
        price: '5.00',
        description: 'Starting offer for supported non-Tesla EVs at candidate Tesla Public Charging stations.'
      },
      {
        title: 'Ionity Tesla Charging — Complete Charge',
        network: NetworkType.IONITY,
        carType: CarType.TESLA,
        price: '10.00',
        description: 'Starting Ionity offer for Tesla models.'
      },
      {
        title: 'MG Manual Check',
        network: NetworkType.OTHER,
        carType: CarType.MG,
        price: '0.00',
        description: 'MG charging options require manual confirmation by the team.'
      }
    ],
    skipDuplicates: true
  })

  await prisma.customer.upsert({
    where: { phone: '447000000000' },
    update: {},
    create: {
      phone: '447000000000',
      name: 'Demo Existing Customer',
      type: CustomerType.EXISTING,
      carMake: 'Tesla',
      carModel: 'Model 3',
      postcode: 'SW1A1AA',
      notes: 'Seeded existing customer for local testing.'
    }
  })

  console.log('Seed completed')
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
