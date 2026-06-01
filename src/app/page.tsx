'use client';

import { useState, useEffect, useCallback } from 'react';
import { TransactionSet, BookkeeperSettings, DEFAULT_CATEGORIES, DEFAULT_REMINDER_SCHEDULE } from '@/lib/types';
import { getTransactionSets, saveTransactionSets, getSettings, saveSettings } from '@/lib/storage';
import { generateUUID } from '@/lib/parser';

export default function Home() {
  const [sets, setSets] = useState<TransactionSet[]>([]);
  const [settings, setSettings] = useState<BookkeeperSettings>({
    defaultCategories: DEFAULT_CATEGORIES,
    defaultReminderSchedule: DEFAULT_REMINDER_SCHEDULE,
    bookkeeperName: '',
    bookkeeperEmail: '',
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [newSetName, setNewSetName] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSets(getTransactionSets());
    setSettings(getSettings());
  }, []);

  const handleCreateSet = useCallback(() => {
    if (!newSetName.trim()) return;
    const newSet: TransactionSet = {
      id: `set-${Date.now()}`,
      name: newSetName.trim(),
      clientName: newClientName.trim() || 'Client',
      createdAt: new Date().toISOString(),
      shareToken: generateUUID(),
      transactionCount: 0,
      categorizedCount: 0,
      categories: [...settings.defaultCategories],
      reminderSchedule: { ...DEFAULT_REMINDER_SCHEDULE },
      status: 'pending',
    };
    const updated = [newSet, ...sets];
    setSets(updated);
    saveTransactionSets(updated);
    setNewSetName('');
    setNewClientName('');
  }, [newSetName, newClientName, sets, settings]);

  const handleDeleteSet = useCallback((id: string) => {
    const updated = sets.filter(s => s.id !== id);
    setSets(updated);
    saveTransactionSets(updated);
  }, [sets]);

  const handleCopyLink = useCallback((token: string) => {
    const url = `${window.location.origin}/categorize/${token}`;
    navigator.clipboard.writeText(url).then(() => {
      alert('Link copied to clipboard!');
    });
  }, []);

  const handleSaveSettings = useCallback(() => {
    saveSettings(settings);
    setShowSettings(false);
  }, [settings]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-400 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">CategorEase</h1>
              <p className="text-xs text-gray-500">Transaction categorization for bookkeepers</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Import Transactions
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm"
            >
              Settings
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-gray-500 mb-1">Total Sets</div>
            <div className="text-3xl font-bold text-gray-900">{sets.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-gray-500 mb-1">Completed</div>
            <div className="text-3xl font-bold text-green-600">{sets.filter(s => s.status === 'completed').length}</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="text-sm font-medium text-gray-500 mb-1">In Progress</div>
            <div className="text-3xl font-bold text-amber-600">{sets.filter(s => s.status === 'in-progress').length}</div>
          </div>
        </div>

        {/* Create New Set */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Transaction Set</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Set name (e.g., &quot;March 2026 — ABC Corp&quot;)"
              value={newSetName}
              onChange={(e) => setNewSetName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateSet()}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
            />
            <input
              type="text"
              placeholder="Client name"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateSet()}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
            />
            <button
              onClick={handleCreateSet}
              disabled={!newSetName.trim()}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              Create Set
            </button>
          </div>
        </div>

        {/* Transaction Sets List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Transaction Sets</h2>
          {sets.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <h3 className="text-lg font-medium text-gray-700 mb-2">No transaction sets yet</h3>
              <p className="text-gray-500 text-sm mb-4">Create a set and import your uncategorized transactions to get started.</p>
              <button
                onClick={() => setShowImport(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm"
              >
                Import Your First File
              </button>
            </div>
          ) : (
            sets.map((set) => (
              <div key={set.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-base font-semibold text-gray-900">{set.name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        set.status === 'completed' ? 'bg-green-100 text-green-700' :
                        set.status === 'in-progress' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {set.status === 'completed' ? '✓ Completed' : set.status === 'in-progress' ? '⟳ In Progress' : '○ Pending'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {set.clientName} · {set.transactionCount} transactions · Created {new Date(set.createdAt).toLocaleDateString()}
                    </p>
                    {/* Progress bar */}
                    <div className="mt-2 w-full bg-gray-200 rounded-full h-2 max-w-md">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full h-2 transition-all duration-500"
                        style={{ width: `${set.transactionCount > 0 ? (set.categorizedCount / set.transactionCount) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {set.categorizedCount} of {set.transactionCount} categorized
                      {set.transactionCount > 0 ? ` (${Math.round((set.categorizedCount / set.transactionCount) * 100)}%)` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <a
                      href={`/set/${set.id}`}
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      View Set
                    </a>
                    <button
                      onClick={() => handleCopyLink(set.shareToken)}
                      className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors"
                    >
                      Copy Client Link
                    </button>
                    <a
                      href={`/categorize/${set.shareToken}`}
                      target="_blank"
                      className="px-3 py-1.5 text-blue-600 rounded-lg text-sm font-medium hover:text-blue-800 transition-colors"
                    >
                      Preview
                    </a>
                    <button
                      onClick={() => { if (confirm('Delete this set and all its transactions?')) handleDeleteSet(set.id); }}
                      className="px-3 py-1.5 text-red-500 hover:text-red-700 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Import Modal */}
      {showImport && (
        <ImportModal
          sets={sets}
          onClose={() => setShowImport(false)}
          onImportComplete={(updatedSets) => { setSets(updatedSets); setShowImport(false); }}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onSettingsChange={setSettings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

// ---- Import Modal Component ----
function ImportModal({ sets, onClose, onImportComplete }: {
  sets: TransactionSet[];
  onClose: () => void;
  onImportComplete: (sets: TransactionSet[]) => void;
}) {
  const [selectedSetId, setSelectedSetId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ total: number; parsed: number } | null>(null);
  const [error, setError] = useState('');

  const handleImport = async () => {
    if (!file) { setError('Please select a file'); return; }
    setImporting(true);
    setError('');

    try {
      const { parseTransactionsFromFile } = await import('@/lib/parser');
      const { saveTransactions } = await import('@/lib/storage');

      const setId = selectedSetId || `set-${Date.now()}`;
      const parsed = await parseTransactionsFromFile(file, setId);

      if (parsed.errors.length > 0) {
        setError(`Parsed with ${parsed.errors.length} errors. ${parsed.parsedRows} rows imported successfully.`);
      }

      await saveTransactions(setId, parsed.transactions);

      // Update or create the set
      let updatedSets: TransactionSet[];
      const existingSet = sets.find(s => s.id === setId);
      if (existingSet) {
        updatedSets = sets.map(s =>
          s.id === setId
            ? { ...s, transactionCount: parsed.transactions.length, categorizedCount: parsed.transactions.filter(t => t.category).length }
            : s
        );
      } else {
        const newSet: TransactionSet = {
          id: setId,
          name: file.name.replace(/\.[^.]+$/, ''),
          clientName: 'Client',
          createdAt: new Date().toISOString(),
          shareToken: generateUUID(),
          transactionCount: parsed.transactions.length,
          categorizedCount: parsed.transactions.filter(t => t.category).length,
          categories: [...DEFAULT_CATEGORIES],
          reminderSchedule: { ...DEFAULT_REMINDER_SCHEDULE },
          status: 'pending',
        };
        updatedSets = [newSet, ...sets];
      }

      saveTransactionSets(updatedSets);
      setResult({ total: parsed.totalRows, parsed: parsed.parsedRows });
      onImportComplete(updatedSets);
    } catch (err) {
      setError(`Import failed: ${err}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Import Transactions</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Add to existing set (optional)
            </label>
            <select
              value={selectedSetId}
              onChange={(e) => setSelectedSetId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="">Create new set</option>
              {sets.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Upload spreadsheet (CSV, TSV, or exported from QBO/Xero)
            </label>
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={(e) => { setFile(e.target.files?.[0] || null); setError(''); setResult(null); }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">
              We auto-detect columns: date, amount, description, payee
            </p>
          </div>

          {error && (
            <div className={`p-3 rounded-lg text-sm ${error.includes('successfully') ? 'bg-yellow-50 text-yellow-800' : 'bg-red-50 text-red-800'}`}>
              {error}
            </div>
          )}

          {result && (
            <div className="p-3 rounded-lg text-sm bg-green-50 text-green-800">
              Successfully imported {result.parsed} of {result.total} transactions!
            </div>
          )}

          <div className="flex gap-3 justify-end">
            <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={importing || !file}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {importing ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Settings Modal Component ----
function SettingsModal({ settings, onSettingsChange, onSave, onClose }: {
  settings: BookkeeperSettings;
  onSettingsChange: (s: BookkeeperSettings) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const [newCategory, setNewCategory] = useState('');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
            <input
              type="text"
              value={settings.bookkeeperName}
              onChange={(e) => onSettingsChange({ ...settings, bookkeeperName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="Jane Smith, CPA"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Email</label>
            <input
              type="email"
              value={settings.bookkeeperEmail}
              onChange={(e) => onSettingsChange({ ...settings, bookkeeperEmail: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="jane@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Default Categories</label>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {settings.defaultCategories.map((cat, i) => (
                <div key={i} className="flex items-center justify-between bg-gray-50 px-3 py-1.5 rounded">
                  <span className="text-sm text-gray-700">{cat}</span>
                  <button
                    onClick={() => onSettingsChange({
                      ...settings,
                      defaultCategories: settings.defaultCategories.filter((_, j) => j !== i)
                    })}
                    className="text-red-400 hover:text-red-600 text-sm"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCategory.trim()) {
                    onSettingsChange({ ...settings, defaultCategories: [...settings.defaultCategories, newCategory.trim()] });
                    setNewCategory('');
                  }
                }}
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm"
                placeholder="Add category..."
              />
              <button
                onClick={() => {
                  if (newCategory.trim()) {
                    onSettingsChange({ ...settings, defaultCategories: [...settings.defaultCategories, newCategory.trim()] });
                    setNewCategory('');
                  }
                }}
                className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-6">
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={onSave} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}