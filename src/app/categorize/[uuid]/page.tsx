'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { TransactionSet, Transaction } from '@/lib/types';
import { getTransactionSetByToken, updateTransactionSet, getTransactions, updateTransaction } from '@/lib/storage';

export default function CategorizePage() {
  const params = useParams();
  const token = params.uuid as string;
  const [set, setSet] = useState<TransactionSet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [touchStart, setTouchStart] = useState<number | null>(null);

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
      // Show uncategorized first
      const uncategorized = txns.filter(t => !t.category);
      const categorized = txns.filter(t => t.category);
      setTransactions(txns);
      if (uncategorized.length === 0 && categorized.length > 0) {
        setCompleted(true);
      }
    }
  };

  const uncategorized = transactions.filter(t => !t.category);
  const current = uncategorized[currentIndex];
  const progress = transactions.length > 0
    ? Math.round(((transactions.length - uncategorized.length) / transactions.length) * 100)
    : 0;

  const categorize = useCallback(async (txId: string, category: string, type: 'business' | 'personal') => {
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
        status: categorizedCount === newTransactions.length ? 'completed' : 'in-progress',
      };
      updateTransactionSet(updatedSet);
      setSet(updatedSet);
    }

    // Move to next
    if (currentIndex >= uncategorized.length - 1) {
      const remaining = newTransactions.filter(t => !t.category);
      if (remaining.length === 0) {
        setCompleted(true);
      }
    }
  }, [transactions, set, currentIndex, uncategorized]);

  const handleSwipeRight = useCallback(() => {
    if (!current) return;
    setSwipeDirection('right');
    setShowCategoryPicker(true);
  }, [current]);

  const handleSwipeLeft = useCallback(async () => {
    if (!current) return;
    setSwipeDirection('left');
    setTimeout(async () => {
      await categorize(current.id, 'Personal', 'personal');
      setSwipeDirection(null);
    }, 300);
  }, [current, categorize]);

  const handleCategorySelect = useCallback(async (category: string) => {
    if (!current) return;
    await categorize(current.id, category, 'business');
    setShowCategoryPicker(false);
    setSwipeDirection(null);
  }, [current, categorize]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = e.changedTouches[0].clientX - touchStart;
    if (Math.abs(diff) > 50) {
      if (diff > 0) handleSwipeRight();
      else handleSwipeLeft();
    }
    setTouchStart(null);
  };

  if (!mounted) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">Loading...</div>;
  }

  if (!set) {
    return <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
      <div className="text-center p-8 bg-white rounded-2xl shadow-lg">
        <div className="text-6xl mb-4">🔗</div>
        <h2 className="text-xl font-semibold text-gray-700 mb-2">Link not found</h2>
        <p className="text-gray-500">This categorization link may have expired or is invalid.</p>
      </div>
    </div>;
  }

  // Intro screen
  if (showIntro) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Categorize Your Transactions</h1>
          <p className="text-gray-600 mb-6">
            {set.bookkeeperName || 'Your bookkeeper'} needs your help categorizing {transactions.length} transactions.
            It&apos;s easy — just swipe!
          </p>
          <div className="space-y-3 text-left bg-gray-50 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="text-2xl">👉</span>
              <span className="text-sm text-gray-700">Swipe <strong>right</strong> or tap <strong className="text-blue-600">Business</strong> → pick a category</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">👈</span>
              <span className="text-sm text-gray-700">Swipe <strong>left</strong> or tap <strong className="text-purple-600">Personal</strong></span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">💾</span>
              <span className="text-sm text-gray-700">Your progress is <strong>auto-saved</strong> — come back anytime</span>
            </div>
          </div>
          <button
            onClick={() => setShowIntro(false)}
            className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md"
          >
            Start Categorizing
          </button>
          <p className="text-xs text-gray-400 mt-4">{transactions.length - transactions.filter(t => t.category).length} transactions to categorize</p>
        </div>
      </div>
    );
  }

  // Completed screen
  if (completed || uncategorized.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">All Done!</h2>
          <p className="text-gray-600 mb-6">
            You&apos;ve categorized all {transactions.length} transactions. Your bookkeeper has been notified.
          </p>
          <div className="bg-green-50 rounded-xl p-4 mb-6">
            <div className="text-4xl font-bold text-green-600">{transactions.length}/{transactions.length}</div>
            <p className="text-sm text-green-700">Transactions categorized</p>
          </div>
          <p className="text-xs text-gray-400">You can close this page. Thank you!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Top Progress Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-gray-700">
              {transactions.length - uncategorized.length} of {transactions.length}
            </span>
            <span className="text-sm font-bold text-blue-600">{progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-blue-500 to-green-500 rounded-full h-2 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Swipe Card Area */}
      <div className="max-w-lg mx-auto px-4 py-8">
        {current && (
          <div
            className={`bg-white rounded-2xl shadow-xl border border-gray-200 p-6 transition-transform duration-300 ${
              swipeDirection === 'right' ? 'translate-x-96 opacity-0' :
              swipeDirection === 'left' ? '-translate-x-96 opacity-0' : ''
            }`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Amount */}
            <div className="text-center mb-4">
              <div className={`text-4xl font-bold ${
                current.amount < 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                {current.amount < 0 ? '-' : '+'}${Math.abs(current.amount).toFixed(2)}
              </div>
            </div>

            {/* Description */}
            <div className="text-center mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{current.description || current.payee}</h3>
              {current.payee && current.description && (
                <p className="text-sm text-gray-500">{current.payee}</p>
              )}
            </div>

            {/* Date */}
            <div className="text-center mb-6">
              <p className="text-sm text-gray-400">{current.date}</p>
            </div>

            {/* Swipe Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleSwipeLeft}
                className="flex-1 py-4 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-semibold text-lg hover:from-purple-600 hover:to-purple-700 transition-all shadow-md active:scale-95"
              >
                👈 Personal
              </button>
              <button
                onClick={handleSwipeRight}
                className="flex-1 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-semibold text-lg hover:from-blue-600 hover:to-indigo-700 transition-all shadow-md active:scale-95"
              >
                Business 👉
              </button>
            </div>

            <p className="text-center text-xs text-gray-400 mt-3">
              Swipe or tap to categorize · {uncategorized.length - currentIndex} remaining
            </p>
          </div>
        )}

        {/* Category Picker Overlay */}
        {showCategoryPicker && set && (
          <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4" onClick={() => { setShowCategoryPicker(false); setSwipeDirection(null); }}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[70vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Business Category</h3>
              <div className="grid grid-cols-1 gap-2">
                {set.categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => handleCategorySelect(cat)}
                    className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-xl text-sm font-medium text-blue-800 transition-colors"
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <button
                onClick={() => { setShowCategoryPicker(false); setSwipeDirection(null); }}
                className="w-full mt-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Already categorized list */}
        {transactions.filter(t => t.category).length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Already Categorized ({transactions.filter(t => t.category).length})</h3>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {transactions.filter(t => t.category).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 text-sm">
                  <div className="flex-1 min-w-0">
                    <span className="text-gray-900 truncate">{tx.description || tx.payee}</span>
                    <span className="text-gray-400 ml-2">${Math.abs(tx.amount).toFixed(2)}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ml-2 ${
                    tx.categoryType === 'business' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                  }`}>
                    {tx.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}