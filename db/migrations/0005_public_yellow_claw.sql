CREATE TABLE IF NOT EXISTS "labels" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "labels_name_unique" UNIQUE("name")
);
--> statement-breakpoint
INSERT INTO "labels" ("name") VALUES ('New drop'), ('Best seller'), ('Limited'), ('Winter drop') ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "labels" ("name") SELECT DISTINCT unnest("labels") FROM "products" ON CONFLICT DO NOTHING;
