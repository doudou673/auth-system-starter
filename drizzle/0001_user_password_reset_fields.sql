ALTER TABLE "user" DROP COLUMN IF EXISTS "email_verified";
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_verified" timestamp;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "password_reset_token" text;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "password_reset_expires" timestamp;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "password_reset_token_idx" ON "user" ("password_reset_token");