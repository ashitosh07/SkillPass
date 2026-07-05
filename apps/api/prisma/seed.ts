import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ROLES = ['Customer', 'Worker', 'Society', 'Admin', 'Support'];

const CITY = 'Pune';

// Dev-only bootstrap admin. Sign in with phone OTP as normal — this phone number
// is granted the Admin role automatically so there's a way into /admin/* locally.
const DEV_ADMIN_PHONE = '+910000000000';

const CATALOG = [
  {
    name: 'Electrician',
    slug: 'electrician',
    skills: ['Wiring', 'Fan installation', 'Switchboard repair'],
    services: [{ name: 'Ceiling fan installation', labour: 350, visitation: 50, duration: 60 }],
  },
  {
    name: 'Plumber',
    slug: 'plumber',
    skills: ['Leak repair', 'Tap fitting'],
    services: [{ name: 'Tap replacement', labour: 250, visitation: 50, duration: 45 }],
  },
  {
    name: 'AC Technician',
    slug: 'ac-technician',
    skills: ['AC servicing', 'Gas refill'],
    services: [{ name: 'Split AC service', labour: 500, visitation: 0, duration: 90 }],
  },
  {
    name: 'Carpenter',
    slug: 'carpenter',
    skills: ['Furniture repair', 'Door fitting'],
    services: [{ name: 'Door hinge repair', labour: 300, visitation: 50, duration: 60 }],
  },
];

async function ensureSkill(categoryId: string, name: string) {
  const found = await prisma.skill.findFirst({ where: { categoryId, name } });
  return found ?? prisma.skill.create({ data: { categoryId, name } });
}

async function ensureService(categoryId: string, name: string) {
  const found = await prisma.service.findFirst({ where: { categoryId, name } });
  return found ?? prisma.service.create({ data: { categoryId, name } });
}

async function ensureRateCard(
  serviceId: string,
  city: string,
  labour: number,
  visitation: number,
  duration: number,
) {
  const found = await prisma.rateCard.findFirst({ where: { serviceId, city } });
  return (
    found ??
    prisma.rateCard.create({
      data: { serviceId, city, baseLabour: labour, visitationFee: visitation, durationMin: duration },
    })
  );
}

async function main() {
  for (const name of ROLES) {
    await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const category of CATALOG) {
    const cat = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: { name: category.name, slug: category.slug },
    });
    for (const skill of category.skills) {
      await ensureSkill(cat.id, skill);
    }
    for (const svc of category.services) {
      const service = await ensureService(cat.id, svc.name);
      await ensureRateCard(service.id, CITY, svc.labour, svc.visitation, svc.duration);
    }
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'Admin' } });
  const adminUser = await prisma.user.upsert({
    where: { phoneE164: DEV_ADMIN_PHONE },
    update: {},
    create: { phoneE164: DEV_ADMIN_PHONE, phoneVerified: true, displayName: 'Dev Admin' },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
    update: {},
    create: { userId: adminUser.id, roleId: adminRole.id },
  });

  // eslint-disable-next-line no-console
  console.log(`Seeded ${ROLES.length} roles and ${CATALOG.length} categories (skills, services, ${CITY} rate cards).`);
  // eslint-disable-next-line no-console
  console.log(`Dev admin: sign in via OTP with phone ${DEV_ADMIN_PHONE} to access /admin/* endpoints.`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
