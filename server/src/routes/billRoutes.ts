import express from 'express';
import { createBill, getBills, uploadMiddleware } from '../controllers/billController';
import { verifyToken } from '../middleware/auth';

const router = express.Router();

// Create Bill
// Middleware order: Verify Token -> Upload -> Logic
router.post('/', verifyToken, uploadMiddleware, createBill);
router.get('/', verifyToken, getBills);

export default router;
