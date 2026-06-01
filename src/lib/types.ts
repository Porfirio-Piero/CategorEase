// CategorEase — Core Type Definitions

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  payee: string;
  category: string | null; // null = uncategorized
  categoryType: 'business' | 'personal' | null;
  notes: string;
  setIndex: string; // which transaction set this belongs to
}

export interface TransactionSet {
  id: string;
  name: string;
  clientName: string;
  bookkeeperName?: string; // optional bookkeeper name for client-facing view
  createdAt: string;
  shareToken: string; // UUID for client-facing link
  transactionCount: number;
  categorizedCount: number;
  categories: string[]; // available categories for this set
  reminderSchedule: ReminderSchedule;
  status: 'pending' | 'in-progress' | 'completed';
}

export interface ReminderSchedule {
  firstReminderHours: number;  // default 48
  secondReminderHours: number; // default 96
  thirdReminderHours: number;  // default 168 (1 week)
  enabled: boolean;
}

export interface BookkeeperSettings {
  defaultCategories: string[];
  defaultReminderSchedule: ReminderSchedule;
  bookkeeperName: string;
  bookkeeperEmail: string;
}

export const DEFAULT_CATEGORIES = [
  'Meals & Entertainment',
  'Travel',
  'Office Supplies',
  'Software & Subscriptions',
  'Advertising & Marketing',
  'Professional Services',
  'Rent & Utilities',
  'Insurance',
  'Vehicle & Transportation',
  'Banking & Fees',
];

export const DEFAULT_REMINDER_SCHEDULE: ReminderSchedule = {
  firstReminderHours: 48,
  secondReminderHours: 96,
  thirdReminderHours: 168,
  enabled: true,
};