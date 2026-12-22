import { sql } from 'drizzle-orm'
import {
  bigint, boolean, check, index, integer, pgTable, primaryKey, smallint, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import { creadoEn, fecha } from './comunes'
import { bando } from './enums'
import { heroes, jugadores, rolesJuego } from './jugadores'
import { salas } from './salas'
import { cruces, equipos } from './torneos'

/** Una partida de Dota 2, venga de una sala o de un cruce de torneo. */
export const partidas = pgTable(
  'partidas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    salaId: uuid('sala_id').unique().references(() => salas.id),
    cruceId: uuid('cruce_id').references(() => cruces.id),
    /** Número dentro del cruce (al mejor de 3: 1, 2, 3). */
    numero: smallint('numero').notNull().default(1),
    equipoRadiantId: uuid('equipo_radiant_id').references(() => equipos.id),
    dotaMatchId: bigint('dota_match_id', { mode: 'number' }).unique(),
    ganador: bando('ganador'),
    /** Marcador oficial. No siempre es la suma de kills de los jugadores. */
    killsRadiant: smallint('kills_radiant'),
    killsDire: smallint('kills_dire'),
    duracionSegundos: integer('duracion_segundos'),
    finalizadaEn: fecha('finalizada_en'),
    registradaPor: uuid('registrada_por').references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    uniqueIndex('partidas_cruce_numero_unico').on(t.cruceId, t.numero),
    check('partidas_un_solo_origen', sql`num_nonnulls(${t.salaId}, ${t.cruceId}) = 1`),
    check('partidas_equipo_solo_torneo', sql`(${t.cruceId} is null) = (${t.equipoRadiantId} is null)`),
    check(
      'partidas_resultado_completo',
      sql`(${t.ganador} is null) = (${t.finalizadaEn} is null) and (${t.ganador} is null) = (${t.registradaPor} is null)`,
    ),
    // En torneo se necesitan para el desempate.
    check(
      'partidas_torneo_con_marcador',
      sql`${t.cruceId} is null or ${t.ganador} is null or num_nulls(${t.killsRadiant}, ${t.killsDire}, ${t.duracionSegundos}) = 0`,
    ),
    check(
      'partidas_valores_validos',
      sql`${t.numero} between 1 and 5 and ${t.killsRadiant} >= 0 and ${t.killsDire} >= 0 and ${t.duracionSegundos} > 0`,
    ),
  ],
).enableRLS()

export const partidaJugadores = pgTable(
  'partida_jugadores',
  {
    partidaId: uuid('partida_id').notNull().references(() => partidas.id, { onDelete: 'cascade' }),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    bando: bando('bando').notNull(),
    esCapitan: boolean('es_capitan').notNull().default(false),
    posicion: smallint('posicion').references(() => rolesJuego.posicion),
    heroeId: smallint('heroe_id').references(() => heroes.id),
    kills: smallint('kills'),
    muertes: smallint('muertes'),
    asistencias: smallint('asistencias'),
  },
  (t) => [
    primaryKey({ columns: [t.partidaId, t.jugadorId] }),
    index('partida_jugadores_jugador_idx').on(t.jugadorId),
    uniqueIndex('partida_jugadores_un_capitan').on(t.partidaId, t.bando).where(sql`${t.esCapitan}`),
    uniqueIndex('partida_jugadores_heroe_unico').on(t.partidaId, t.heroeId),
  ],
).enableRLS()
