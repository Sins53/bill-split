import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Typography } from '../components/ui/Typography';
import { Button } from '../components/ui/Button';
import { Plus, ArrowRightLeft, Users, Receipt, Wallet, TrendingUp, TrendingDown, Clock, LogOut } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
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
        // Fallback for development/UI testing
        if (process.env.NODE_ENV === 'development') {
            setBalance({ netBalance: '150.50', details: { totalPaidForGroup: 500, totalConsumed: 350, settledPaid: 0, settledReceived: 0 } });
            setSummary([{ from: 'Bob', to: 'Alice', amount: '50.00' }, { from: 'Charlie', to: 'Alice', amount: '100.50' }]);
            setRecentBills([
                { id: 1, description: 'Friday Dinner', amount: '350.00', date: new Date().toISOString(), payer: 'Alice', images: [] },
                { id: 2, description: 'Uber', amount: '120.00', date: new Date(Date.now() - 86400000).toISOString(), payer: 'Bob', images: [] }
            ]);
        }
      } finally {
        setLoading(false);
      }
    };
    if (user) fetchData();
  }, [user]);

  if (loading && !balance) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
            <div className="animate-pulse flex flex-col items-center">
                <div className="h-12 w-12 bg-indigo-200 rounded-full mb-4"></div>
                <div className="h-4 w-32 bg-slate-200 rounded"></div>
            </div>
        </div>
      );
  }

  if (!user) return null;

  const netBal = balance ? parseFloat(balance.netBalance) : 0;
  const isOwed = netBal >= 0;

  return (
    <div className="min-h-screen bg-[var(--color-background)] transition-colors duration-300 p-4 md:p-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 animate-fade-in-down">
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text)] tracking-tight">Dashboard</h1>
          <p className="text-[var(--color-text-muted)] mt-1">
            Welcome back, <span className="font-semibold text-[var(--color-primary)]">{user.username}</span>
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
            <ThemeToggle />
            {user.role === 'super_admin' && (
                <Link to="/users">
                    <Button variant="outline" size="sm" className="flex items-center gap-2">
                      <Users size={16}/> Manage Users
                    </Button>
                </Link>
            )}
            <Button variant="ghost" size="sm" onClick={logout} className="text-[var(--color-error)] hover:bg-red-50 dark:hover:bg-red-900/20 ml-auto md:ml-0">
                <LogOut size={18} className="mr-2"/> Logout
            </Button>
        </div>
      </header>

      {/* Main Stats Area */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-fade-in-up delay-100">

        {/* Balance Card */}
        <Card className={`relative overflow-hidden border-l-4 ${isOwed ? 'border-l-[var(--color-success)]' : 'border-l-[var(--color-error)]'}`}>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
                <Wallet size={20} />
                <Typography variant="h4" className="text-base font-medium">Net Balance</Typography>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-bold ${isOwed ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}`}>
                    {isOwed ? '+' : ''}NRS {Math.abs(netBal).toFixed(2)}
                </span>
            </div>
            <Typography variant="small" className="mt-2 opacity-80">
              {isOwed ? 'Total amount you are owed' : 'Total amount you owe others'}
            </Typography>
          </CardContent>
          <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-10 ${isOwed ? 'bg-[var(--color-success)]' : 'bg-[var(--color-error)]'}`}></div>
        </Card>

        {/* Quick Stats (Placeholder for future expansion) */}
        <Card className="hidden md:block">
            <CardHeader className="pb-2">
                <div className="flex items-center gap-2 text-[var(--color-text-muted)]">
                    <TrendingUp size={20} />
                    <Typography variant="h4" className="text-base font-medium">Spending</Typography>
                </div>
            </CardHeader>
            <CardContent>
                 <Typography variant="h3" className="font-bold text-[var(--color-text)]">
                    NRS {balance?.details.totalConsumed.toFixed(2) || '0.00'}
                 </Typography>
                 <Typography variant="small" className="mt-2 text-[var(--color-text-muted)]">
                    Your share of expenses
                 </Typography>
            </CardContent>
        </Card>

        {/* Actions Card */}
        <Card className="md:col-span-1 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-background)]">
          <CardHeader className="pb-2"><Typography variant="h4" className="text-base font-medium text-[var(--color-text-muted)]">Quick Actions</Typography></CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Link to="/bills/new" className="w-full">
                <Button className="w-full flex items-center justify-center gap-2 py-2.5 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <Plus size={18} /> Add New Expense
                </Button>
            </Link>
            <Link to="/settle" className="w-full">
                <Button variant="outline" className="w-full flex items-center justify-center gap-2 py-2.5 hover:bg-[var(--color-surface)] hover:text-[var(--color-primary)]">
                    <ArrowRightLeft size={18} /> Settle Up
                </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in-up delay-200">
        {/* Group Summary */}
        <Card className="h-fit">
            <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                    <Users size={20} className="text-[var(--color-primary)]"/>
                    <Typography variant="h3" className="text-lg font-bold">Debt Summary</Typography>
                </div>
            </CardHeader>
            <CardContent>
                {summary.length === 0 ? (
                    <div className="text-center py-8 text-[var(--color-text-muted)] bg-indigo-50/50 dark:bg-slate-800/50 rounded-lg border border-dashed border-indigo-200 dark:border-slate-700">
                        <p className="font-medium">All settled up!</p>
                        <p className="text-sm">No pending debts in the group.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {summary.map((t, idx) => (
                            <div key={idx} className="flex justify-between items-center p-4 bg-[var(--color-background)] rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary)]/30 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs">
                                        {t.from.charAt(0)}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-medium text-[var(--color-text)]">{t.from}</span>
                                        <span className="text-xs text-[var(--color-text-muted)]">owes {t.to}</span>
                                    </div>
                                </div>
                                <span className="font-bold text-[var(--color-text)]">NRS {t.amount}</span>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="h-fit">
            <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                    <Receipt size={20} className="text-[var(--color-primary)]"/>
                    <Typography variant="h3" className="text-lg font-bold">Recent Activity</Typography>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-0">
                    {recentBills.length === 0 ? (
                        <p className="text-[var(--color-text-muted)] text-center py-8">No recent activity.</p>
                    ) : (
                        recentBills.map((bill, index) => (
                        <div key={bill.id} className="group flex gap-4 py-4 border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-background)]/50 -mx-6 px-6 transition-colors">
                            <div className="mt-1">
                                <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-[var(--color-primary)] flex items-center justify-center">
                                    <Receipt size={18} />
                                </div>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start mb-1">
                                    <h4 className="font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">{bill.description}</h4>
                                    <span className="font-bold text-[var(--color-text)]">NRS {bill.amount}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] mb-2">
                                    <span className="font-medium">{bill.payer}</span> paid
                                    <span>•</span>
                                    <span className="flex items-center gap-1"><Clock size={12}/> {new Date(bill.date).toLocaleDateString()}</span>
                                </div>

                                {bill.images && bill.images.length > 0 && (
                                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                        {bill.images.map((img, i) => (
                                            <a key={i} href={`http://localhost:5000/${img}`} target="_blank" rel="noreferrer" className="block shrink-0">
                                                <img src={`http://localhost:5000/${img}`} className="h-16 w-16 object-cover rounded-lg border border-[var(--color-border)] hover:opacity-90 transition-opacity" alt="Receipt" />
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )))}
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
