import { title } from 'node:process';
import prisma from '../config/db.js';
import { slugify } from '../utils/slugify.js';
import { tagNames } from '../../prisma/seeds/tags.seed';

const calculateReadTime = (content) => {
    const text = content.replace(/<[^>]*>/g, ' ');
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
}

const generateUniqueSlug = async (title) => {
    const base = slugify(title);
    let slug = base;
    let counter = 1;

    while (await prisma.post.findUnique({ where: {slug} })) {
        slug = `${base}-${counter}`;
        counter++;
    }
    return slug;
}

const upsertTags = async (tagNames) => {
    const tagIds = [];

    for(const raw of tagNames) {
        const name = raw.trim();

        if(!name) continue;
        const slug = slugify(name);
        const tag = await prisma.tag.upsert({
            where: {slug},
            update: {},
            create: { name, slug }
        });
        tagIds.push(tag.id);
    }

    return tagIds;
}

