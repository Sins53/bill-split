import express from 'express';
import { getDashboard, getGroupSummary } from '../controllers/dashboardController';
import { verifyToken } from '../middleware/auth';

const router = express.Router();

router.get('/', verifyToken, getDashboard);
router.get('/summary', verifyToken, getGroupSummary);

export default router;
