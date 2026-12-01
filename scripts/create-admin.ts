import { chmod, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, pool } from "../db";
import { admins, sessions } from "../db/schema";
import { hashPassword, newPassword } from "../lib/crypto";

async function main() {
  const args = process.argv.slice(2);
  const reset = args.includes("--reset");
  const username = args.find(a => !a.startsWith("--"))?.trim().toLowerCase();
  if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error("Usage: npm run admin:create -- <username> [--reset]\nUsername: 3-32 letters, numbers, dot, dash or underscore.");
  // Set ADMIN_PASSWORD to choose the password; otherwise a random one is made.
  const password = process.env.ADMIN_PASSWORD || newPassword();
  if (password.length < 10) throw new Error("The password must be at least 10 characters.");

  const [existing] = await db.select().from(admins).where(eq(admins.username, username));
  if (existing && !reset) throw new Error(`"${username}" already exists. Add --reset to set a new password.`);

  const passwordHash = await hashPassword(password);
  if (existing) {
    await db.update(admins).set({ passwordHash }).where(eq(admins.id, existing.id));
    await db.delete(sessions).where(eq(sessions.adminId, existing.id));
  } else await db.insert(admins).values({ username, passwordHash });

  const file = path.resolve(".admin-login.txt");
  await writeFile(file, `elyteelevn admin login\n\nUsername: ${username}\nPassword: ${password}\n`, { mode: 0o600 });
  await chmod(file, 0o600);
  console.log(`Admin "${username}" is ready. The username and password are saved in ${file}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => pool.end());
