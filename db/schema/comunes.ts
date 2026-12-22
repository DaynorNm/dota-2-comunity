import { timestamp } from 'drizzle-orm/pg-core'

export const fecha = (nombre: string) => timestamp(nombre, { withTimezone: true })
export const creadoEn = () => fecha('creado_en').notNull().defaultNow()
