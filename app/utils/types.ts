// API response types, inferred from the server routes (serialized: dates are strings).
import type { InternalApi } from 'nitropack/types'

export type ProjectDetail = InternalApi['/api/projects/:id']['get']
export type ProjectFile = ProjectDetail['files'][number]
export type ProjectImage = ProjectDetail['images'][number]
export type ProjectListItem = InternalApi['/api/projects']['get'][number]
export type Filament = InternalApi['/api/filaments']['get'][number]
/** Filament used by a file or a print, as edited in the forms. */
export type FilamentLine = { type: string, colorHex: string | null, grams: number }
export type TagWithCount = { id: string, name: string, color: string | null, count: number }
export type ImportPreview = InternalApi['/api/import/preview']['post']
export type ImportDraft = ImportPreview['draft']
export type ImportProfile = ImportDraft['profiles'][number]
export type PrintQueueData = InternalApi['/api/queue']['get']
export type PrintQueueItem = PrintQueueData['items'][number]
