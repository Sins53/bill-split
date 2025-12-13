export interface User {
  id: number;
  username: string;
  password_hash: string;
  role: 'super_admin' | 'admin' | 'user';
  created_at: Date;
}

export interface Bill {
  id: number;
  description: string;
  amount: string; // Decimal returns as string
  payer_id: number;
  created_by: number;
  date: Date;
  created_at: Date;
}

export interface BillSplit {
  id: number;
  bill_id: number;
  user_id: number;
  amount_owed: string;
}

export interface Settlement {
  id: number;
  payer_id: number;
  payee_id: number;
  amount: string;
  date: Date;
}
