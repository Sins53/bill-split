import express from 'express';
import { createUser, getUsers } from '../controllers/userController';
import { verifyToken, verifySuperAdmin } from '../middleware/auth';

const router = express.Router();

// Only Super Admin can create users
router.post('/', verifyToken, verifySuperAdmin, createUser);
router.get('/', verifyToken, getUsers);

export default router;
