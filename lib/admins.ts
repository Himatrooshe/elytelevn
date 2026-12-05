import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { admins, sessions } from "../db/schema";
import { checkPassword, hashPassword } from "./crypto";
import { UserError } from "./errors";
import { allow } from "./limit";

const password = z.string().min(10, "Use at least 10 characters.").max(200, "Use 200 characters or fewer.");
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/, "Username: 3-32 letters, numbers, dot, dash or underscore.");

export async function changeOwnPassword(adminId: number, current: string, next: unknown, confirm: unknown) {
  if (!await allow(`pw:${adminId}`, 8, 15)) throw new UserError("Too many attempts. Wait 15 minutes and try again.");
  const newPassword = password.parse(next);
  if (newPassword !== confirm) throw new UserError("The two new passwords are not the same.");
  const [admin] = await db.select().from(admins).where(eq(admins.id, adminId));
  if (!admin || !await checkPassword(current.slice(0, 200), admin.passwordHash)) throw new UserError("Your current password is not correct.");
  await db.update(admins).set({ passwordHash: await hashPassword(newPassword) }).where(eq(admins.id, adminId));
}

export async function addAdmin(rawName: unknown, rawPassword: unknown) {
  const name = username.parse(rawName);
  const pw = password.parse(rawPassword);
  if ((await db.select({ id: admins.id }).from(admins).where(eq(admins.username, name))).length) throw new UserError("That username is already taken.");
  await db.insert(admins).values({ username: name, passwordHash: await hashPassword(pw) });
}

export async function removeAdmin(id: number, myId: number) {
  if (id === myId) throw new UserError("You can't remove the account you are signed in with.");
  const [total] = await db.select({ n: count() }).from(admins);
  if (total.n <= 1) throw new UserError("At least one admin must remain.");
  await db.delete(sessions).where(eq(sessions.adminId, id));
  await db.delete(admins).where(and(eq(admins.id, id), ne(admins.id, myId)));
}
