'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { TransactionSet, Transaction } from '@/lib/types';
import { getTransactionSet, updateTransactionSet, getTransactions, updateTransaction } from '@/lib/storage';
import { exportTransactionsToCSV } from '@/lib/parser';

export default function SetDetailPage() {
  const params = useParams();
  const setId = params.id as string;
  const [set, setSet] = useState<TransactionSet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<'all' | 'uncategorized' | 'business' | 'personal'>('all');
  const [mounted, setMounted] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setMounted(true);
    loadData();
  }, [setId]);

  const loadData = async () => {
    const s = getTransactionSet(setId);
    if (s) {
      setSet(s);
      const txns = await getTransactions(setId);
      setTransactions(txns);
    }
  };

  const handleCategorize = async (txId: string, category: string, type: 'business' | 'personal') => {
    const tx = transactions.find(t => t.id === txId);
    if (!tx) return;
    const updated = { ...tx, category, categoryType: type };
    await updateTransaction(updated);
    const newTransactions = transactions.map(t => t.id === txId ? updated : t);
    setTransactions(newTransactions);

    // Update set progress
    if (set) {
      const categorizedCount = newTransactions.filter(t => t.category).length;
      const updatedSet: TransactionSet = {
        ...set,
        categorizedCount,
        transactionCount: newTransactions.length,
        status: categorizedCount === newTransactions.length ? 'completed' : categorizedCount > 0 ? 'in-progress' : 'pending',
      };
      updateTransactionSet(updatedSet);
      setSet(updatedSet);
    }
  };

  const handleMarkPersonal = async (txId: string) => {
    await handleCategorize(txId, 'Personal', 'personal');
  };

  const handleMarkBusiness = async (txId: string, category: string) => {
    await handleCategorize(txId, category, 'business');
  };

  const handleExport = () => {
    const csv = exportTransactionsToCSV(transactions);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${set?.name || 'categorizease'}-categorized.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = transactions.filter(t => {
    if (filter === 'uncategorized') return !t.category;
    if (filter === 'business') return t.categoryType === 'business';
    if (filter === 'personal') return t.categoryType === 'personal';
    return true;
  });

  if (!mounted) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Loading...</div>;
  }

  if (!set) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-700 mb-2">Transaction set not found</h2>
        <a href="/" className="text-blue-600 hover:underline">Back to dashboard</a>
      </div>
    </div>;
  }

  const progress = set.transactionCount > 0 ? Math.round((set.categorizedCount / set.transactionCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </a>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{set.name}</h1>
              <p className="text-sm text-gray-500">{set.clientName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleExport} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </button>
            <button
              onClick={() => navigator.clipboard.writeText(`${window.location.origin}/categorize/${set.shareToken}`)}
              className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-100"
            >
              Copy Client Link
            </button>
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">Progress</span>
            <span className="text-sm font-bold text-gray-900">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full h-3 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>{set.categorizedCount} categorized</span>
            <span>{set.transactionCount - set.categorizedCount} remaining</span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-4">
          {(['all', 'uncategorized', 'business', 'personal'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f === 'uncategorized' && ` (${transactions.filter(t => !t.category).length})`}
            </button>
          ))}
        </div>

        {/* Transaction List */}
        <div className="space-y-2">
          {filtered.map((tx) => (
            <div key={tx.id} className={`bg-white rounded-xl border p-4 transition-colors ${
              tx.category ? 'border-green-200 bg-green-50/30' : 'border-gray-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      tx.categoryType === 'business' ? 'bg-blue-100 text-blue-700' :
                      tx.categoryType === 'personal' ? 'bg-purple-100 text-purple-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {tx.categoryType || 'uncategorized'}
                    </span>
                    <span className="font-semibold text-gray-900">
                      {tx.amount < 0 ? '-' : ''}${Math.abs(tx.amount).toFixed(2)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-800 mt-1 truncate">{tx.description || tx.payee}</p>
                  <p className="text-xs text-gray-400">{tx.date}{tx.payee && ` · ${tx.payee}`}</p>
                  {tx.category && (
                    <p className="text-xs text-blue-600 mt-1">Category: {tx.category}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleMarkPersonal(tx.id)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      tx.categoryType === 'personal'
                        ? 'bg-purple-600 text-white'
                        : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                    }`}
                  >
                    Personal
                  </button>
                  <div className="relative group">
                    <button className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors">
                      Business ▾
                    </button>
                    <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-10 hidden group-hover:block min-w-[200px] max-h-[300px] overflow-y-auto">
                      {set.categories.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => handleMarkBusiness(tx.id, cat)}
                          className={`block w-full text-left px-4 py-2 text-sm hover:bg-blue-50 transition-colors ${
                            tx.category === cat ? 'bg-blue-100 font-medium' : ''
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => { setEditingId(tx.id); setEditNotes(tx.notes); }}
                    className="px-2 py-1.5 text-gray-400 hover:text-gray-600 text-sm"
                    title="Add notes"
                  >
                    📝
                  </button>
                </div>
              </div>
              {editingId === tx.id && (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm"
                    placeholder="Add notes..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        updateTransaction({ ...tx, notes: editNotes });
                        setTransactions(transactions.map(t => t.id === tx.id ? { ...t, notes: editNotes } : t));
                        setEditingId(null);
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      updateTransaction({ ...tx, notes: editNotes });
                      setTransactions(transactions.map(t => t.id === tx.id ? { ...t, notes: editNotes } : t));
                      setEditingId(null);
                    }}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded text-sm"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <p className="text-lg">No transactions match this filter</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}