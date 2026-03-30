import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/database.ts',
  out: './drizzle',
  dialect: 'sqlite',
  driver: 'expo',
} satisfies Config;
