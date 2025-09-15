import { PrismaClient, Role, Plan } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Create Acme tenant
  const acmeTenant = await prisma.tenant.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      slug: 'acme',
      name: 'Acme Corporation',
      plan: Plan.FREE,
    },
  })

  // Create Globex tenant
  const globexTenant = await prisma.tenant.upsert({
    where: { slug: 'globex' },
    update: {},
    create: {
      slug: 'globex',
      name: 'Globex Corporation',
      plan: Plan.FREE,
    },
  })

  // Create Acme users
  await prisma.user.upsert({
    where: { 
      email_tenantId: {
        email: 'admin@acme.test',
        tenantId: acmeTenant.id
      }
    },
    update: {},
    create: {
      email: 'admin@acme.test',
      password: await bcrypt.hash('password', 10),
      role: Role.ADMIN,
      tenantId: acmeTenant.id,
    },
  })

  await prisma.user.upsert({
    where: { 
      email_tenantId: {
        email: 'user@acme.test',
        tenantId: acmeTenant.id
      }
    },
    update: {},
    create: {
      email: 'user@acme.test',
      password: await bcrypt.hash('password', 10),
      role: Role.MEMBER,
      tenantId: acmeTenant.id,
    },
  })

  // Create Globex users
  await prisma.user.upsert({
    where: { 
      email_tenantId: {
        email: 'admin@globex.test',
        tenantId: globexTenant.id
      }
    },
    update: {},
    create: {
      email: 'admin@globex.test',
      password: await bcrypt.hash('password', 10),
      role: Role.ADMIN,
      tenantId: globexTenant.id,
    },
  })

  await prisma.user.upsert({
    where: { 
      email_tenantId: {
        email: 'user@globex.test',
        tenantId: globexTenant.id
      }
    },
    update: {},
    create: {
      email: 'user@globex.test',
      password: await bcrypt.hash('password', 10),
      role: Role.MEMBER,
      tenantId: globexTenant.id,
    },
  })

  console.log('Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })