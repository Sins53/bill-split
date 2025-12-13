// logic.test.ts
// We will test the algorithm isolated from DB

interface BalanceNode {
    id: number;
    amount: number;
}

function simplifyDebts(balances: {[key: number]: number}) {
    let debtors: BalanceNode[] = [];
    let creditors: BalanceNode[] = [];

    for (const [id, amount] of Object.entries(balances)) {
        const val = parseFloat(amount.toFixed(2));
        if (val < -0.01) debtors.push({ id: parseInt(id), amount: val });
        else if (val > 0.01) creditors.push({ id: parseInt(id), amount: val });
    }

    debtors.sort((a, b) => a.amount - b.amount); // Ascending
    creditors.sort((a, b) => b.amount - a.amount); // Descending

    const transactions: {from: number, to: number, amount: number}[] = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
        let debtor = debtors[i];
        let creditor = creditors[j];

        let amount = Math.min(Math.abs(debtor.amount), creditor.amount);

        transactions.push({
            from: debtor.id,
            to: creditor.id,
            amount: parseFloat(amount.toFixed(2))
        });

        debtor.amount += amount;
        creditor.amount -= amount;

        if (Math.abs(debtor.amount) < 0.01) i++;
        if (creditor.amount < 0.01) j++;
    }
    return transactions;
}

describe('Debt Simplification Logic', () => {
    test('A owes B 100', () => {
        const balances = {
            1: -100, // A
            2: 100   // B
        };
        const tx = simplifyDebts(balances);
        expect(tx).toHaveLength(1);
        expect(tx[0]).toEqual({ from: 1, to: 2, amount: 100 });
    });

    test('A owes B 10, B owes C 10 -> A owes C 10', () => {
        // A: -10, B: 0 (paid 10, owed 10), C: +10
        const balances = {
            1: -10,
            2: 0,
            3: 10
        };
        const tx = simplifyDebts(balances);
        expect(tx).toHaveLength(1);
        expect(tx[0]).toEqual({ from: 1, to: 3, amount: 10 });
    });

    test('Complex split', () => {
        // A pays 300. B, C, D consume 100 each.
        // A: +300 - 0 = +300? No.
        // Logic check:
        // A paid 300. Payer balance +300.
        // A, B, C consumed 100 each. Split balance -100 each.
        // Net: A: +200, B: -100, C: -100.
        const balances = {
            1: 200,
            2: -100,
            3: -100
        };
        const tx = simplifyDebts(balances);
        // Expect B->A 100, C->A 100
        expect(tx).toHaveLength(2);
        const froms = tx.map(t => t.from).sort();
        expect(froms).toEqual([2, 3]);
        expect(tx[0].to).toBe(1);
        expect(tx[1].to).toBe(1);
    });
});
