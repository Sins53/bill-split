import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Typography } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Plus, ArrowRightLeft, Users, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle';

interface DashboardData {
    netBalance: string;
    details: {
        totalPaidForGroup: number;
        totalConsumed: number;
        settledPaid: number;
        settledReceived: number;
    }
}

interface Transaction {
    from: string;
    to: string;
    amount: string;
}

interface Bill {
    id: number;
    description: string;
    amount: string;
    date: string;
    payer: string;
    images: string[];
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [balance, setBalance] = useState<DashboardData | null>(null);
  const [summary, setSummary] = useState<Transaction[]>([]);
  const [recentBills, setRecentBills] = useState<Bill[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [balRes, sumRes, billsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/dashboard'),
          axios.get('http://localhost:5000/api/dashboard/summary'),
          axios.get('http://localhost:5000/api/bills')
        ]);
        setBalance(balRes.data);
        setSummary(sumRes.data.transactions);
        setRecentBills(billsRes.data);
      } catch (err) {
        console.error("Error fetching dashboard data", err);
      }
    };
    fetchData();
  }, []);

  if (!balance || !user) return <div className="p-8">Loading...</div>;

  const netBal = parseFloat(balance.netBalance);
  const isOwed = netBal >= 0;

  return (
    <div className="min-h-screen bg-[var(--color-background)] transition-colors duration-300 p-4 md:p-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <Typography variant="h2" className="text-[var(--color-primary)]">Group Budget Tracker</Typography>
          <Typography variant="small">Welcome back, {user.username} ({user.role})</Typography>
        </div>
        <div className="flex items-center gap-4">
            <ThemeToggle />
            {user.role === 'super_admin' && (
                <Link to="/users">
                    <Button variant="outline" size="sm" className="flex items-center gap-2">
                      <Users size={16}/> Manage Users
                    </Button>
                </Link>
            )}
            <Button variant="secondary" size="sm" onClick={logout}>Logout</Button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className={`${isOwed ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
          <CardHeader>
            <Typography variant="h4">Your Balance</Typography>
          </CardHeader>
          <CardContent>
            <Typography variant="h2" className={isOwed ? 'text-green-700' : 'text-red-700'}>
              {isOwed ? '+' : ''}NRS {netBal.toFixed(2)}
            </Typography>
            <Typography variant="small" className="mt-2">
              {isOwed ? 'You are owed money' : 'You owe money'}
            </Typography>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><Typography variant="h4">Actions</Typography></CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Link to="/bills/new" className="w-full">
                <Button className="w-full flex items-center justify-center gap-2">
                    <Plus size={18} /> Add New Bill
                </Button>
            </Link>
            <Link to="/settle" className="w-full">
                <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                    <ArrowRightLeft size={18} /> Settle Up
                </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Group Summary */}
        <Card>
            <CardHeader><Typography variant="h3">Debt Summary</Typography></CardHeader>
            <CardContent>
                {summary.length === 0 ? (
                    <Typography>All debts are settled!</Typography>
                ) : (
                    <ul className="space-y-3">
                        {summary.map((t, idx) => (
                            <li key={idx} className="flex justify-between items-center p-3 bg-white rounded shadow-sm border">
                                <span className="font-medium text-red-600">{t.from}</span>
                                <span className="text-gray-500 text-sm">owes</span>
                                <span className="font-medium text-green-600">{t.to}</span>
                                <span className="font-bold">NRS {t.amount}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
            <CardHeader><Typography variant="h3">Recent Activity</Typography></CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {recentBills.map(bill => (
                        <div key={bill.id} className="border-b pb-4 last:border-0">
                            <div className="flex justify-between items-start">
                                <div>
                                    <Typography variant="h4">{bill.description}</Typography>
                                    <Typography variant="small">Paid by <strong>{bill.payer}</strong> on {new Date(bill.date).toLocaleDateString()}</Typography>
                                </div>
                                <Typography variant="h4" className="text-blue-600">NRS {bill.amount}</Typography>
                            </div>

                            {/* Expandable details could go here, for now just images */}
                            {bill.images && bill.images.length > 0 && (
                                <div className="mt-2 flex gap-2 overflow-x-auto">
                                    {bill.images.map((img, i) => (
                                        <img key={i} src={`http://localhost:5000/${img}`} className="h-16 w-16 object-cover rounded border" alt="Bill receipt" />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
