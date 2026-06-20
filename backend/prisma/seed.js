import { PrismaClient } from '@prisma/client';
import { seedTags } from './seeds/tags.seed.js';

const prisma = new PrismaClient();

const slugify = (str) =>
  str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

async function main() {
  await seedTags(prisma, slugify);
  // later: await seedUsers(prisma, slugify);
}

main()
  .catch( (e) => { 
    console.error(e); process.exit(1);
  })
  .finally( () => 
    prisma.$disconnect()
   );