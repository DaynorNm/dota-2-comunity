import { sql } from 'drizzle-orm'
import { check, foreignKey, index, pgTable, primaryKey, smallint, text, unique, uuid } from 'drizzle-orm/pg-core'
import { creadoEn } from './comunes'
import { estadoSala, metodoCapitanes, modoJuego } from './enums'
import { tiposFicha } from './fichas'
import { jugadores } from './jugadores'

export const salas = pgTable(
  'salas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nombre: text('nombre').notNull(),
    modo: modoJuego('modo').notNull(),
    metodoCapitanes: metodoCapitanes('metodo_capitanes').notNull(),
    estado: estadoSala('estado').notNull().default('abierta'),
    /** Reglas de esta sala: quedan fijas aunque luego cambie la configuración. */
    fichasEntrada: smallint('fichas_entrada').notNull(),
    fichasPorGanador: smallint('fichas_por_ganador').notNull(),
    creadoPor: uuid('creado_por').notNull().references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    index('salas_estado_idx').on(t.estado, t.creadoEn),
    // 5 ganadores no pueden cobrar más de lo que ponen 10 jugadores.
    check(
      'salas_premio_cubierto',
      sql`${t.fichasEntrada} >= 0 and ${t.fichasPorGanador} >= 0 and ${t.fichasPorGanador} <= ${t.fichasEntrada} * 2`,
    ),
  ],
).enableRLS()

export const salaInscripciones = pgTable(
  'sala_inscripciones',
  {
    salaId: uuid('sala_id').notNull().references(() => salas.id),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    tipoFicha: text('tipo_ficha').notNull().references(() => tiposFicha.codigo),
    creadoEn: creadoEn(),
  },
  (t) => [
    primaryKey({ columns: [t.salaId, t.jugadorId] }),
    index('sala_inscripciones_jugador_idx').on(t.jugadorId),
  ],
).enableRLS()

/** Cada inscrito vota hasta por dos capitanes, ambos inscritos en la misma sala. */
export const votosCapitan = pgTable(
  'votos_capitan',
  {
    salaId: uuid('sala_id').notNull(),
    votanteId: uuid('votante_id').notNull(),
    opcion: smallint('opcion').notNull(),
    candidatoId: uuid('candidato_id').notNull(),
    creadoEn: creadoEn(),
  },
  (t) => [
    primaryKey({ columns: [t.salaId, t.votanteId, t.opcion] }),
    unique('votos_capitan_sin_repetir').on(t.salaId, t.votanteId, t.candidatoId),
    foreignKey({
      name: 'votos_capitan_votante_fk',
      columns: [t.salaId, t.votanteId],
      foreignColumns: [salaInscripciones.salaId, salaInscripciones.jugadorId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'votos_capitan_candidato_fk',
      columns: [t.salaId, t.candidatoId],
      foreignColumns: [salaInscripciones.salaId, salaInscripciones.jugadorId],
    }).onDelete('cascade'),
    check('votos_capitan_opcion_valida', sql`${t.opcion} in (1, 2)`),
  ],
).enableRLS()
