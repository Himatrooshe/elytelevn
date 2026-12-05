// Neon addresses end with sslmode=require. The database driver already treats that as the strictest check, "verify-full",
// and warns that this will change. Saying verify-full outright keeps the same security and removes the warning.
export function connectionString(url: string | undefined) {
  if (!url) return url;
  return url.replace(/([?&]sslmode=)(require|prefer|verify-ca)(?=&|$)/, "$1verify-full");
}
