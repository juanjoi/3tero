-- Prints and queue entries are only for a 3MF: drop those without one (no file, or an STL/STEP).
-- Their photos stay on disk as orphans.
DELETE FROM "print_logs" WHERE "file_id" IS NULL OR "file_id" NOT IN (SELECT "id" FROM "project_files" WHERE "format" = '3mf');--> statement-breakpoint
DELETE FROM "print_queue" WHERE "file_id" IS NULL OR "file_id" NOT IN (SELECT "id" FROM "project_files" WHERE "format" = '3mf');--> statement-breakpoint
ALTER TABLE "print_logs" DROP CONSTRAINT "print_logs_file_id_project_files_id_fk";
--> statement-breakpoint
ALTER TABLE "print_queue" DROP CONSTRAINT "print_queue_file_id_project_files_id_fk";
--> statement-breakpoint
ALTER TABLE "print_logs" ALTER COLUMN "file_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "print_queue" ALTER COLUMN "file_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "print_logs" ADD CONSTRAINT "print_logs_file_id_project_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."project_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "print_queue" ADD CONSTRAINT "print_queue_file_id_project_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."project_files"("id") ON DELETE cascade ON UPDATE no action;