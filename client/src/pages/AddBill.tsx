import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

  useEffect(() => {
    if (user) setPayerId(user.id);
    axios.get('http://localhost:5000/api/users')
      .then(res => setUsers(res.data))
      .catch(err => console.error(err));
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

    // Calculate Splits
    const totalAmount = parseFloat(amount);
    let splitDetails: {user_id: number, amount_owed: string | number}[] = [];

    if (splitType === 'equal') {
      if (selectedUsers.length === 0) return alert("Select at least one person to split with.");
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
      if (Math.abs(sum - totalAmount) > 0.1) {
          return alert(`Split amounts (NRS ${sum}) do not match Total Amount (NRS ${totalAmount})`);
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
        alert(err.response?.data?.message || "Error creating bill");
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-4 md:p-8 flex justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader className="flex flex-row items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => navigate(-1)}><ArrowLeft size={16}/></Button>
            <Typography variant="h3">Add New Expense</Typography>
        </CardHeader>
        <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Description & Amount */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <Input required value={description} onChange={e => setDescription(e.target.value)} placeholder="Dinner, Taxi, etc." />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Amount (NRS)</label>
                        <Input required type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" />
                    </div>
                </div>

                {/* Payer Selection (Admin Only) */}
                {(user.role === 'admin' || user.role === 'super_admin') && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Paid By</label>
                        <Select
                            value={payerId}
                            onChange={e => setPayerId(e.target.value)}
                            options={users.map(u => ({ value: u.id, label: u.username }))}
                        />
                    </div>
                )}

                {/* Split Type */}
                <div>
                    <label className="block text-sm font-medium mb-2">Split Type</label>
                    <div className="flex gap-4">
                        <Button type="button" variant={splitType === 'equal' ? 'primary' : 'outline'} onClick={() => setSplitType('equal')}>Equally</Button>
                        <Button type="button" variant={splitType === 'specific' ? 'primary' : 'outline'} onClick={() => setSplitType('specific')}>Specific Amounts</Button>
                    </div>
                </div>

                {/* Users Selection */}
                <div>
                    <label className="block text-sm font-medium mb-2">Split Amongst</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {users.map(u => (
                            <div key={u.id}
                                className={`p-2 border rounded cursor-pointer ${selectedUsers.includes(u.id) ? 'bg-blue-50 border-blue-500' : ''}`}
                                onClick={() => toggleUserSelection(u.id)}
                            >
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={selectedUsers.includes(u.id)}
                                        onChange={() => {}} // Handled by div click
                                        className="accent-blue-500"
                                    />
                                    <span>{u.username}</span>
                                </div>
                                {splitType === 'specific' && selectedUsers.includes(u.id) && (
                                    <Input
                                        type="number"
                                        className="mt-2 h-8 text-sm"
                                        placeholder="Amount"
                                        onClick={(e) => e.stopPropagation()}
                                        value={specificAmounts[u.id] || ''}
                                        onChange={(e) => setSpecificAmounts({...specificAmounts, [u.id]: e.target.value})}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Image Upload */}
                <div>
                    <label className="block text-sm font-medium mb-1">Receipt/Images</label>
                    <input type="file" multiple accept="image/*" onChange={handleFileChange} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                </div>

                <Button type="submit" className="w-full">Create Bill</Button>
            </form>
        </CardContent>
      </Card>
    </div>
  );
}
