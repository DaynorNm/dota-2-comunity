import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

/** PostgreSQL en memoria con lo mínimo que Supabase ya trae: roles y esquema auth. */
export async function crearBase() {
  const pg = new PGlite()
  await pg.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, service_role;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  `)
  await migrate(drizzle(pg), { migrationsFolder: 'db/migrations' })
  return pg
}

let n = 0
export async function crearJugador(pg: PGlite, permisos: string[] = []) {
  n += 1
  const id = crypto.randomUUID()
  await pg.query('insert into auth.users values ($1)', [id])
  await pg.query('insert into jugadores (id, steam_id64, nombre) values ($1, $2, $3)', [
    id, `7656${String(n).padStart(13, '0')}`, `Jugador ${n}`,
  ])
  for (const p of permisos)
    await pg.query('insert into jugador_permisos (jugador_id, permiso) values ($1, $2::permiso)', [id, p])
  return id
}

/** Ejecuta como lo haría el navegador de ese jugador. */
export async function como<T>(pg: PGlite, id: string, consulta: string, valores: unknown[] = []) {
  return pg.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [id])
    await tx.exec('set local role authenticated')
    return (await tx.query<T>(consulta, valores)).rows
  })
}
