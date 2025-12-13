import { Response } from 'express';
import db from '../db';
import { AuthRequest } from '../middleware/auth';

export const settleUp = async (req: AuthRequest, res: Response) => {
    const { payee_id, amount } = req.body;
    const payer_id = req.user!.id; // Logged in user is paying

    try {
        await db.query(
            'INSERT INTO settlements (payer_id, payee_id, amount) VALUES ($1, $2, $3)',
            [payer_id, payee_id, amount]
        );
        res.status(201).json({ message: 'Settlement recorded' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getSettlements = async (req: AuthRequest, res: Response) => {
    try {
        const result = await db.query(`
            SELECT s.*, u1.username as payer, u2.username as payee
            FROM settlements s
            JOIN users u1 ON s.payer_id = u1.id
            JOIN users u2 ON s.payee_id = u2.id
            ORDER BY s.date DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
