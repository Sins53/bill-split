import { Response } from 'express';
import db from '../db';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AuthRequest } from '../middleware/auth';

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

export const uploadMiddleware = upload.array('images', 5);

export const createBill = async (req: AuthRequest, res: Response) => {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Parse inputs (since they might come as form-data strings)
    let { description, amount, payer_id, split_details, date } = req.body;
    const created_by = req.user!.id;
    const userRole = req.user!.role;

    // Validate Types
    if (typeof split_details === 'string') {
        try {
            split_details = JSON.parse(split_details);
        } catch (e) {
            res.status(400).json({ message: 'Invalid split_details format' });
            return;
        }
    }

    // Validation: Payer Access
    if (userRole === 'user' && parseInt(payer_id) !== req.user!.id) {
        throw new Error('Users can only create bills where they are the payer.');
    }

    // Insert Bill
    const billRes = await client.query(
      'INSERT INTO bills (description, amount, payer_id, created_by, date) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [description, amount, payer_id, created_by, date || new Date()]
    );
    const billId = billRes.rows[0].id;

    // Insert Splits
    for (const split of split_details) {
      // split: { user_id, amount_owed }
      await client.query(
        'INSERT INTO bill_splits (bill_id, user_id, amount_owed) VALUES ($1, $2, $3)',
        [billId, split.user_id, split.amount_owed]
      );
    }

    // Insert Images
    if (req.files) {
      const files = req.files as Express.Multer.File[];
      for (const file of files) {
        // Store relative path 'uploads/filename'
        const imagePath = 'uploads/' + file.filename;
        await client.query(
          'INSERT INTO bill_images (bill_id, image_path) VALUES ($1, $2)',
          [billId, imagePath]
        );
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ message: 'Bill created successfully', billId });
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ message: err.message || 'Server error' });
  } finally {
    client.release();
  }
};

export const getBills = async (req: AuthRequest, res: Response) => {
    try {
        const result = await db.query(`
            SELECT
                b.id, b.description, b.amount, b.date,
                u.username as payer,
                (SELECT json_agg(bi.image_path) FROM bill_images bi WHERE bi.bill_id = b.id) as images,
                (SELECT json_agg(json_build_object('user', u2.username, 'amount', bs.amount_owed))
                 FROM bill_splits bs
                 JOIN users u2 ON bs.user_id = u2.id
                 WHERE bs.bill_id = b.id) as splits
            FROM bills b
            JOIN users u ON b.payer_id = u.id
            ORDER BY b.date DESC
            LIMIT 50
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
