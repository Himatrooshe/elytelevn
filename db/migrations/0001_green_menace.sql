DROP TABLE "recovery_codes" CASCADE;--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "totp_secret";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "last_totp_step";