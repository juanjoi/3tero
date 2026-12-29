import { eq } from 'drizzle-orm'

// Deletes the project with everything it has (files, photos, prints, queue entries). There is no archive.
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const db = useDb()
  await getProjectOr404(db, id)
  await db.delete(schema.projects).where(eq(schema.projects.id, id))
  await removeProjectDir(id)
  return { deleted: true }
})
