ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_ref" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_from" text DEFAULT '' NOT NULL;