import { sql } from 'drizzle-orm'
import {
  boolean, check, foreignKey, index, pgTable, primaryKey, smallint, text, unique, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import { creadoEn, fecha } from './comunes'
import { estadoCruce, estadoTorneo, modoJuego, tipoFase } from './enums'
import { tiposFicha } from './fichas'
import { jugadores } from './jugadores'

// `torneo_id` se repite en las tablas hijas a propósito: las llaves compuestas
// impiden mezclar equipos, grupos o jugadores de torneos distintos.

export const torneos = pgTable(
  'torneos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nombre: text('nombre').notNull(),
    modo: modoJuego('modo').notNull(),
    estado: estadoTorneo('estado').notNull().default('borrador'),
    fichasEntrada: smallint('fichas_entrada').notNull(),
    cupoMaximo: smallint('cupo_maximo'),
    inscripcionCierraEn: fecha('inscripcion_cierra_en'),
    empiezaEn: fecha('empieza_en'),
    creadoPor: uuid('creado_por').notNull().references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    index('torneos_estado_idx').on(t.estado, t.empiezaEn),
    check('torneos_valores_validos', sql`${t.fichasEntrada} >= 0 and ${t.cupoMaximo} >= 10`),
  ],
).enableRLS()

export const torneoPremios = pgTable(
  'torneo_premios',
  {
    torneoId: uuid('torneo_id').notNull().references(() => torneos.id, { onDelete: 'cascade' }),
    puesto: smallint('puesto').notNull(),
    fichasPorJugador: smallint('fichas_por_jugador').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.torneoId, t.puesto] }),
    check('torneo_premios_validos', sql`${t.puesto} > 0 and ${t.fichasPorJugador} > 0`),
  ],
).enableRLS()

export const torneoInscripciones = pgTable(
  'torneo_inscripciones',
  {
    torneoId: uuid('torneo_id').notNull().references(() => torneos.id),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    tipoFicha: text('tipo_ficha').notNull().references(() => tiposFicha.codigo),
    /** 1 = más fuerte. Vacío hasta que el admin arma los tiers. */
    tier: smallint('tier'),
    creadoEn: creadoEn(),
  },
  (t) => [
    primaryKey({ columns: [t.torneoId, t.jugadorId] }),
    index('torneo_inscripciones_jugador_idx').on(t.jugadorId),
    check('torneo_inscripciones_tier_valido', sql`${t.tier} between 1 and 5`),
  ],
).enableRLS()

export const equipos = pgTable(
  'equipos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    torneoId: uuid('torneo_id').notNull().references(() => torneos.id),
    nombre: text('nombre').notNull(),
    banderaUrl: text('bandera_url'),
    /** Resultado de la ruleta: quién elige primero. */
    ordenSorteo: smallint('orden_sorteo'),
  },
  (t) => [
    unique('equipos_id_torneo_unico').on(t.id, t.torneoId),
    unique('equipos_nombre_unico').on(t.torneoId, t.nombre),
    unique('equipos_sorteo_unico').on(t.torneoId, t.ordenSorteo),
  ],
).enableRLS()

/** La llave (torneo, jugador) garantiza un solo equipo por jugador en cada torneo. */
export const equipoJugadores = pgTable(
  'equipo_jugadores',
  {
    torneoId: uuid('torneo_id').notNull(),
    jugadorId: uuid('jugador_id').notNull(),
    equipoId: uuid('equipo_id').notNull(),
    esCapitan: boolean('es_capitan').notNull().default(false),
    /** Turno global del draft. El capitán no tiene. */
    ordenEleccion: smallint('orden_eleccion'),
  },
  (t) => [
    primaryKey({ columns: [t.torneoId, t.jugadorId] }),
    unique('equipo_jugadores_turno_unico').on(t.torneoId, t.ordenEleccion),
    uniqueIndex('equipo_jugadores_un_capitan').on(t.equipoId).where(sql`${t.esCapitan}`),
    index('equipo_jugadores_equipo_idx').on(t.equipoId),
    foreignKey({
      name: 'equipo_jugadores_inscripcion_fk',
      columns: [t.torneoId, t.jugadorId],
      foreignColumns: [torneoInscripciones.torneoId, torneoInscripciones.jugadorId],
    }),
    foreignKey({
      name: 'equipo_jugadores_equipo_fk',
      columns: [t.equipoId, t.torneoId],
      foreignColumns: [equipos.id, equipos.torneoId],
    }).onDelete('cascade'),
    check('equipo_jugadores_capitan_sin_turno', sql`not (${t.esCapitan} and ${t.ordenEleccion} is not null)`),
  ],
).enableRLS()

export const fases = pgTable(
  'fases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    torneoId: uuid('torneo_id').notNull().references(() => torneos.id),
    numero: smallint('numero').notNull(),
    tipo: tipoFase('tipo').notNull(),
  },
  (t) => [
    unique('fases_id_torneo_unico').on(t.id, t.torneoId),
    unique('fases_numero_unico').on(t.torneoId, t.numero),
  ],
).enableRLS()

export const grupos = pgTable(
  'grupos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    faseId: uuid('fase_id').notNull(),
    torneoId: uuid('torneo_id').notNull(),
    nombre: text('nombre').notNull(),
  },
  (t) => [
    unique('grupos_id_fase_torneo_unico').on(t.id, t.faseId, t.torneoId),
    unique('grupos_id_torneo_unico').on(t.id, t.torneoId),
    unique('grupos_nombre_unico').on(t.faseId, t.nombre),
    foreignKey({
      name: 'grupos_fase_fk',
      columns: [t.faseId, t.torneoId],
      foreignColumns: [fases.id, fases.torneoId],
    }).onDelete('cascade'),
  ],
).enableRLS()

export const grupoEquipos = pgTable(
  'grupo_equipos',
  {
    grupoId: uuid('grupo_id').notNull(),
    equipoId: uuid('equipo_id').notNull(),
    torneoId: uuid('torneo_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.grupoId, t.equipoId] }),
    foreignKey({
      name: 'grupo_equipos_grupo_fk',
      columns: [t.grupoId, t.torneoId],
      foreignColumns: [grupos.id, grupos.torneoId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'grupo_equipos_equipo_fk',
      columns: [t.equipoId, t.torneoId],
      foreignColumns: [equipos.id, equipos.torneoId],
    }).onDelete('cascade'),
  ],
).enableRLS()

/** Enfrentamiento entre dos equipos; sus partidas están en `partidas`. */
export const cruces = pgTable(
  'cruces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    torneoId: uuid('torneo_id').notNull(),
    faseId: uuid('fase_id').notNull(),
    grupoId: uuid('grupo_id'),
    ronda: smallint('ronda').notNull(),
    posicion: smallint('posicion').notNull(),
    /** Vacíos mientras no se conoce quién llega desde la ronda anterior. */
    equipoAId: uuid('equipo_a_id'),
    equipoBId: uuid('equipo_b_id'),
    mejorDe: smallint('mejor_de').notNull().default(1),
    estado: estadoCruce('estado').notNull().default('pendiente'),
  },
  (t) => [
    index('cruces_pendientes_idx').on(t.torneoId, t.estado),
    foreignKey({
      name: 'cruces_fase_fk',
      columns: [t.faseId, t.torneoId],
      foreignColumns: [fases.id, fases.torneoId],
    }),
    foreignKey({
      name: 'cruces_grupo_fk',
      columns: [t.grupoId, t.faseId, t.torneoId],
      foreignColumns: [grupos.id, grupos.faseId, grupos.torneoId],
    }),
    foreignKey({
      name: 'cruces_equipo_a_fk',
      columns: [t.equipoAId, t.torneoId],
      foreignColumns: [equipos.id, equipos.torneoId],
    }),
    foreignKey({
      name: 'cruces_equipo_b_fk',
      columns: [t.equipoBId, t.torneoId],
      foreignColumns: [equipos.id, equipos.torneoId],
    }),
    unique('cruces_posicion_unica').on(t.faseId, t.grupoId, t.ronda, t.posicion).nullsNotDistinct(),
    check('cruces_equipos_distintos', sql`${t.equipoAId} <> ${t.equipoBId}`),
    check('cruces_mejor_de_valido', sql`${t.mejorDe} in (1, 3, 5)`),
    check(
      'cruces_con_equipos_para_jugar',
      sql`${t.estado} = 'pendiente' or (${t.equipoAId} is not null and ${t.equipoBId} is not null)`,
    ),
  ],
).enableRLS()
