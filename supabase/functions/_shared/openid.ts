export const STEAM_OPENID = 'https://steamcommunity.com/openid/login'
export const RUTA_REGRESO = '/entrar'

const NS = 'http://specs.openid.net/auth/2.0'
const FORMATO_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656\d{13})$/
const CAMPOS_FIRMADOS = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle']
const VIGENCIA_MS = 5 * 60_000

export class IngresoInvalido extends Error {}

/**
 * Comprueba la respuesta con la que Steam devuelve al jugador y retorna su SteamID64.
 * Lo que llega del navegador no es confiable hasta que Steam confirma la firma.
 */
export async function verificarIngreso(
  respuesta: URLSearchParams,
  origenesPermitidos: string[],
  pedir: typeof fetch = fetch,
  ahora = Date.now(),
): Promise<string> {
  const exigir = (condicion: boolean, motivo: string) => {
    if (!condicion) throw new IngresoInvalido(motivo)
  }
  const campo = (nombre: string) => {
    const valores = respuesta.getAll(`openid.${nombre}`)
    exigir(valores.length === 1, `falta o se repite ${nombre}`)
    return valores[0]!
  }

  exigir(campo('ns') === NS, 'protocolo desconocido')
  exigir(campo('mode') === 'id_res', 'Steam no autorizó el ingreso')
  exigir(campo('op_endpoint') === STEAM_OPENID, 'la respuesta no es de Steam')

  // Sin esta revisión, otra web podría reutilizar aquí un ingreso hecho en ella.
  const regreso = URL.canParse(campo('return_to')) ? new URL(campo('return_to')) : null
  exigir(
    regreso !== null && origenesPermitidos.includes(regreso.origin) && regreso.pathname === RUTA_REGRESO,
    'el ingreso era para otra web',
  )

  const firmados = campo('signed').split(',')
  exigir(CAMPOS_FIRMADOS.every((c) => firmados.includes(c)), 'faltan campos firmados')

  const emitido = Date.parse(campo('response_nonce').slice(0, 20))
  exigir(Math.abs(ahora - emitido) <= VIGENCIA_MS, 'el ingreso venció')

  const steamId = FORMATO_ID.exec(campo('claimed_id'))?.[1]
  exigir(steamId !== undefined && campo('identity') === campo('claimed_id'), 'identidad inválida')

  const consulta = new URLSearchParams()
  for (const [clave, valor] of respuesta) if (clave.startsWith('openid.')) consulta.set(clave, valor)
  consulta.set('openid.mode', 'check_authentication')
  const r = await pedir(STEAM_OPENID, { method: 'POST', body: consulta, signal: AbortSignal.timeout(10_000) })
  exigir(r.ok && /^is_valid:true$/m.test(await r.text()), 'Steam no confirmó la firma')

  return steamId!
}
