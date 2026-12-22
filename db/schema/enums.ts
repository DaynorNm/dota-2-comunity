import { pgEnum } from 'drizzle-orm/pg-core'

export const estadoJugador = pgEnum('estado_jugador', ['activo', 'suspendido'])
export const permiso = pgEnum('permiso', ['moderador', 'cajero', 'admin', 'dueno'])

export const conceptoMovimiento = pgEnum('concepto_movimiento', [
  'recarga',
  'retiro',
  'devolucion_retiro',
  'inscripcion_sala',
  'devolucion_sala',
  'premio_sala',
  'racha',
  'inscripcion_torneo',
  'devolucion_torneo',
  'premio_torneo',
  'ajuste',
])
export const estadoRecarga = pgEnum('estado_recarga', ['pendiente', 'aprobada', 'rechazada'])
export const estadoRetiro = pgEnum('estado_retiro', ['solicitado', 'aprobado', 'pagado', 'rechazado'])

export const modoJuego = pgEnum('modo_juego', ['seleccion_inmortal', 'modo_capitan'])
export const metodoCapitanes = pgEnum('metodo_capitanes', ['votacion', 'medalla', 'admin'])
export const estadoSala = pgEnum('estado_sala', [
  'abierta',
  'eligiendo_capitanes',
  'en_juego',
  'finalizada',
  'cancelada',
])
export const bando = pgEnum('bando', ['radiant', 'dire'])

export const estadoTorneo = pgEnum('estado_torneo', [
  'borrador',
  'inscripcion',
  'armando_tiers',
  'draft',
  'en_juego',
  'finalizado',
  'cancelado',
])
export const tipoFase = pgEnum('tipo_fase', ['grupos', 'suizo', 'eliminacion'])
export const estadoCruce = pgEnum('estado_cruce', ['pendiente', 'en_juego', 'finalizado'])
