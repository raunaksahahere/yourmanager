import { eq } from 'drizzle-orm';
import { db, expenseEntries, type ExpenseEntry } from '@/lib/database';

export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'entertainment',
  'housing',
  'health',
  'shopping',
  'education',
  'other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type ExpenseType = 'expense' | 'income';

export interface AddExpenseInput {
  amount: number;
  currency: string;
  category: ExpenseCategory;
  description: string;
  date: Date;
  type: ExpenseType;
  note?: string;
}

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  label: string;
  color: string;
  icon: string;
  total: number;
  percentage: number;
}

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  {
    label: string;
    color: string;
    icon: string;
  }
> = {
  food: {
    label: 'Food',
    color: '#FF6B6B',
    icon: 'silverware-fork-knife',
  },
  transport: {
    label: 'Transport',
    color: '#4ECDC4',
    icon: 'car',
  },
  entertainment: {
    label: 'Entertainment',
    color: '#FFB347',
    icon: 'movie-open',
  },
  housing: {
    label: 'Housing',
    color: '#6C63FF',
    icon: 'home-city',
  },
  health: {
    label: 'Health',
    color: '#44CF6C',
    icon: 'heart-pulse',
  },
  shopping: {
    label: 'Shopping',
    color: '#EC4899',
    icon: 'shopping',
  },
  education: {
    label: 'Education',
    color: '#8B5CF6',
    icon: 'school',
  },
  other: {
    label: 'Other',
    color: '#888780',
    icon: 'shape-outline',
  },
};

function normalizeDate(value: Date | number | string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function isSameMonth(targetDate: Date, comparisonDate: Date): boolean {
  return (
    targetDate.getMonth() === comparisonDate.getMonth() &&
    targetDate.getFullYear() === comparisonDate.getFullYear()
  );
}

function createExpenseId(): string {
  return `expense_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function getByMonth(date: Date): Promise<ExpenseEntry[]> {
  const allEntries = await db.select().from(expenseEntries);

  return allEntries
    .filter((entry) => {
      const entryDate = normalizeDate(entry.date);
      return entryDate !== null && isSameMonth(entryDate, date);
    })
    .sort((leftEntry, rightEntry) => {
      const rightTimestamp = normalizeDate(rightEntry.date)?.getTime() ?? 0;
      const leftTimestamp = normalizeDate(leftEntry.date)?.getTime() ?? 0;
      return rightTimestamp - leftTimestamp;
    });
}

export async function getMonthlyTotal(date: Date): Promise<number> {
  const monthlyEntries = await getByMonth(date);

  return monthlyEntries
    .filter((entry) => entry.type === 'expense')
    .reduce((runningTotal, entry) => runningTotal + Number(entry.amount ?? 0), 0);
}

export async function getCategoryBreakdown(date: Date): Promise<CategoryBreakdownItem[]> {
  const monthlyEntries = await getByMonth(date);
  const expenseOnlyEntries = monthlyEntries.filter((entry) => entry.type === 'expense');
  const monthlyExpenseTotal = expenseOnlyEntries.reduce(
    (runningTotal, entry) => runningTotal + Number(entry.amount ?? 0),
    0
  );

  if (monthlyExpenseTotal <= 0) {
    return [];
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const total = expenseOnlyEntries
      .filter((entry) => entry.category === category)
      .reduce((runningTotal, entry) => runningTotal + Number(entry.amount ?? 0), 0);

    return {
      category,
      label: EXPENSE_CATEGORY_META[category].label,
      color: EXPENSE_CATEGORY_META[category].color,
      icon: EXPENSE_CATEGORY_META[category].icon,
      total,
      percentage: (total / monthlyExpenseTotal) * 100,
    };
  })
    .filter((item) => item.total > 0)
    .sort((leftItem, rightItem) => rightItem.total - leftItem.total);
}

export async function add(input: AddExpenseInput): Promise<void> {
  const amount = Number(input.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Amount must be a valid positive number.');
  }

  await db.insert(expenseEntries).values({
    id: createExpenseId(),
    amount,
    currency: input.currency.trim().toUpperCase(),
    category: input.category,
    description: input.description.trim(),
    date: input.date,
    type: input.type,
    note: input.note?.trim() || undefined,
    createdAt: new Date(),
  });
}

const deleteExpense = async (id: string): Promise<void> => {
  await db.delete(expenseEntries).where(eq(expenseEntries.id, id));
};

export { deleteExpense, deleteExpense as delete };
