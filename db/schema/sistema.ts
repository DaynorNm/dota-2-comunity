import { sql } from 'drizzle-orm'
import { bigint, check, index, integer, jsonb, pgTable, smallint, text, uuid } from 'drizzle-orm/pg-core'
import { creadoEn } from './comunes'

/** Una sola fila con las reglas que el dueño puede cambiar. */
export const configuracion = pgTable(
  'configuracion',
  {
    id: smallint('id').primaryKey().default(1),
    valorRetiroCentavos: integer('valor_retiro_centavos').notNull(),
    retiroMinimoFichas: smallint('retiro_minimo_fichas').notNull(),
    fichasDobleAprobacion: smallint('fichas_doble_aprobacion').notNull(),
    victoriasRacha: smallint('victorias_racha').notNull(),
  },
  (t) => [
    check('configuracion_una_fila', sql`${t.id} = 1`),
    check(
      'configuracion_valores_validos',
      sql`${t.valorRetiroCentavos} > 0 and ${t.retiroMinimoFichas} > 0 and ${t.fichasDobleAprobacion} > 0 and ${t.victoriasRacha} > 1`,
    ),
  ],
).enableRLS()

/** La llenan los triggers. Sin llave foránea: debe sobrevivir a lo que registra. */
export const auditoria = pgTable(
  'auditoria',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    actorId: uuid('actor_id'),
    tabla: text('tabla').notNull(),
    operacion: text('operacion').notNull(),
    antes: jsonb('antes'),
    despues: jsonb('despues'),
    creadoEn: creadoEn(),
  },
  (t) => [index('auditoria_tabla_idx').on(t.tabla, t.creadoEn)],
).enableRLS()
