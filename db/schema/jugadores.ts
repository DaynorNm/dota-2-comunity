import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, primaryKey, smallint, text, unique, uuid } from 'drizzle-orm/pg-core'
import { authUsers } from 'drizzle-orm/supabase'
import { creadoEn, fecha } from './comunes'
import { estadoJugador, permiso } from './enums'

/** Catálogo: 1 Heraldo ... 8 Inmortal. */
export const medallas = pgTable('medallas', {
  codigo: smallint('codigo').primaryKey(),
  nombre: text('nombre').notNull().unique(),
}).enableRLS()

/** Catálogo: posiciones 1 a 5. */
export const rolesJuego = pgTable('roles_juego', {
  posicion: smallint('posicion').primaryKey(),
  nombre: text('nombre').notNull().unique(),
}).enableRLS()

/** Catálogo: usa el mismo id que Dota 2. */
export const heroes = pgTable('heroes', {
  id: smallint('id').primaryKey(),
  nombre: text('nombre').notNull().unique(),
  nombreInterno: text('nombre_interno').notNull().unique(),
}).enableRLS()

export const jugadores = pgTable(
  'jugadores',
  {
    id: uuid('id').primaryKey().references(() => authUsers.id, { onDelete: 'restrict' }),
    /** Texto y no número: JavaScript pierde precisión con 17 dígitos. */
    steamId64: text('steam_id64').notNull().unique(),
    nombre: text('nombre').notNull(),
    avatarUrl: text('avatar_url'),
    discordUsuario: text('discord_usuario'),
    medallaCodigo: smallint('medalla_codigo').references(() => medallas.codigo),
    estrellas: smallint('estrellas'),
    puestoRanking: integer('puesto_ranking'),
    estado: estadoJugador('estado').notNull().default('activo'),
    mayorEdadConfirmadaEn: fecha('mayor_edad_confirmada_en'),
    datosDotaActualizadosEn: fecha('datos_dota_actualizados_en'),
    creadoEn: creadoEn(),
  },
  (t) => [
    check('jugadores_steam_id64_valido', sql`${t.steamId64} ~ '^7656[0-9]{13}$'`),
    check('jugadores_estrellas_validas', sql`${t.estrellas} between 0 and 5`),
    check('jugadores_discord_valido', sql`char_length(${t.discordUsuario}) between 2 and 40`),
    index('jugadores_medalla_idx').on(t.medallaCodigo),
  ],
).enableRLS()

export const jugadorRoles = pgTable(
  'jugador_roles',
  {
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id, { onDelete: 'cascade' }),
    posicion: smallint('posicion').notNull().references(() => rolesJuego.posicion),
    prioridad: smallint('prioridad').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.jugadorId, t.posicion] }),
    unique('jugador_roles_prioridad_unica').on(t.jugadorId, t.prioridad),
    check('jugador_roles_prioridad_valida', sql`${t.prioridad} between 1 and 5`),
  ],
).enableRLS()

export const jugadorHeroes = pgTable(
  'jugador_heroes',
  {
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id, { onDelete: 'cascade' }),
    heroeId: smallint('heroe_id').notNull().references(() => heroes.id),
    partidas: integer('partidas').notNull(),
    victorias: integer('victorias').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.jugadorId, t.heroeId] }),
    check('jugador_heroes_valido', sql`${t.victorias} >= 0 and ${t.partidas} >= ${t.victorias}`),
  ],
).enableRLS()

/** Quien no tiene filas aquí es un jugador normal. */
export const jugadorPermisos = pgTable(
  'jugador_permisos',
  {
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    permiso: permiso('permiso').notNull(),
    otorgadoPor: uuid('otorgado_por').references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [primaryKey({ columns: [t.jugadorId, t.permiso] })],
).enableRLS()
