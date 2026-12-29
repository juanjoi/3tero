import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  const body = await readValidatedBody(event, printLogSchema.parse)
  const db = useDb()
  const project = await getProjectOr404(db, id)

  await assertPrintFile(db, id, body.fileId)

  // Snapshot the current price of each filament (history must not change with later prices)
  const prices = await getFilamentPrices()
  const used = body.filaments.filter(f => f.grams > 0)

  const printId = await db.transaction(async (tx) => {
    const [log] = await tx.insert(schema.printLogs).values({
      projectId: id,
      fileId: body.fileId,
      printedAt: body.printedAt ?? new Date(),
      result: body.result,
      minutes: body.minutes ?? null,
      notes: body.notes ?? null,
    }).returning({ id: schema.printLogs.id })
    if (used.length) {
      await tx.insert(schema.printLogFilaments).values(used.map((f, i) => ({
        printLogId: log!.id, slot: i + 1, type: f.type, colorHex: f.colorHex, grams: String(f.grams),
        pricePerKg: String(pricePerKgFor(f.type, prices)),
      })))
    }
    const patch: Partial<typeof schema.projects.$inferInsert> = { updatedAt: new Date() }
    if (body.markFinal) patch.finalFileId = body.fileId
    if (body.markPrinted && project.status !== 'printed') {
      patch.status = 'printed'
      await recordStatus(tx, id, project.status, 'printed')
    }
    await tx.update(schema.projects).set(patch).where(eq(schema.projects.id, id))
    if (body.queueItemId) await consumeQueueItem(tx, body.queueItemId, id, body.result)
    return log!.id
  })

  setResponseStatus(event, 201)
  setResponseHeader(event, 'x-print-id', printId)
  return getProjectDetail(db, id)
})
