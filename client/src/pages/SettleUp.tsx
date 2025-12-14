import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Select } from '../components/ui/Select';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface User {
    id: number;
    username: string;
}

export default function SettleUp() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [payeeId, setPayeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    axios.get('http://localhost:5000/api/users')
      .then(res => setUsers(res.data.filter((u: User) => u.id !== user?.id))) // Filter out self
      .catch(err => {
          console.error(err);
          if (process.env.NODE_ENV === 'development') {
              setUsers([
                  { id: 2, username: 'Bob' },
                  { id: 3, username: 'Charlie' }
              ]);
          }
      });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payeeId || !amount) return;

    setLoading(true);
    try {
        await axios.post('http://localhost:5000/api/settle', { payee_id: payeeId, amount });
        setSuccess(true);
        setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
        console.error(err);
        alert('Error settling up. Please try again.');
        setLoading(false);
    }
  };

  if (success) {
      return (
        <div className="min-h-screen bg-[var(--color-background)] p-4 flex justify-center items-center">
            <Card className="w-full max-w-md text-center p-8 animate-in zoom-in-95 duration-300">
                <div className="flex justify-center mb-4">
                    <CheckCircle2 className="w-16 h-16 text-[var(--color-success)]" />
                </div>
                <Typography variant="h3" className="mb-2">Payment Recorded!</Typography>
                <p className="text-[var(--color-text-muted)]">Redirecting to dashboard...</p>
            </Card>
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-8 flex justify-center items-center">
      <Card className="w-full max-w-md animate-fade-in-up">
        <CardHeader className="flex flex-row items-center gap-4 border-b border-[var(--color-border)] pb-6">
             <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="p-2 h-auto"><ArrowLeft size={20}/></Button>
             <div>
                <Typography variant="h3" className="text-xl font-bold">Settle Up</Typography>
                <p className="text-sm text-[var(--color-text-muted)]">Record a payment to another user.</p>
             </div>
        </CardHeader>
        <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-1.5 text-[var(--color-text)]">Paying To</label>
                    <Select
                        required
                        value={payeeId}
                        onChange={e => setPayeeId(e.target.value)}
                        options={[
                            { value: '', label: 'Select person...' },
                            ...users.map(u => ({ value: u.id, label: u.username }))
                        ]}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1.5 text-[var(--color-text)]">Amount (NRS)</label>
                    <Input
                        required
                        type="number"
                        step="0.01"
                        min="0"
                        value={amount}
                        onChange={e => setAmount(e.target.value)}
                        placeholder="0.00"
                    />
                </div>
                <Button
                    type="submit"
                    className="w-full py-3 text-lg shadow-md hover:shadow-lg transition-all"
                    disabled={loading}
                >
                    {loading ? 'Processing...' : 'Record Payment'}
                </Button>
            </form>
        </CardContent>
      </Card>
    </div>
  );
}
