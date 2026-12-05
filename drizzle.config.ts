import { defineConfig } from "drizzle-kit";
import { connectionString } from "./db/url";

export default defineConfig({ schema: "./db/schema.ts", out: "./db/migrations", dialect: "postgresql", dbCredentials: { url: connectionString(process.env.DATABASE_URL)! } });
