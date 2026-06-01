// CategorEase — CSV/Spreadsheet Parser
import Papa from 'papaparse';
import { Transaction } from './types';

// Auto-detect column mappings from CSV headers
function detectColumnMapping(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const lowerHeaders = headers.map(h => h.toLowerCase().trim());

  for (let i = 0; i < headers.length; i++) {
    const h = lowerHeaders[i];
    if (h.includes('date') || h.includes('trans date') || h.includes('posting date')) {
      mapping['date'] = headers[i];
    } else if (h.includes('amount') || h.includes('debit') || h.includes('credit') || h.includes('withdrawal') || h.includes('deposit')) {
      mapping['amount'] = headers[i];
    } else if (h.includes('description') || h.includes('memo') || h.includes('details') || h.includes('particulars')) {
      mapping['description'] = headers[i];
    } else if (h.includes('payee') || h.includes('name') || h.includes('merchant') || h.includes('vendor') || h.includes('supplier') || h.includes('from')) {
      mapping['payee'] = headers[i];
    } else if (h.includes('category') || h.includes('type')) {
      mapping['category'] = headers[i];
    }
  }

  return mapping;
}

export interface ParseResult {
  transactions: Transaction[];
  errors: string[];
  columnMapping: Record<string, string>;
  totalRows: number;
  parsedRows: number;
}

export function parseTransactionsFromFile(file: File, setIndex: string): Promise<ParseResult> {
  return new Promise((resolve) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || [];
        const mapping = detectColumnMapping(headers);
        const transactions: Transaction[] = [];
        const errors: string[] = [];

        for (let i = 0; i < results.data.length; i++) {
          const row = results.data[i] as Record<string, string>;

          try {
            const dateValue = mapping['date'] ? row[mapping['date']] || '' : '';
            const amountValue = mapping['amount'] ? row[mapping['amount']] || '0' : '0';
            const descriptionValue = mapping['description'] ? row[mapping['description']] || '' : '';
            const payeeValue = mapping['payee'] ? row[mapping['payee']] || '' : '';
            const categoryValue = mapping['category'] ? row[mapping['category']] || '' : '';

            // Parse amount - handle negative values
            const amount = parseFloat(String(amountValue).replace(/[$,]/g, '')) || 0;

            if (!dateValue && !descriptionValue) continue; // skip empty rows

            transactions.push({
              id: `${setIndex}-${i}-${Date.now()}`,
              date: dateValue,
              amount,
              description: descriptionValue || payeeValue,
              payee: payeeValue,
              category: categoryValue || null,
              categoryType: null,
              notes: '',
              setIndex,
            });
          } catch (err) {
            errors.push(`Row ${i + 1}: ${err}`);
          }
        }

        resolve({
          transactions,
          errors,
          columnMapping: mapping,
          totalRows: results.data.length,
          parsedRows: transactions.length,
        });
      },
      error: (error) => {
        resolve({
          transactions: [],
          errors: [error.message],
          columnMapping: {},
          totalRows: 0,
          parsedRows: 0,
        });
      },
    });
  });
}

// Export transactions to CSV for QBO/Xero import
export function exportTransactionsToCSV(transactions: Transaction[]): string {
  const rows = transactions.map(t => ({
    Date: t.date,
    Payee: t.payee,
    Description: t.description,
    Amount: t.amount.toFixed(2),
    Category: t.category || '',
    Type: t.categoryType || '',
    Notes: t.notes,
  }));

  return Papa.unparse(rows);
}

// Generate UUID for share links
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}