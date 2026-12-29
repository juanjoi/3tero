-- The catalogue (filaments, other materials) becomes a plain list, not linked to projects.
-- Files and prints keep the type and colour of their filaments; prices move to settings (PLA, PETG).

-- 1. Starting prices: average €/kg of the catalogue per type (PETG vs the rest), when there is one.
INSERT INTO "settings" ("key", "value")
SELECT 'filamentPrices', jsonb_build_object(
  'PLA', COALESCE(round(avg("price_per_kg") FILTER (WHERE "type" !~* 'petg'), 2), round(avg("price_per_kg"), 2)),
  'PETG', COALESCE(round(avg("price_per_kg") FILTER (WHERE "type" ~* 'petg'), 2), round(avg("price_per_kg"), 2)))
FROM "filaments" HAVING count(*) > 0
ON CONFLICT ("key") DO NOTHING;--> statement-breakpoint

-- 2. File and print filaments: copy type and colour from the catalogue, then drop the link.
ALTER TABLE "file_filaments" ADD COLUMN "type" text;--> statement-breakpoint
ALTER TABLE "file_filaments" ADD COLUMN "color_hex" text;--> statement-breakpoint
UPDATE "file_filaments" ff SET "type" = f."type", "color_hex" = f."color_hex" FROM "filaments" f WHERE f."id" = ff."filament_id";--> statement-breakpoint
ALTER TABLE "file_filaments" ALTER COLUMN "type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "file_filaments" DROP CONSTRAINT "file_filaments_filament_id_filaments_id_fk";--> statement-breakpoint
ALTER TABLE "file_filaments" DROP CONSTRAINT "file_filaments_file_id_filament_id_slot_pk";--> statement-breakpoint
-- Renumber slots per file so (file_id, slot) is unique
UPDATE "file_filaments" ff SET "slot" = r.n
FROM (SELECT ctid, row_number() OVER (PARTITION BY "file_id" ORDER BY "slot", "filament_id") AS n FROM "file_filaments") r
WHERE ff.ctid = r.ctid;--> statement-breakpoint
ALTER TABLE "file_filaments" DROP COLUMN "filament_id";--> statement-breakpoint
ALTER TABLE "file_filaments" ADD CONSTRAINT "file_filaments_file_id_slot_pk" PRIMARY KEY("file_id","slot");--> statement-breakpoint

ALTER TABLE "print_log_filaments" ADD COLUMN "slot" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "print_log_filaments" ADD COLUMN "type" text;--> statement-breakpoint
ALTER TABLE "print_log_filaments" ADD COLUMN "color_hex" text;--> statement-breakpoint
UPDATE "print_log_filaments" pf SET "type" = f."type", "color_hex" = f."color_hex" FROM "filaments" f WHERE f."id" = pf."filament_id";--> statement-breakpoint
UPDATE "print_log_filaments" pf SET "slot" = r.n
FROM (SELECT ctid, row_number() OVER (PARTITION BY "print_log_id" ORDER BY "filament_id") AS n FROM "print_log_filaments") r
WHERE pf.ctid = r.ctid;--> statement-breakpoint
ALTER TABLE "print_log_filaments" ALTER COLUMN "type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "print_log_filaments" DROP CONSTRAINT "print_log_filaments_filament_id_filaments_id_fk";--> statement-breakpoint
ALTER TABLE "print_log_filaments" DROP CONSTRAINT "print_log_filaments_print_log_id_filament_id_pk";--> statement-breakpoint
ALTER TABLE "print_log_filaments" DROP COLUMN "filament_id";--> statement-breakpoint
ALTER TABLE "print_log_filaments" ADD CONSTRAINT "print_log_filaments_print_log_id_slot_pk" PRIMARY KEY("print_log_id","slot");--> statement-breakpoint

-- 3. Projects no longer use other materials; the catalogue loses price, preset and stock.
DROP TABLE "project_materials";--> statement-breakpoint
ALTER TABLE "filaments" DROP COLUMN "price_per_kg";--> statement-breakpoint
ALTER TABLE "filaments" DROP COLUMN "bambu_preset_id";--> statement-breakpoint
ALTER TABLE "filaments" DROP COLUMN "stock_grams";--> statement-breakpoint

-- 4. No archive: archived projects are deleted (their folders are removed on startup).
DELETE FROM "projects" WHERE "archived_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" DROP COLUMN "archived_at";
