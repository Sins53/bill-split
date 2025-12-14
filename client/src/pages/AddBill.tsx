import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Typography } from '../components/ui/Typography';
import { Select } from '../components/ui/Select';
import { ArrowLeft, Upload } from 'lucide-react';

interface User {
    id: number;
    username: string;
}

export default function AddBill() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState<User[]>([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [payerId, setPayerId] = useState<number | string>(user ? user.id : '');
  const [splitType, setSplitType] = useState<'equal' | 'specific'>('equal');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [specificAmounts, setSpecificAmounts] = useState<{[key: number]: string}>({});
  const [images, setImages] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) setPayerId(user.id);
    axios.get('http://localhost:5000/api/users')
      .then(res => setUsers(res.data))
      .catch(err => {
          console.error(err);
          // Fallback for development/offline
          if (process.env.NODE_ENV === 'development') {
               setUsers([
                   { id: 1, username: 'Alice' },
                   { id: 2, username: 'Bob' },
                   { id: 3, username: 'Charlie' }
               ]);
          }
      });
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        setImages(Array.from(e.target.files));
    }
  };

  const toggleUserSelection = (userId: number) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
      const newAmounts = { ...specificAmounts };
      delete newAmounts[userId];
      setSpecificAmounts(newAmounts);
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Calculate Splits
    const totalAmount = parseFloat(amount);
    if (isNaN(totalAmount) || totalAmount <= 0) {
        setError("Please enter a valid amount.");
        return;
    }

    let splitDetails: {user_id: number, amount_owed: string | number}[] = [];

    if (splitType === 'equal') {
      if (selectedUsers.length === 0) {
          setError("Select at least one person to split with.");
          return;
      }
      const share = parseFloat((totalAmount / selectedUsers.length).toFixed(2));
      let remainder = totalAmount - (share * selectedUsers.length);

      splitDetails = selectedUsers.map((uid, index) => {
          let owed = share;
          if (index === 0) owed += remainder; // Add pennies to first person
          return { user_id: uid, amount_owed: owed.toFixed(2) };
      });
    } else {
      // Specific
      let sum = 0;
      splitDetails = Object.entries(specificAmounts).map(([uid, amt]) => {
          sum += parseFloat(amt);
          return { user_id: parseInt(uid), amount_owed: amt };
      });

      // Allow slight floating point error tolerance
      if (Math.abs(sum - totalAmount) > 0.05) {
          setError(`Split amounts (NRS ${sum.toFixed(2)}) do not match Total Amount (NRS ${totalAmount.toFixed(2)})`);
          return;
      }
    }

    // Build Form Data for File Upload
    const formData = new FormData();
    formData.append('description', description);
    formData.append('amount', amount);
    formData.append('payer_id', String(payerId));
    formData.append('split_details', JSON.stringify(splitDetails));

    for (let i = 0; i < images.length; i++) {
        formData.append('images', images[i]);
    }

    try {
        await axios.post('http://localhost:5000/api/bills', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        navigate('/dashboard');
    } catch (err: any) {
        console.error(err);
        setError(err.response?.data?.message || "Error creating bill");
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-8 flex justify-center items-start pt-12">
      <Card className="w-full max-w-2xl animate-fade-in-up">
        <CardHeader className="flex flex-row items-center gap-4 border-b border-[var(--color-border)] pb-6">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="p-2 h-auto"><ArrowLeft size={20}/></Button>
            <div>
                <Typography variant="h3" className="text-xl font-bold">Add New Expense</Typography>
                <p className="text-sm text-[var(--color-text-muted)]">Create a new bill and split it.</p>
            </div>
        </CardHeader>
        <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-200">
                        {error}
                    </div>
                )}

                {/* Description & Amount */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium mb-1.5 text-[var(--color-text)]">Description</label>
                        <Input required value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Dinner at Mario's" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1.5 text-[var(--color-text)]">Amount (NRS)</label>
                        <Input required type="number" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                    </div>
                </div>

                {/* Payer Selection (Admin Only) */}
                {(user.role === 'admin' || user.role === 'super_admin') && (
                    <div>
                        <label className="block text-sm font-medium mb-1.5 text-[var(--color-text)]">Paid By</label>
                        <Select
                            value={payerId}
                            onChange={e => setPayerId(e.target.value)}
                            options={users.map(u => ({ value: u.id, label: u.username }))}
                        />
                    </div>
                )}

                {/* Split Type */}
                <div>
                    <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">Split Type</label>
                    <div className="flex gap-3 bg-[var(--color-background)] p-1 rounded-lg border border-[var(--color-border)] w-fit">
                        <button
                            type="button"
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${splitType === 'equal' ? 'bg-[var(--color-surface)] shadow-sm text-[var(--color-primary)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'}`}
                            onClick={() => setSplitType('equal')}
                        >
                            Equally
                        </button>
                        <button
                            type="button"
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${splitType === 'specific' ? 'bg-[var(--color-surface)] shadow-sm text-[var(--color-primary)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'}`}
                            onClick={() => setSplitType('specific')}
                        >
                            Specific Amounts
                        </button>
                    </div>
                </div>

                {/* Users Selection */}
                <div>
                    <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">Split Amongst</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {users.map(u => (
                            <div key={u.id}
                                className={`p-3 border rounded-lg cursor-pointer transition-all ${selectedUsers.includes(u.id) ? 'bg-indigo-50 border-[var(--color-primary)] dark:bg-indigo-900/20' : 'border-[var(--color-border)] hover:border-indigo-200 dark:hover:border-slate-600'}`}
                                onClick={() => toggleUserSelection(u.id)}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${selectedUsers.includes(u.id) ? 'bg-[var(--color-primary)] border-[var(--color-primary)]' : 'border-[var(--color-secondary)] bg-white'}`}>
                                        {selectedUsers.includes(u.id) && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                    </div>
                                    <span className="font-medium">{u.username}</span>
                                </div>
                                {splitType === 'specific' && selectedUsers.includes(u.id) && (
                                    <div className="mt-3 animate-in fade-in slide-in-from-top-1">
                                        <Input
                                            type="number"
                                            className="h-9 text-sm"
                                            placeholder="0.00"
                                            onClick={(e) => e.stopPropagation()}
                                            value={specificAmounts[u.id] || ''}
                                            onChange={(e) => setSpecificAmounts({...specificAmounts, [u.id]: e.target.value})}
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Image Upload */}
                <div>
                    <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">Receipt/Images</label>
                    <div className="relative border-2 border-dashed border-[var(--color-border)] rounded-lg p-6 hover:bg-[var(--color-background)] transition-colors text-center cursor-pointer group">
                        <input
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="flex flex-col items-center justify-center gap-2 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)]">
                            <Upload className="w-8 h-8" />
                            <span className="text-sm font-medium">{images.length > 0 ? `${images.length} file(s) selected` : 'Click to upload or drag and drop'}</span>
                        </div>
                    </div>
                </div>

                <div className="pt-4">
                    <Button type="submit" className="w-full py-3 text-lg shadow-md hover:shadow-lg transition-all" variant="primary">
                        Create Bill
                    </Button>
                </div>
            </form>
        </CardContent>
      </Card>
    </div>
  );
}
