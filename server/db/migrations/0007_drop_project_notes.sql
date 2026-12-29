-- Keep existing notes: append them to the description before dropping the column.
UPDATE "projects" SET "description" = concat_ws(E'\n\n', NULLIF("description", ''), "notes") WHERE "notes" IS NOT NULL AND "notes" <> '';--> statement-breakpoint
ALTER TABLE "projects" DROP COLUMN "notes";
