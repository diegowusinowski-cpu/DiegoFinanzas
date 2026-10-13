// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { databaseUrl } from '../api/dwf.ts'

describe('databaseUrl', () => {
  it('usa los nombres estándar', () => {
    expect(databaseUrl({ DATABASE_URL: 'postgres://a' })).toBe('postgres://a')
    expect(databaseUrl({ POSTGRES_URL: 'postgres://b' })).toBe('postgres://b')
  })

  it('acepta las variables con prefijo que crea la integración de Neon', () => {
    expect(databaseUrl({ diegofinanzazpro_DATABASE_URL: 'postgres://c', diegofinanzazpro_POSTGRES_URL: 'postgres://d' })).toBe('postgres://c')
    expect(databaseUrl({ diegofinanzazpro_POSTGRES_URL: 'postgres://d', diegofinanzazpro_POSTGRES_URL_NO_SSL: 'postgres://e' })).toBe('postgres://d')
  })

  it('el nombre estándar tiene prioridad y se ignoran valores que no son de Postgres', () => {
    expect(databaseUrl({ x_DATABASE_URL: 'postgres://x', DATABASE_URL: 'postgres://std' })).toBe('postgres://std')
    expect(databaseUrl({ x_DATABASE_URL: 'otra-cosa' })).toBeUndefined()
    expect(databaseUrl({})).toBeUndefined()
  })
})
