import { llamar, supabase } from './supabase'

const LLAVE = 'steam-estado'
const ELEGIR = 'http://specs.openid.net/auth/2.0/identifier_select'

/** Lleva al jugador a Steam. Su contraseña solo la escribe allá. */
export function irASteam() {
  // Demuestra al volver que el ingreso empezó en este navegador.
  const estado = crypto.randomUUID()
  sessionStorage.setItem(LLAVE, estado)
  const url = new URL('https://steamcommunity.com/openid/login')
  url.search = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': `${location.origin}/entrar?estado=${estado}`,
    'openid.realm': location.origin,
    'openid.identity': ELEGIR,
    'openid.claimed_id': ELEGIR,
  }).toString()
  location.assign(url)
}

async function completar(respuesta: URLSearchParams) {
  const estado = sessionStorage.getItem(LLAVE)
  sessionStorage.removeItem(LLAVE)
  if (respuesta.get('openid.mode') === 'cancel') throw new Error('Cancelaste el ingreso con Steam.')
  if (!estado || respuesta.get('estado') !== estado) throw new Error('Este ingreso ya no es válido. Intenta de nuevo.')

  const { token } = await llamar<{ token: string }>('entrar-con-steam', { respuesta: respuesta.toString() })
  const { error } = await supabase.auth.verifyOtp({ token_hash: token, type: 'magiclink' })
  if (error) throw new Error('No pudimos abrir tu sesión. Intenta de nuevo.')
}

// Steam acepta cada respuesta una sola vez y React puede ejecutar el efecto dos veces.
const enCurso = new Map<string, Promise<void>>()
export function completarIngreso(consulta: string) {
  let proceso = enCurso.get(consulta)
  if (!proceso) {
    proceso = completar(new URLSearchParams(consulta))
    enCurso.set(consulta, proceso)
  }
  return proceso
}
