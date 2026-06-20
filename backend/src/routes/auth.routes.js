import express from 'express';
import { signup, login, refresh, logout, getMe } from '../controllers/auth.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

router.get('/me', authenticate, getMe);

export default router;