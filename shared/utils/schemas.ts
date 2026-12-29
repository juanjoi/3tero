import { z } from 'zod'
import { PRINT_RESULTS, PROJECT_STATUSES } from './domain'

const optionalText = z.string().trim().max(10_000).nullish().transform(v => (v ? v : null))
const optionalUrl = z.union([z.url().max(2000), z.literal('')]).nullish().transform(v => (v ? v : null))
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal #RRGGBB')

export const tagNamesSchema = z.array(z.string().trim().min(1).max(40)).max(30)

// Base fields without defaults, shared by create and update.
const projectFields = {
  title: z.string().trim().min(1, 'Obligatorio').max(200),
  description: optionalText,
  sourceUrl: optionalUrl,
  tags: tagNamesSchema,
}

export const projectCreateSchema = z.object({
  ...projectFields,
  status: z.enum(PROJECT_STATUSES).default('idea'),
  tags: projectFields.tags.default([]),
})
export type ProjectCreateInput = z.input<typeof projectCreateSchema>

/** PATCH semantics: keys that are not sent stay undefined (never defaulted or nulled). */
export const projectUpdateSchema = z.object({
  ...Object.fromEntries(Object.entries(projectFields).map(([k, v]) => [k, v.optional()])) as {
    [K in keyof typeof projectFields]: z.ZodOptional<(typeof projectFields)[K]>
  },
  coverImageId: z.uuid().nullable().optional(),
  finalFileId: z.uuid().nullable().optional(),
})

export const projectStatusSchema = z.object({ status: z.enum(PROJECT_STATUSES) })

const csv = <T extends z.ZodType>(item: T) =>
  z.preprocess(v => (typeof v === 'string' ? v.split(',').filter(Boolean) : v), z.array(item)).optional()

export const projectListQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  status: csv(z.enum(PROJECT_STATUSES)),
  tags: csv(z.string().trim().min(1)),
  source: z.enum(['manual', 'makerworld']).optional(),
})

export const filamentSchema = z.object({
  type: z.string().trim().min(1).max(40),
  brand: optionalText,
  colorName: z.string().trim().min(1).max(60),
  colorHex: hexColor,
})

/** €/kg of the priced filament types (settings). */
const pricePerKg = z.coerce.number().min(0).max(1000)
export const filamentPricesSchema = z.object({ PLA: pricePerKg, PETG: pricePerKg })

/** Filament used by a file or a print: type and colour as read from the 3MF (no link to the catalogue). */
const filamentUseSchema = z.object({
  type: z.string().trim().min(1).max(40),
  colorHex: hexColor.nullable().default(null),
  grams: z.coerce.number().min(0).max(100_000),
})

export const fileUpdateSchema = z.object({
  label: optionalText.optional(),
  notes: optionalText.optional(),
  estMinutes: z.coerce.number().int().min(0).max(100_000).nullable().optional(),
  final: z.boolean().optional(),
  filaments: z.array(filamentUseSchema).max(16).optional(),
})

export const printLogSchema = z.object({
  /** The 3MF printed (required: a print is always logged from one) */
  fileId: z.uuid(),
  printedAt: z.coerce.date().optional(),
  result: z.enum(PRINT_RESULTS),
  minutes: z.coerce.number().int().min(0).max(100_000).nullable().optional(),
  notes: optionalText.optional(),
  filaments: z.array(filamentUseSchema).max(16).default([]),
  /** Also move the project to "printed" */
  markPrinted: z.boolean().default(false),
  /** Also mark the printed file as the final iteration */
  markFinal: z.boolean().default(false),
  /** Logged from this print queue item: a successful print uses up one copy */
  queueItemId: z.uuid().optional(),
})
export type PrintLogInput = z.input<typeof printLogSchema>

/** Step 2 of an import: the reviewed draft. Images must come from the cached preview. */
export const importCommitSchema = z.object({
  importer: z.string().min(1).max(40),
  externalId: z.string().min(1).max(100),
  title: projectFields.title,
  description: optionalText,
  tags: tagNamesSchema.default([]),
  profileId: z.string().max(100).nullish(),
  images: z.array(z.url()).max(30).default([]),
})
export type ImportCommitInput = z.input<typeof importCommitSchema>

/** Saved home filters ("smart collections"): a name plus the URL query of the project list. */
export const savedFilterSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(40),
  query: z.object({
    q: z.string().max(200).optional(),
    status: z.enum(PROJECT_STATUSES).optional(),
    tags: z.string().max(500).optional(),
    source: z.enum(['manual', 'makerworld']).optional(),
  }),
})
export const savedFiltersSchema = z.array(savedFilterSchema).max(30)
export type SavedFilter = z.infer<typeof savedFilterSchema>

/** Print queue: add a project with one of its 3MF (defaults to the final / latest sliced one). */
export const queueAddSchema = z.object({
  projectId: z.uuid(),
  fileId: z.uuid().optional(),
  copies: z.coerce.number().int().min(1).max(99).default(1),
})
/** PATCH: only the keys sent change (no defaults). */
export const queueUpdateSchema = z.object({
  fileId: z.uuid().optional(),
  copies: z.coerce.number().int().min(1).max(99).optional(),
  notes: optionalText.optional(),
})
export const queueMoveSchema = z.object({ position: z.number().int().min(0).max(10_000) })
