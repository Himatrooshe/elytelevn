import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { admins, loginAttempts } from "../db/schema";
import { checkPassword, hashPassword } from "./crypto";

const WINDOW_MINUTES = 15;

// Counts the attempt before checking it, so parallel guesses cannot slip past the limit.
async function allow(key: string, limit: number) {
  const stale = sql`${loginAttempts.windowStart} < now() - make_interval(mins => ${WINDOW_MINUTES})`;
  const [row] = await db.insert(loginAttempts).values({ key, count: 1 }).onConflictDoUpdate({
    target: loginAttempts.key,
    set: {
      count: sql`case when ${stale} then 1 else ${loginAttempts.count} + 1 end`,
      windowStart: sql`case when ${stale} then now() else ${loginAttempts.windowStart} end`,
    },
  }).returning({ count: loginAttempts.count });
  return row.count <= limit;
}

// Checked for unknown usernames so they take as long as real ones.
let decoy: Promise<string> | undefined;

export type LoginResult = { adminId: number } | { error: string };

export async function verifyLogin(username: string, password: string, ip: string): Promise<LoginResult> {
  const name = username.trim().toLowerCase().slice(0, 64);
  const perDevice = await allow(`ip:${ip}:${name}`, 5);
  const perAccount = perDevice && await allow(`user:${name}`, 30);
  if (!perAccount) return { error: `Too many attempts. Wait ${WINDOW_MINUTES} minutes and try again.` };

  const [admin] = await db.select().from(admins).where(eq(admins.username, name));
  const ok = await checkPassword(password.slice(0, 200), admin?.passwordHash || await (decoy ??= hashPassword("decoy")));
  if (!admin || !ok) return { error: "That username or password is not correct." };
  await db.delete(loginAttempts).where(sql`${loginAttempts.key} in (${`ip:${ip}:${name}`}, ${`user:${name}`})`);
  return { adminId: admin.id };
}
