import { sql } from "drizzle-orm";
import { db } from "../db";
import { loginAttempts } from "../db/schema";

// Counts the attempt before checking it, so parallel requests cannot slip past the limit.
export async function allow(key: string, limit: number, minutes: number) {
  const stale = sql`${loginAttempts.windowStart} < now() - make_interval(mins => ${minutes})`;
  const [row] = await db.insert(loginAttempts).values({ key, count: 1 }).onConflictDoUpdate({
    target: loginAttempts.key,
    set: {
      count: sql`case when ${stale} then 1 else ${loginAttempts.count} + 1 end`,
      windowStart: sql`case when ${stale} then now() else ${loginAttempts.windowStart} end`,
    },
  }).returning({ count: loginAttempts.count });
  return row.count <= limit;
}
