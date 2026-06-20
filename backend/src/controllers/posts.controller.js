import prisma from '../config/db.js';
import { slugify } from '../utils/slugify.js';

const calculateReadTime = (content) => {

  const text = content.replace(/<[^>]*>/g, ' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));

};

const generateUniqueSlug = async (title) => {

  const base = slugify(title);
  let slug = base;
  let counter = 1;

  while (await prisma.post.findUnique({ where: { slug } })) {
    slug = `${base}-${counter}`;
    counter++;
  }

  return slug;

};

const upsertTags = async (tagNames) => {

  const tagIds = [];

  for (const raw of tagNames) {

    const name = raw.trim();

    if (!name) continue;

    const slug = slugify(name);
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: {},
      create: { name, slug }
    });

    tagIds.push(tag.id);
  }

  return tagIds;

};

export const createPost = async (req, res) => {

  try {
    const { title, content, excerpt, coverImage, published, tags } = req.body;

    if (!title || !content) {
      return res.status(400).json({ 
        error: 'Title and content are required' 
      });
    }

    const slug = await generateUniqueSlug(title);
    const readTime = calculateReadTime(content);
    const tagIds = await upsertTags(Array.isArray(tags) ? tags : []);

    const post = await prisma.post.create({
      data: {
        title,
        slug,
        content,
        excerpt: excerpt || content.replace(/<[^>]*>/g, '').slice(0, 150),
        coverImage: coverImage || null,
        published: published ?? false,
        readTime,
        authorId: req.userId,
        tags: { create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })) }
      },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        tags: { include: { tag: true } }
      }
    });

    res.status(201).json({ post });

  } catch (err) {

    console.error(err);
    res.status(500).json({ 
        error: 'Something went wrong' 
    });

  }
};

export const getPosts = async (req, res) => {
  try {

    const posts = await prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        tags: { include: { tag: true } },
        _count: { select: { likes: true, comments: true } }
      }

    });
    res.json({ posts });

  } catch (err) {

    console.error(err);
    res.status(500).json({ 
        error: 'Something went wrong' 
    });

  }
};

export const getPostBySlug = async (req, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { slug: req.params.slug },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true, bio: true } },
        tags: { include: { tag: true } },
        comments: {
          where: { parentId: null },
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, name: true, username: true, avatar: true } },
            replies: {
              include: { author: { select: { id: true, name: true, username: true, avatar: true } } }
            }
          }
        },
        _count: { select: { likes: true } }
      }
    });

    if (!post) return res.status(404).json({ 
        error: 'Post not found' 
    });

    res.json({ post });
    
  } catch (err) {

    console.error(err);
    res.status(500).json({ 
        error: 'Something went wrong' 
    });

  }
};

export const updatePost = async (req, res) => {
  try {
    const post = await prisma.post.findUnique({ where: { slug: req.params.slug } });
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.authorId !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    const { title, content, excerpt, coverImage, published, tags } = req.body;

    const newSlug = title && title !== post.title ? await generateUniqueSlug(title) : post.slug;

    let tagUpdate = {};
    if (Array.isArray(tags)) {
      await prisma.postTag.deleteMany({ where: { postId: post.id } });
      const tagIds = await upsertTags(tags);
      tagUpdate = { tags: { create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })) } };
    }

    const updated = await prisma.post.update({
      where: { id: post.id },
      data: {
        title: title ?? post.title,
        slug: newSlug,
        content: content ?? post.content,
        excerpt: excerpt ?? post.excerpt,
        coverImage: coverImage ?? post.coverImage,
        published: published ?? post.published,
        readTime: content ? calculateReadTime(content) : post.readTime,
        ...tagUpdate
      },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        tags: { include: { tag: true } }
      }
    });

    res.json({ post: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ 
        error: 'Something went wrong' 
    });
  }
};

export const deletePost = async (req, res) => {
  try {

    const post = await prisma.post.findUnique({ 
        where: { slug: req.params.slug } 
    });

    if (!post) return res.status(404).json({ 
        error: 'Post not found' 
    });
    if (post.authorId !== req.userId) return res.status(403).json({ 
        error: 'Not authorized' 
    });

    await prisma.postTag.deleteMany({ where: { postId: post.id } });
    await prisma.comment.deleteMany({ where: { postId: post.id } });
    await prisma.like.deleteMany({ where: { postId: post.id } });
    await prisma.bookmark.deleteMany({ where: { postId: post.id } });
    await prisma.post.delete({ where: { id: post.id } });

    res.json({ 
        message: 'Post deleted' 
    });

  } catch (err) {

    console.error(err);
    res.status(500).json({ 
        error: 'Something went wrong' 
    });

  }
};