import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: [
    './src/contexts/library/infrastructure/persistence/postgres-drizzle/schema.ts',
    './src/contexts/ingestion/infrastructure/persistence/postgres-drizzle/schema.ts',
    './src/contexts/iam/infrastructure/persistence/postgres-drizzle/schema.ts',
    './src/contexts/notebook/infrastructure/persistence/postgres-drizzle/schema.ts',
    './src/contexts/portfolio/infrastructure/persistence/postgres-drizzle/schema.ts',
    './src/kernels/infrastructure/persistence/postgres-drizzle/outbox.pg-drizzle.schema.ts',
  ],
  out: process.env.DRIZZLE_OUT ?? './database/drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
});
