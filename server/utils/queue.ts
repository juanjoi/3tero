// Print queue: ordered list of what to print next (project + file to print + copies).
// Items enter by hand (project page) and leave when a successful print is logged from them.
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

type Db = NodePgDatabase<typeof schema>
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

const { printQueue, projects, projectFiles, projectImages, fileFilaments } = schema

/** 3MF queued by default: the final one, else the latest sliced one, else the latest 3MF (none: 400). */
export async function defaultQueueFile(db: Db | Tx, projectId: string, finalFileId: string | null) {
  const files = await db.select({ id: projectFiles.id, kind: projectFiles.kind }).from(projectFiles)
    .where(and(eq(projectFiles.projectId, projectId), eq(projectFiles.format, '3mf'))).orderBy(desc(projectFiles.createdAt))
  const file = files.find(f => f.id === finalFileId) ?? files.find(f => f.kind === 'sliced') ?? files[0]
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Sube antes un 3MF del proyecto' })
  return file.id
}

/** Rejects a file that is not a 3MF of the project: prints and the queue only take those. */
export async function assertPrintFile(db: Db | Tx, projectId: string, fileId: string) {
  const [file] = await db.select({ id: projectFiles.id }).from(projectFiles)
    .where(and(eq(projectFiles.id, fileId), eq(projectFiles.projectId, projectId), eq(projectFiles.format, '3mf')))
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Ese 3MF no es de este proyecto' })
}

/** Appends a project to the end of the queue. */
export async function addToQueue(tx: Tx, item: { projectId: string, fileId: string, copies: number }) {
  const [last] = await tx.select({ max: sql<number | null>`max(${printQueue.position})` }).from(printQueue)
  const [row] = await tx.insert(printQueue)
    .values({ ...item, position: (last?.max ?? -1) + 1 })
    .returning({ id: printQueue.id })
  return row!.id
}

/** Moves an item to `to` (0 = first) and renumbers the queue without gaps. */
export async function moveQueueItem(tx: Tx, id: string, to: number) {
  const ids = (await tx.select({ id: printQueue.id }).from(printQueue)
    .orderBy(asc(printQueue.position), asc(printQueue.createdAt))).map(r => r.id)
  const from = ids.indexOf(id)
  if (from === -1) throw createError({ statusCode: 404, statusMessage: 'No está en la cola' })
  ids.splice(from, 1)
  ids.splice(Math.max(0, Math.min(to, ids.length)), 0, id)
  for (const [position, itemId] of ids.entries()) {
    await tx.update(printQueue).set({ position }).where(eq(printQueue.id, itemId))
  }
}

/**
 * A print logged from a queue item: a successful one uses up a copy (the item leaves the queue with
 * the last one); failed and partial prints leave it as it is, to try again.
 */
export async function consumeQueueItem(tx: Tx, itemId: string, projectId: string, result: PrintResult) {
  if (result !== 'success') return
  const [item] = await tx.select().from(printQueue)
    .where(and(eq(printQueue.id, itemId), eq(printQueue.projectId, projectId)))
  if (!item) return // already removed: logging the print still counts
  if (item.copies > 1) await tx.update(printQueue).set({ copies: item.copies - 1 }).where(eq(printQueue.id, itemId))
  else await tx.delete(printQueue).where(eq(printQueue.id, itemId))
}

/** How many queue entries a project has (shown on its page). */
export async function countQueued(db: Db, projectId: string) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(printQueue).where(eq(printQueue.projectId, projectId))
  return row?.n ?? 0
}

/** The whole queue in order, with what is needed to print each item and the totals. */
export async function getQueue(db: Db) {
  const rows = await db.select({
    id: printQueue.id,
    position: printQueue.position,
    copies: printQueue.copies,
    notes: printQueue.notes,
    fileId: printQueue.fileId,
    projectId: projects.id,
    title: projects.title,
    status: projects.status,
    coverThumb: projectImages.thumbPath,
  }).from(printQueue)
    .innerJoin(projects, eq(projects.id, printQueue.projectId))
    .leftJoin(projectImages, eq(projectImages.id, projects.coverImageId))
    .orderBy(asc(printQueue.position), asc(printQueue.createdAt))

  const projectIds = [...new Set(rows.map(r => r.projectId))]
  // Only the 3MF of each project: those are what can be printed (and switched to)
  const [files, fils] = projectIds.length
    ? await Promise.all([
        db.select({
          id: projectFiles.id, projectId: projectFiles.projectId, label: projectFiles.label, originalName: projectFiles.originalName,
          kind: projectFiles.kind, estMinutes: projectFiles.estMinutes, plates: projectFiles.plates, fitsPrinter: projectFiles.fitsPrinter,
        }).from(projectFiles)
          .where(and(inArray(projectFiles.projectId, projectIds), eq(projectFiles.format, '3mf')))
          .orderBy(desc(projectFiles.createdAt)),
        db.select({
          fileId: fileFilaments.fileId, grams: fileFilaments.grams, type: fileFilaments.type, colorHex: fileFilaments.colorHex,
        }).from(fileFilaments)
          .innerJoin(projectFiles, eq(projectFiles.id, fileFilaments.fileId))
          .where(inArray(projectFiles.projectId, projectIds))
          .orderBy(asc(fileFilaments.slot)),
      ])
    : [[], []]

  const prices = await getFilamentPrices()
  const items = rows.flatMap((r) => {
    const projectFilesList = files.filter(f => f.projectId === r.projectId)
    const file = projectFilesList.find(f => f.id === r.fileId)
    if (!file) return [] // the queue only holds 3MF; nothing else to show
    const used = fils.filter(f => f.fileId === file.id)
    return [{
      id: r.id,
      position: r.position,
      copies: r.copies,
      notes: r.notes,
      project: {
        id: r.projectId, title: r.title, status: r.status,
        coverUrl: r.coverThumb ? `/media/${r.coverThumb}` : null,
      },
      fileId: file.id,
      /** 3MF of the project the item can switch to. */
      files: projectFilesList.map(f => ({ id: f.id, name: f.label ?? f.originalName, sliced: f.kind === 'sliced' })),
      config: {
        name: file.label ?? file.originalName,
        sliced: file.kind === 'sliced',
        fitsPrinter: file.fitsPrinter,
        plates: file.plates,
        minutes: file.estMinutes,
        grams: Math.round(used.reduce((s, f) => s + Number(f.grams), 0) * 100) / 100 || null,
        cost: used.length ? typedFilamentCost(used, prices) : null,
        filaments: used.map(f => ({ type: f.type, colorHex: f.colorHex, grams: Number(f.grams) })),
        downloadUrl: `/api/projects/${r.projectId}/files/${file.id}/download`,
      },
    }]
  })

  const per = (pick: (i: typeof items[number]) => number | null | undefined) =>
    items.reduce((s, i) => s + (pick(i) ?? 0) * i.copies, 0)
  return {
    items,
    totals: {
      copies: items.reduce((s, i) => s + i.copies, 0),
      minutes: per(i => i.config.minutes),
      grams: Math.round(per(i => i.config.grams)),
      cost: Math.round(per(i => i.config.cost) * 100) / 100,
      /** Items whose time is unknown, so the totals fall short. */
      unknown: items.filter(i => !i.config.minutes).length,
    },
  }
}

export type PrintQueue = Awaited<ReturnType<typeof getQueue>>
