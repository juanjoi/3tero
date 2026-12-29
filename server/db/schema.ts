// Database schema — the single source of truth.
// After changing it: `npm run db:generate` and commit the new SQL migration (see ADR 0002).
import { sql } from 'drizzle-orm'
import {
  pgTable, pgEnum, uuid, text, integer, numeric, boolean, timestamp, jsonb, primaryKey, index, uniqueIndex, bigint, real,
} from 'drizzle-orm/pg-core'

export const projectStatus = pgEnum('project_status', ['idea', 'modeling', 'sliced', 'printed'])
export const projectSource = pgEnum('project_source', ['manual', 'makerworld'])
export const fileKind = pgEnum('file_kind', ['model', 'sliced'])
export const fileFormat = pgEnum('file_format', ['stl', '3mf', 'step'])
export const printResult = pgEnum('print_result', ['success', 'partial', 'failed'])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}

// ── Projects ────────────────────────────────────────────────────────────────

export const projects = pgTable('projects', {
  id: uuid().primaryKey().defaultRandom(),
  title: text().notNull(),
  description: text(),
  status: projectStatus().notNull().default('modeling'),
  source: projectSource().notNull().default('manual'),
  sourceUrl: text('source_url'),
  coverImageId: uuid('cover_image_id'),
  finalFileId: uuid('final_file_id'),
  ...timestamps,
}, t => [
  index('projects_status_idx').on(t.status),
  index('projects_title_trgm_idx').using('gin', sql`${t.title} gin_trgm_ops`),
])

export const projectImages = pgTable('project_images', {
  id: uuid().primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  path: text().notNull(),
  thumbPath: text('thumb_path'),
  size: bigint({ mode: 'number' }).notNull(),
  position: integer().notNull().default(0),
  caption: text(),
  createdAt: timestamps.createdAt,
}, t => [index('project_images_project_idx').on(t.projectId)])

/** Model file iterations (STL / STEP / 3MF). Parsed 3MF metadata lives in `parsed`. */
export const projectFiles = pgTable('project_files', {
  id: uuid().primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  kind: fileKind().notNull().default('model'),
  format: fileFormat().notNull(),
  path: text().notNull(),
  size: bigint({ mode: 'number' }).notNull(),
  sha256: text().notNull(),
  originalName: text('original_name').notNull(),
  label: text(),
  notes: text(),
  estMinutes: integer('est_minutes'),
  plates: integer(),
  printerModelId: text('printer_model_id'),
  bboxX: real('bbox_x'),
  bboxY: real('bbox_y'),
  bboxZ: real('bbox_z'),
  fitsPrinter: boolean('fits_printer'),
  thumbnailPath: text('thumbnail_path'),
  parsed: jsonb(),
  createdAt: timestamps.createdAt,
}, t => [index('project_files_project_idx').on(t.projectId)])

// ── Catalogue: what there is at home, not linked to projects ────────────────

export const filaments = pgTable('filaments', {
  id: uuid().primaryKey().defaultRandom(),
  type: text().notNull(), // PLA, PETG, TPU…
  brand: text(),
  colorName: text('color_name').notNull(),
  colorHex: text('color_hex').notNull(),
  ...timestamps,
})

/** Filaments a file uses, as read from the 3MF (or typed by hand): type, colour and grams. */
export const fileFilaments = pgTable('file_filaments', {
  fileId: uuid('file_id').notNull().references(() => projectFiles.id, { onDelete: 'cascade' }),
  slot: integer().notNull().default(1),
  type: text().notNull(),
  colorHex: text('color_hex'),
  grams: numeric({ precision: 8, scale: 2 }).notNull(),
}, t => [primaryKey({ columns: [t.fileId, t.slot] })])

// ── Tags ────────────────────────────────────────────────────────────────────

export const tags = pgTable('tags', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  color: text(),
}, t => [uniqueIndex('tags_name_uq').on(sql`lower(${t.name})`)])

export const projectTags = pgTable('project_tags', {
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  tagId: uuid('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
}, t => [primaryKey({ columns: [t.projectId, t.tagId] })])

// ── Prints ──────────────────────────────────────────────────────────────────

export const printLogs = pgTable('print_logs', {
  id: uuid().primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  /** The 3MF printed: a print is always logged from one, and goes with it when it is deleted */
  fileId: uuid('file_id').notNull().references(() => projectFiles.id, { onDelete: 'cascade' }),
  printedAt: timestamp('printed_at', { withTimezone: true }).notNull().defaultNow(),
  result: printResult().notNull(),
  minutes: integer(),
  notes: text(),
  createdAt: timestamps.createdAt,
}, t => [index('print_logs_project_idx').on(t.projectId)])

export const printLogFilaments = pgTable('print_log_filaments', {
  printLogId: uuid('print_log_id').notNull().references(() => printLogs.id, { onDelete: 'cascade' }),
  slot: integer().notNull().default(1),
  type: text().notNull(),
  colorHex: text('color_hex'),
  grams: numeric({ precision: 8, scale: 2 }).notNull(),
  /** Price per kg at the time of printing, so later price changes don't rewrite history */
  pricePerKg: numeric('price_per_kg', { precision: 8, scale: 2 }).notNull(),
}, t => [primaryKey({ columns: [t.printLogId, t.slot] })])

export const printLogImages = pgTable('print_log_images', {
  id: uuid().primaryKey().defaultRandom(),
  printLogId: uuid('print_log_id').notNull().references(() => printLogs.id, { onDelete: 'cascade' }),
  path: text().notNull(),
  thumbPath: text('thumb_path'),
  size: bigint({ mode: 'number' }).notNull(),
})

// ── Print queue ─────────────────────────────────────────────────────────────

/** Ordered list of what to print next: a project, the file (configuration) to print and how many copies. */
export const printQueue = pgTable('print_queue', {
  id: uuid().primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  /** The 3MF to print: only a 3MF can be queued, and its entries go with it when it is deleted */
  fileId: uuid('file_id').notNull().references(() => projectFiles.id, { onDelete: 'cascade' }),
  copies: integer().notNull().default(1),
  /** Order in the queue (0 = next). Rewritten on every move, so it has no gaps after a move. */
  position: integer().notNull(),
  notes: text(),
  createdAt: timestamps.createdAt,
}, t => [index('print_queue_position_idx').on(t.position)])

// ── History, sources, settings ──────────────────────────────────────────────

export const statusHistory = pgTable('status_history', {
  id: uuid().primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  fromStatus: projectStatus('from_status'),
  toStatus: projectStatus('to_status').notNull(),
  changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('status_history_project_idx').on(t.projectId)])

/** Raw payload of an import, kept so the mapping can be redone if the source format changes. */
export const projectSources = pgTable('project_sources', {
  projectId: uuid('project_id').primaryKey().references(() => projects.id, { onDelete: 'cascade' }),
  importer: text().notNull(),
  externalId: text('external_id').notNull(),
  url: text().notNull(),
  raw: jsonb().notNull(),
  /** Print profile chosen at import time (ImportedProfile): estimate until a real file is uploaded. */
  profile: jsonb(),
  importedAt: timestamp('imported_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('project_sources_external_idx').on(t.importer, t.externalId)])

export const settings = pgTable('settings', {
  key: text().primaryKey(),
  value: jsonb().notNull(),
})
