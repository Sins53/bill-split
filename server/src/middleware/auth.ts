import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: 'super_admin' | 'admin' | 'user';
  };
}

export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) {
    res.status(401).json({ message: 'Access denied. No token provided.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    // Explicitly cast decoded to the expected user type to handle potential undefined issues
    // or just rely on the fact that jwt.verify throws if invalid.
    req.user = decoded as { id: number; username: string; role: 'super_admin' | 'admin' | 'user' };
    next();
  } catch (err) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

export const verifyAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'super_admin')) {
    res.status(403).json({ message: 'Access denied. Admins only.' });
    return;
  }
  next();
};

export const verifySuperAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'super_admin') {
    res.status(403).json({ message: 'Access denied. Super Admins only.' });
    return;
  }
  next();
};
