import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import db from '../db';

export const createUser = async (req: Request, res: Response) => {
  const { username, password, role } = req.body;

  if (!['admin', 'user'].includes(role)) {
    res.status(400).json({ message: 'Invalid role. Must be admin or user.' });
    return;
  }

  try {
    const existingUser = await db.query('SELECT * FROM users WHERE username = $1', [username]);
    if (existingUser.rows.length > 0) {
      res.status(400).json({ message: 'Username already taken' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await db.query(
      'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role, created_at',
      [username, passwordHash, role]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getUsers = async (req: Request, res: Response) => {
    try {
        const result = await db.query('SELECT id, username, role FROM users ORDER BY username');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
}
