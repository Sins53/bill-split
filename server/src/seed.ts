import bcrypt from 'bcrypt';
import db from './db';

const seed = async () => {
  try {
    const username = 'admin';
    const password = 'password123';
    const role = 'super_admin';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Check if admin exists
    const res = await db.query('SELECT * FROM users WHERE username = $1', [username]);
    if (res.rows.length > 0) {
      console.log('Super Admin already exists');
    } else {
      await db.query(
        'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
        [username, passwordHash, role]
      );
      console.log('Super Admin created successfully');
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  } finally {
    db.pool.end();
  }
};

seed();
