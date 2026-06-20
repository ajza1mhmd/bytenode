export const tagNames = [
  'javascript', 'python', 'webdev', 'cybersecurity', 'cloud',
  'ai', 'machine-learning', 'devops', 'react', 'nodejs',
  'opensource', 'programming', 'internet', 'social', 'startup',
  'productivity', 'career', 'tutorial', 'linux', 'database'
];

export const seedTags = async (prisma, slugify) => {
  for (const name of tagNames) {
    const slug = slugify(name);
    await prisma.tag.upsert({ where: { slug }, update: {}, create: { name, slug } });
  }
  console.log(`Seeded ${tagNames.length} tags`);
};