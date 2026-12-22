import { sql } from 'drizzle-orm'
import {
  bigint, boolean, check, index, integer, pgTable, primaryKey, smallint, text, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import { creadoEn, fecha } from './comunes'
import { conceptoMovimiento, estadoRecarga, estadoRetiro } from './enums'
import { tiposFicha } from './fichas'
import { jugadores } from './jugadores'
import { salas } from './salas'
import { torneos } from './torneos'

/** Para cambiar precio o contenido se desactiva el paquete y se crea otro. */
export const paquetesRecarga = pgTable(
  'paquetes_recarga',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nombre: text('nombre').notNull().unique(),
    precioCentavos: integer('precio_centavos').notNull(),
    activo: boolean('activo').notNull().default(true),
    creadoEn: creadoEn(),
  },
  (t) => [check('paquetes_recarga_precio_valido', sql`${t.precioCentavos} > 0`)],
).enableRLS()

export const paqueteFichas = pgTable(
  'paquete_fichas',
  {
    paqueteId: uuid('paquete_id').notNull().references(() => paquetesRecarga.id, { onDelete: 'cascade' }),
    tipoFicha: text('tipo_ficha').notNull().references(() => tiposFicha.codigo),
    cantidad: smallint('cantidad').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.paqueteId, t.tipoFicha] }),
    check('paquete_fichas_cantidad_valida', sql`${t.cantidad} > 0`),
  ],
).enableRLS()

export const recargas = pgTable(
  'recargas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    paqueteId: uuid('paquete_id').notNull().references(() => paquetesRecarga.id),
    cantidad: smallint('cantidad').notNull().default(1),
    /** Lo que se cobró ese día, aunque después cambie el precio. */
    montoCentavos: integer('monto_centavos').notNull(),
    numeroOperacion: text('numero_operacion').notNull(),
    comprobanteRuta: text('comprobante_ruta').notNull(),
    estado: estadoRecarga('estado').notNull().default('pendiente'),
    revisadoPor: uuid('revisado_por').references(() => jugadores.id),
    revisadoEn: fecha('revisado_en'),
    motivoRechazo: text('motivo_rechazo'),
    creadoEn: creadoEn(),
  },
  (t) => [
    // Un rechazo por error no debe impedir volver a enviar el mismo comprobante.
    uniqueIndex('recargas_operacion_unica').on(t.numeroOperacion).where(sql`${t.estado} <> 'rechazada'`),
    index('recargas_jugador_idx').on(t.jugadorId, t.creadoEn),
    index('recargas_pendientes_idx').on(t.creadoEn).where(sql`${t.estado} = 'pendiente'`),
    check('recargas_montos_validos', sql`${t.cantidad} > 0 and ${t.montoCentavos} > 0`),
    check(
      'recargas_revision_completa',
      sql`(${t.estado} = 'pendiente') = (${t.revisadoPor} is null) and (${t.revisadoPor} is null) = (${t.revisadoEn} is null)`,
    ),
    check('recargas_no_autoaprobada', sql`${t.revisadoPor} <> ${t.jugadorId}`),
    check('recargas_rechazo_con_motivo', sql`${t.estado} <> 'rechazada' or ${t.motivoRechazo} is not null`),
  ],
).enableRLS()

export const retiros = pgTable(
  'retiros',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    fichas: smallint('fichas').notNull(),
    /** Valor de la ficha ese día (hoy 900 = 9 Bs). El total es fichas x valor. */
    valorFichaCentavos: integer('valor_ficha_centavos').notNull(),
    qrCobroRuta: text('qr_cobro_ruta').notNull(),
    estado: estadoRetiro('estado').notNull().default('solicitado'),
    pagadoPor: uuid('pagado_por').references(() => jugadores.id),
    pagadoEn: fecha('pagado_en'),
    motivoRechazo: text('motivo_rechazo'),
    creadoEn: creadoEn(),
  },
  (t) => [
    index('retiros_jugador_idx').on(t.jugadorId, t.creadoEn),
    index('retiros_abiertos_idx').on(t.creadoEn).where(sql`${t.estado} in ('solicitado', 'aprobado')`),
    check('retiros_montos_validos', sql`${t.fichas} > 0 and ${t.valorFichaCentavos} > 0`),
    check(
      'retiros_pago_completo',
      sql`(${t.estado} = 'pagado') = (${t.pagadoPor} is not null) and (${t.pagadoPor} is null) = (${t.pagadoEn} is null)`,
    ),
    check('retiros_no_autopagado', sql`${t.pagadoPor} <> ${t.jugadorId}`),
    check('retiros_rechazo_con_motivo', sql`${t.estado} <> 'rechazado' or ${t.motivoRechazo} is not null`),
  ],
).enableRLS()

/** Una fila por aprobador: así un monto alto puede exigir dos personas. */
export const retiroAprobaciones = pgTable(
  'retiro_aprobaciones',
  {
    retiroId: uuid('retiro_id').notNull().references(() => retiros.id),
    aprobadorId: uuid('aprobador_id').notNull().references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [primaryKey({ columns: [t.retiroId, t.aprobadorId] })],
).enableRLS()

/** Libro de fichas. Solo se agregan filas; el saldo es la suma (vista `saldos`). */
export const movimientosFicha = pgTable(
  'movimientos_ficha',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    jugadorId: uuid('jugador_id').notNull().references(() => jugadores.id),
    tipoFicha: text('tipo_ficha').notNull().references(() => tiposFicha.codigo),
    /** Positivo entra, negativo sale. */
    cantidad: integer('cantidad').notNull(),
    concepto: conceptoMovimiento('concepto').notNull(),
    recargaId: uuid('recarga_id').references(() => recargas.id),
    retiroId: uuid('retiro_id').references(() => retiros.id),
    salaId: uuid('sala_id').references(() => salas.id),
    torneoId: uuid('torneo_id').references(() => torneos.id),
    nota: text('nota'),
    creadoPor: uuid('creado_por').references(() => jugadores.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    index('movimientos_saldo_idx').on(t.jugadorId, t.tipoFicha),
    index('movimientos_sala_idx').on(t.salaId),
    index('movimientos_torneo_idx').on(t.torneoId),
    // Impiden acreditar o pagar dos veces lo mismo.
    uniqueIndex('movimientos_recarga_unica').on(t.recargaId, t.tipoFicha),
    uniqueIndex('movimientos_retiro_unico').on(t.retiroId, t.tipoFicha, t.concepto),
    uniqueIndex('movimientos_premio_sala_unico')
      .on(t.salaId, t.jugadorId, t.tipoFicha, t.concepto)
      .where(sql`${t.concepto} in ('premio_sala', 'racha')`),
    uniqueIndex('movimientos_premio_torneo_unico')
      .on(t.torneoId, t.jugadorId, t.tipoFicha)
      .where(sql`${t.concepto} = 'premio_torneo'`),
    check(
      'movimientos_signo_valido',
      sql`case
        when ${t.concepto} in ('retiro', 'inscripcion_sala', 'inscripcion_torneo') then ${t.cantidad} < 0
        when ${t.concepto} in ('racha', 'ajuste') then ${t.cantidad} <> 0
        else ${t.cantidad} > 0
      end`,
    ),
    check(
      'movimientos_origen_valido',
      sql`num_nonnulls(${t.recargaId}, ${t.retiroId}, ${t.salaId}, ${t.torneoId}) = (case when ${t.concepto} = 'ajuste' then 0 else 1 end)
      and case
        when ${t.concepto} = 'recarga' then ${t.recargaId} is not null
        when ${t.concepto} in ('retiro', 'devolucion_retiro') then ${t.retiroId} is not null
        when ${t.concepto} in ('inscripcion_sala', 'devolucion_sala', 'premio_sala', 'racha') then ${t.salaId} is not null
        when ${t.concepto} in ('inscripcion_torneo', 'devolucion_torneo', 'premio_torneo') then ${t.torneoId} is not null
        else ${t.nota} is not null and ${t.creadoPor} is not null
      end`,
    ),
  ],
).enableRLS()
