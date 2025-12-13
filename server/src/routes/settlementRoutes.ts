import express from 'express';
import { settleUp, getSettlements } from '../controllers/settlementController';
import { verifyToken } from '../middleware/auth';

const router = express.Router();

router.post('/', verifyToken, settleUp);
router.get('/', verifyToken, getSettlements);

export default router;
