'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { TransactionSet, Transaction } from '@/lib/types';
import { getTransactionSetByToken, getTransactions } from '@/lib/storage';
import { exportTransactionsToCSV } from '@/lib/parser';

export default function ExportPage() {
  const params = useParams();
  const token = params.uuid as string;
  const [set, setSet] = useState<TransactionSet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [mounted, setMounted] = useState(false);
  const [format, setFormat] = useState<'csv' | 'qbo'>('csv');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setMounted(true);
    loadData();
  }, [token]);

  const loadData = async () => {
    const s = getTransactionSetByToken(token);
    if (s) {
      setSet(s);
      const txns = await getTransactions(s.id);
      setTransactions(txns);
    }
  };

  const handleExport = () => {
    if (!set) return;
    const csv = exportTransactionsToCSV(transactions.filter(t => t.category));
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${set.name.replace(/\s+/g, '-')}-categorized.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!mounted) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Loading...</div>;
  }

  if (!set) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-700 mb-2">Set not found</h2>
        <a href="/" className="text-blue-600 hover:underline">Back to dashboard</a>
      </div>
    </div>;
  }

  const categorized = transactions.filter(t => t.category);
  const uncategorized = transactions.filter(t => !t.category);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </a>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Export — {set.name}</h1>
              <p className="text-sm text-gray-500">{set.clientName}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-gray-500 mb-1">Total Transactions</div>
            <div className="text-3xl font-bold text-gray-900">{transactions.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-green-600 mb-1">Categorized</div>
            <div className="text-3xl font-bold text-green-600">{categorized.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-amber-600 mb-1">Uncategorized</div>
            <div className="text-3xl font-bold text-amber-600">{uncategorized.length}</div>
          </div>
        </div>

        {/* Export Options */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Export Categorized Transactions</h2>
          <p className="text-sm text-gray-500 mb-4">
            Download categorized transactions as a CSV file ready for QuickBooks or Xero import.
            Only categorized transactions ({categorized.length}) will be included.
          </p>
          {uncategorized.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-sm text-amber-800">
              ⚠️ {uncategorized.length} transaction{uncategorized.length !== 1 ? 's' : ''} still uncategorized and will be excluded from export.
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={handleExport}
              disabled={categorized.length === 0}
              className="px-6 py-3 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download CSV
            </button>
            <a
              href={`/set/${set.id}`}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
            >
              Back to Set
            </a>
          </div>
        </div>

        {/* Preview Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Preview ({categorized.length} transactions)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {categorized.slice(0, 20).map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-700">{tx.date}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 font-medium">{tx.description || tx.payee}</td>
                    <td className="px-4 py-3 text-sm text-right font-mono">
                      <span className={tx.amount < 0 ? 'text-red-600' : 'text-green-600'}>
                        ${Math.abs(tx.amount).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        {tx.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        tx.categoryType === 'business' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                      }`}>
                        {tx.categoryType}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {categorized.length > 20 && (
              <div className="px-6 py-3 text-sm text-gray-500 text-center border-t border-gray-200">
                Showing 20 of {categorized.length} transactions · Download CSV for full export
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}