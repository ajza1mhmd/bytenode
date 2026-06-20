import express from 'express';
import { createPost, getPosts, getPostBySlug, updatePost, deletePost } from '../controllers/posts.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = express.Router();

router.get('/', getPosts);
router.get('/:slug', getPostBySlug);
router.post('/', authenticate, createPost);
router.put('/:slug', authenticate, updatePost);
router.delete('/:slug', authenticate, deletePost);

export default router;