import { describe, expect, it } from 'vitest'
import { projectCreateSchema, projectListQuerySchema, queueAddSchema, queueMoveSchema, queueUpdateSchema } from '../shared/utils/schemas'

describe('projectCreateSchema', () => {
  it('applies defaults and accepts missing optional fields', () => {
    const out = projectCreateSchema.parse({ title: '  Soporte  ' })
    expect(out).toMatchObject({ title: 'Soporte', status: 'idea', tags: [], sourceUrl: null })
  })

  it('normalises empty strings to null', () => {
    const out = projectCreateSchema.parse({ title: 'x', sourceUrl: '', description: '' })
    expect(out.sourceUrl).toBeNull()
    expect(out.description).toBeNull()
  })

  it('rejects an empty title and invalid urls', () => {
    expect(projectCreateSchema.safeParse({ title: ' ' }).success).toBe(false)
    expect(projectCreateSchema.safeParse({ title: 'x', sourceUrl: 'not a url' }).success).toBe(false)
  })
})

describe('projectListQuerySchema', () => {
  it('parses comma separated filters', () => {
    const out = projectListQuerySchema.parse({ status: 'modeling,sliced', tags: 'taller' })
    expect(out).toEqual({ status: ['modeling', 'sliced'], tags: ['taller'] })
  })

  it('rejects unknown statuses', () => {
    expect(projectListQuerySchema.safeParse({ status: 'done' }).success).toBe(false)
  })
})

describe('partial updates', () => {
  it('fileUpdateSchema leaves missing fields undefined (does not null them)', async () => {
    const { fileUpdateSchema } = await import('../shared/utils/schemas')
    const out = fileUpdateSchema.parse({ final: true })
    expect(out).toEqual({ final: true })
  })

  it('projectUpdateSchema leaves missing fields undefined', async () => {
    const { projectUpdateSchema } = await import('../shared/utils/schemas')
    const out = projectUpdateSchema.parse({ title: 'Otro' })
    expect(out).toEqual({ title: 'Otro' })
  })
})

describe('print queue schemas', () => {
  const id = '3f2c1e0a-1b2c-4d5e-8f90-123456789abc'

  it('adds one copy by default and leaves the file to the server', () => {
    expect(queueAddSchema.parse({ projectId: id })).toEqual({ projectId: id, copies: 1 })
    expect(queueAddSchema.parse({ projectId: id, fileId: id, copies: '3' })).toEqual({ projectId: id, fileId: id, copies: 3 })
  })

  it('PATCH changes only the keys sent', () => {
    expect(queueUpdateSchema.parse({ copies: 2 })).toEqual({ copies: 2 })
    expect(queueUpdateSchema.parse({ fileId: id })).toEqual({ fileId: id })
  })

  it('rejects silly copies and positions', () => {
    expect(() => queueAddSchema.parse({ projectId: id, copies: 0 })).toThrow()
    expect(() => queueAddSchema.parse({ projectId: id, fileId: null })).toThrow()
    expect(() => queueUpdateSchema.parse({ fileId: null })).toThrow()
    expect(() => queueUpdateSchema.parse({ copies: 100 })).toThrow()
    expect(() => queueMoveSchema.parse({ position: -1 })).toThrow()
  })
})

describe('filament schemas', () => {
  it('file filaments carry type, colour and grams', async () => {
    const { fileUpdateSchema } = await import('../shared/utils/schemas')
    expect(fileUpdateSchema.parse({ filaments: [{ type: 'PETG', grams: '12.5' }] }).filaments)
      .toEqual([{ type: 'PETG', colorHex: null, grams: 12.5 }])
    expect(() => fileUpdateSchema.parse({ filaments: [{ type: '', grams: 1 }] })).toThrow()
  })

  it('prices need PLA and PETG', async () => {
    const { filamentPricesSchema } = await import('../shared/utils/schemas')
    expect(filamentPricesSchema.parse({ PLA: '19.5', PETG: 22 })).toEqual({ PLA: 19.5, PETG: 22 })
    expect(() => filamentPricesSchema.parse({ PLA: 20 })).toThrow()
    expect(() => filamentPricesSchema.parse({ PLA: -1, PETG: 20 })).toThrow()
  })
})
