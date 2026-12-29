import { eq } from 'drizzle-orm'

/** Deletes a filament of the list. Nothing else points to it. */
export async function deleteCatalogueItem(table: typeof schema.filaments, id: string) {
  const rows = await useDb().delete(table).where(eq(table.id, id)).returning({ id: table.id })
  if (!rows.length) throw createError({ statusCode: 404, statusMessage: 'No encontrado' })
  return { deleted: true }
}
