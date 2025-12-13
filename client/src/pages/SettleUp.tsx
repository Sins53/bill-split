import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Select } from '../components/ui/Select';
import { ArrowLeft } from 'lucide-react';

interface User {
    id: number;
    username: string;
}

export default function SettleUp() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [payeeId, setPayeeId] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/api/users')
      .then(res => setUsers(res.data))
      .catch(err => console.error(err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        await axios.post('http://localhost:5000/api/settle', { payee_id: payeeId, amount });
        navigate('/dashboard');
    } catch (err) {
        console.error(err);
        alert('Error settling up');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-8 flex justify-center items-center">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-row items-center gap-4">
             <Button variant="outline" size="sm" onClick={() => navigate(-1)}><ArrowLeft size={16}/></Button>
            <Typography variant="h3">Settle Up</Typography>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Paying To</label>
                    <Select
                        required
                        value={payeeId}
                        onChange={e => setPayeeId(e.target.value)}
                        options={[
                            { value: '', label: 'Select user...' },
                            ...users.map(u => ({ value: u.id, label: u.username }))
                        ]}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Amount (NRS)</label>
                    <Input required type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                </div>
                <Button type="submit" className="w-full">Record Payment</Button>
            </form>
        </CardContent>
      </Card>
    </div>
  );
}
