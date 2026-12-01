import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { admins, loginAttempts } from "../db/schema";
import { checkPassword, hashPassword } from "./crypto";
import { allow } from "./limit";

const WINDOW_MINUTES = 15;

// Checked for unknown usernames so they take as long as real ones.
let decoy: Promise<string> | undefined;

export type LoginResult = { adminId: number } | { error: string };

export async function verifyLogin(username: string, password: string, ip: string): Promise<LoginResult> {
  const name = username.trim().toLowerCase().slice(0, 64);
  const perDevice = await allow(`ip:${ip}:${name}`, 5, WINDOW_MINUTES);
  const perAccount = perDevice && await allow(`user:${name}`, 30, WINDOW_MINUTES);
  if (!perAccount) return { error: `Too many attempts. Wait ${WINDOW_MINUTES} minutes and try again.` };

  const [admin] = await db.select().from(admins).where(eq(admins.username, name));
  const ok = await checkPassword(password.slice(0, 200), admin?.passwordHash || await (decoy ??= hashPassword("decoy")));
  if (!admin || !ok) return { error: "That username or password is not correct." };
  await db.delete(loginAttempts).where(sql`${loginAttempts.key} in (${`ip:${ip}:${name}`}, ${`user:${name}`})`);
  return { adminId: admin.id };
}
