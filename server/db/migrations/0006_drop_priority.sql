DROP INDEX "projects_priority_idx";--> statement-breakpoint
ALTER TABLE "projects" DROP COLUMN "priority";--> statement-breakpoint
DROP TYPE "public"."priority";