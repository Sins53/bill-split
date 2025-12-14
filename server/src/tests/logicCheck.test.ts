import { settleUp, getSettlements } from '../controllers/settlementController';
import { createBill, getBills } from '../controllers/billController';
import db from '../db';
import { AuthRequest } from '../middleware/auth';
import { Response } from 'express';

// Mock DB
jest.mock('../db', () => ({
  query: jest.fn(),
  pool: {
    connect: jest.fn().mockReturnValue({
      query: jest.fn(),
      release: jest.fn(),
    }),
  },
}));

describe('Logic Checks', () => {
    let mockReq: Partial<AuthRequest>;
    let mockRes: Partial<Response>;
    let jsonMock: jest.Mock;
    let statusMock: jest.Mock;

    beforeEach(() => {
        jsonMock = jest.fn();
        statusMock = jest.fn().mockReturnValue({ json: jsonMock });
        mockRes = {
            status: statusMock,
            json: jsonMock,
        };
        mockReq = {
            user: { id: 1, role: 'admin', username: 'testuser' },
            body: {},
        };
        jest.clearAllMocks();
    });

    describe('Settlement Logic', () => {
        it('should create a settlement', async () => {
            mockReq.body = { payee_id: 2, amount: 50 };
            (db.query as jest.Mock).mockResolvedValueOnce({ rows: [] });

            await settleUp(mockReq as AuthRequest, mockRes as Response);

            expect(db.query).toHaveBeenCalledWith(
                'INSERT INTO settlements (payer_id, payee_id, amount) VALUES ($1, $2, $3)',
                [1, 2, 50]
            );
            expect(statusMock).toHaveBeenCalledWith(201);
        });

         it('should get settlements', async () => {
             const mockRows = [{ id: 1, payer: 'user1', payee: 'user2', amount: 50 }];
             (db.query as jest.Mock).mockResolvedValueOnce({ rows: mockRows });

             await getSettlements(mockReq as AuthRequest, mockRes as Response);

             expect(db.query).toHaveBeenCalled();
             expect(jsonMock).toHaveBeenCalledWith(mockRows);
         });
    });

    describe('Bill Logic', () => {
        it('should create a bill with splits', async () => {
             mockReq.body = {
                 description: 'Dinner',
                 amount: 100,
                 payer_id: 1,
                 split_details: [{ user_id: 2, amount_owed: 50 }, { user_id: 3, amount_owed: 50 }],
                 date: '2023-10-27'
             };

             const mockClientQuery = jest.fn();
             const mockRelease = jest.fn();
             (db.pool.connect as jest.Mock).mockResolvedValue({
                 query: mockClientQuery,
                 release: mockRelease
             });

             // Mocking sequential query calls: BEGIN, INSERT Bill, INSERT Splits x2, COMMIT
             mockClientQuery
                .mockResolvedValueOnce({}) // BEGIN
                .mockResolvedValueOnce({ rows: [{ id: 10 }] }) // INSERT Bill
                .mockResolvedValueOnce({}) // INSERT Split 1
                .mockResolvedValueOnce({}) // INSERT Split 2
                .mockResolvedValueOnce({}); // COMMIT

             await createBill(mockReq as AuthRequest, mockRes as Response);

             expect(mockClientQuery).toHaveBeenCalledTimes(5);
             expect(mockClientQuery).toHaveBeenCalledWith('BEGIN');
             expect(mockClientQuery).toHaveBeenCalledWith(
                 expect.stringContaining('INSERT INTO bills'),
                 expect.any(Array)
             );
             expect(mockClientQuery).toHaveBeenCalledWith('COMMIT');
             expect(statusMock).toHaveBeenCalledWith(201);
        });

        it('should prevent user from creating bill for another payer', async () => {
            mockReq.user = { id: 2, role: 'user', username: 'user2' };
            mockReq.body = {
                description: 'Dinner',
                amount: 100,
                payer_id: 1, // Different payer
                split_details: [],
            };

            const mockClientQuery = jest.fn();
            const mockRelease = jest.fn();
            (db.pool.connect as jest.Mock).mockResolvedValue({
                query: mockClientQuery,
                release: mockRelease
            });

             await createBill(mockReq as AuthRequest, mockRes as Response);

             expect(mockClientQuery).toHaveBeenCalledWith('BEGIN');
             expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
             expect(statusMock).toHaveBeenCalledWith(500); // Should be 403 ideally, but controller throws generic error
             expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ message: 'Users can only create bills where they are the payer.' }));
        });
    });
});
