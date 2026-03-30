import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

// Open SQLite database
const expoDb = openDatabaseSync('your_manager.db');

// Drizzle database instance
export const db = drizzle(expoDb);

// ============================================
// PASSWORD ENTRIES TABLE
// ============================================
export const passwordEntries = sqliteTable('password_entries', {
  id: text('id').primaryKey(),
  site: text('site').notNull(),
  email: text('email').notNull(),
  encryptedPassword: text('encrypted_password').notNull(),
  iv: text('iv').notNull(),
  notes: text('notes'),
  category: text('category').default('other'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type PasswordEntry = typeof passwordEntries.$inferSelect;
export type NewPasswordEntry = typeof passwordEntries.$inferInsert;

// ============================================
// EXPENSE ENTRIES TABLE
// ============================================
export const expenseEntries = sqliteTable('expense_entries', {
  id: text('id').primaryKey(),
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('INR'),
  category: text('category').notNull(),
  description: text('description').notNull(),
  date: integer('date', { mode: 'timestamp' }).notNull(),
  type: text('type', { enum: ['income', 'expense'] }).notNull(),
  note: text('note'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type ExpenseEntry = typeof expenseEntries.$inferSelect;
export type NewExpenseEntry = typeof expenseEntries.$inferInsert;

// ============================================
// TAB ENTRIES TABLE
// ============================================
export const tabEntries = sqliteTable('tab_entries', {
  id: text('id').primaryKey(),
  tabId: text('tab_id').notNull(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  favIconUrl: text('fav_icon_url'),
  isActive: integer('is_active', { mode: 'boolean' }).default(false),
  syncedAt: integer('synced_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type TabEntry = typeof tabEntries.$inferSelect;
export type NewTabEntry = typeof tabEntries.$inferInsert;

// ============================================
// VAULT META TABLE
// ============================================
export const vaultMeta = sqliteTable('vault_meta', {
  id: text('id').primaryKey().default('vault_config'),
  salt: text('salt').notNull(),
  keyVerificationHash: text('key_verification_hash').notNull(),
  biometricEnabled: integer('biometric_enabled', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type VaultMeta = typeof vaultMeta.$inferSelect;
export type NewVaultMeta = typeof vaultMeta.$inferInsert;

// ============================================
// DATABASE INITIALIZATION
// ============================================
export async function initializeDatabase(): Promise<void> {
  // Create password_entries table
  await expoDb.execAsync(`
    CREATE TABLE IF NOT EXISTS password_entries (
      id TEXT PRIMARY KEY,
      site TEXT NOT NULL,
      email TEXT NOT NULL,
      encrypted_password TEXT NOT NULL,
      iv TEXT NOT NULL,
      notes TEXT,
      category TEXT DEFAULT 'other',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  // Create expense_entries table
  await expoDb.execAsync(`
    CREATE TABLE IF NOT EXISTS expense_entries (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      date INTEGER NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      note TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  // Create tab_entries table
  await expoDb.execAsync(`
    CREATE TABLE IF NOT EXISTS tab_entries (
      id TEXT PRIMARY KEY,
      tab_id TEXT NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      fav_icon_url TEXT,
      is_active INTEGER DEFAULT 0,
      synced_at INTEGER NOT NULL
    );
  `);

  // Create vault_meta table
  await expoDb.execAsync(`
    CREATE TABLE IF NOT EXISTS vault_meta (
      id TEXT PRIMARY KEY DEFAULT 'vault_config',
      salt TEXT NOT NULL,
      key_verification_hash TEXT NOT NULL,
      biometric_enabled INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);

  // Create indexes for better query performance
  await expoDb.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_password_entries_site ON password_entries(site);
    CREATE INDEX IF NOT EXISTS idx_password_entries_category ON password_entries(category);
    CREATE INDEX IF NOT EXISTS idx_expense_entries_date ON expense_entries(date);
    CREATE INDEX IF NOT EXISTS idx_expense_entries_type ON expense_entries(type);
    CREATE INDEX IF NOT EXISTS idx_expense_entries_category ON expense_entries(category);
    CREATE INDEX IF NOT EXISTS idx_tab_entries_is_active ON tab_entries(is_active);
  `);
}

// Export schema for use with drizzle-kit
export const schema = {
  passwordEntries,
  expenseEntries,
  tabEntries,
  vaultMeta,
};
