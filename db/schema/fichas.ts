import { sql } from 'drizzle-orm'
import { boolean, check, pgTable, smallint, text } from 'drizzle-orm/pg-core'

/** Una ficha nueva (caucaque, mutante...) es una fila más, no un cambio de código. */
export const tiposFicha = pgTable(
  'tipos_ficha',
  {
    codigo: text('codigo').primaryKey(),
    nombre: text('nombre').notNull().unique(),
    descripcion: text('descripcion').notNull(),
    retirable: boolean('retirable').notNull(),
    /** Fichas adicionales que paga al ganar una sala. Regla fija, sin azar. */
    premioExtra: smallint('premio_extra').notNull().default(0),
    activo: boolean('activo').notNull().default(true),
  },
  (t) => [check('tipos_ficha_premio_extra_valido', sql`${t.premioExtra} >= 0`)],
).enableRLS()
