import { Response } from 'express';
import db from '../db';
import { AuthRequest } from '../middleware/auth';

export const getDashboard = async (req: AuthRequest, res: Response) => {
    // Ensure req.user is defined
    if (!req.user) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }
    const userId = req.user.id;
    try {
        const billsPaidRes = await db.query('SELECT COALESCE(SUM(amount), 0) as total FROM bills WHERE payer_id = $1', [userId]);
        const splitsOwedRes = await db.query('SELECT COALESCE(SUM(amount_owed), 0) as total FROM bill_splits WHERE user_id = $1', [userId]);
        const settlementsPaidRes = await db.query('SELECT COALESCE(SUM(amount), 0) as total FROM settlements WHERE payer_id = $1', [userId]);
        const settlementsReceivedRes = await db.query('SELECT COALESCE(SUM(amount), 0) as total FROM settlements WHERE payee_id = $1', [userId]);

        const totalPaid = parseFloat(billsPaidRes.rows[0]?.total || 0);
        const totalConsumed = parseFloat(splitsOwedRes.rows[0]?.total || 0);
        const settledPaid = parseFloat(settlementsPaidRes.rows[0]?.total || 0);
        const settledReceived = parseFloat(settlementsReceivedRes.rows[0]?.total || 0);

        const netBalance = (totalPaid + settledPaid) - (totalConsumed + settledReceived);

        res.json({
            netBalance: netBalance.toFixed(2),
            details: {
                totalPaidForGroup: totalPaid,
                totalConsumed: totalConsumed,
                settledPaid,
                settledReceived
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getGroupSummary = async (req: AuthRequest, res: Response) => {
    try {
        // 1. Calculate Net Balances for EVERY user
        const users = await db.query('SELECT id, username FROM users');
        const userMap: {[key: number]: string} = {};
        users.rows.forEach(u => userMap[u.id] = u.username);

        // Map: UserID -> Net Balance
        const balances: {[key: number]: number} = {};
        users.rows.forEach(u => balances[u.id] = 0);

        // Add bills paid (User is owed money)
        const bills = await db.query('SELECT payer_id, amount FROM bills');
        bills.rows.forEach(b => balances[b.payer_id] = (balances[b.payer_id] || 0) + parseFloat(b.amount));

        // Subtract bill splits (User owes money)
        const splits = await db.query('SELECT user_id, amount_owed FROM bill_splits');
        splits.rows.forEach(s => balances[s.user_id] = (balances[s.user_id] || 0) - parseFloat(s.amount_owed));

        // Add/Sub Settlements
        const settlements = await db.query('SELECT payer_id, payee_id, amount FROM settlements');
        settlements.rows.forEach(s => {
            const amt = parseFloat(s.amount);
            balances[s.payer_id] = (balances[s.payer_id] || 0) + amt; // Paid money, so balance increases (less debt/more credit)
            balances[s.payee_id] = (balances[s.payee_id] || 0) - amt; // Received money, so balance decreases
        });

        // 2. Simplify Debts (Greedy Algorithm)
        interface BalanceNode {
            id: number;
            amount: number;
        }

        let debtors: BalanceNode[] = [];
        let creditors: BalanceNode[] = [];

        for (const [id, amount] of Object.entries(balances)) {
            const val = parseFloat(amount.toFixed(2)); // Float precision handling
            if (val < -0.01) debtors.push({ id: parseInt(id), amount: val });
            else if (val > 0.01) creditors.push({ id: parseInt(id), amount: val });
        }

        // Sort by magnitude
        debtors.sort((a, b) => a.amount - b.amount); // Ascending (most negative first)
        creditors.sort((a, b) => b.amount - a.amount); // Descending (most positive first)

        const transactions: {from: string, to: string, amount: string}[] = [];

        let i = 0; // debtor index
        let j = 0; // creditor index

        while (i < debtors.length && j < creditors.length) {
            let debtor = debtors[i];
            let creditor = creditors[j];

            // Safety check for undefined
            if (!debtor || !creditor) break;

            // Amount to settle is min(|debtor.amount|, creditor.amount)
            let amount = Math.min(Math.abs(debtor.amount), creditor.amount);

            transactions.push({
                from: userMap[debtor.id] || 'Unknown',
                to: userMap[creditor.id] || 'Unknown',
                amount: amount.toFixed(2)
            });

            // Update remaining amounts
            debtor.amount += amount;
            creditor.amount -= amount;

            // Move pointers if settled
            if (Math.abs(debtor.amount) < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }

        res.json({ transactions });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
};
