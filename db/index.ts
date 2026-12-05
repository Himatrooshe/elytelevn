import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { connectionString } from "./url";

// `next build` imports this file but never queries, so only a running app needs the URL.
if (!process.env.DATABASE_URL && process.env.NEXT_PHASE !== "phase-production-build") throw new Error("DATABASE_URL is not set. Set it in .env.local or in your hosting provider's environment variables.");

// One pool per process, reused across hot reloads. Works with local Postgres and Neon.
const globalForDb = globalThis as unknown as { pool?: Pool };
export const pool = globalForDb.pool ?? new Pool({ connectionString: connectionString(process.env.DATABASE_URL), max: 5 });
globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
