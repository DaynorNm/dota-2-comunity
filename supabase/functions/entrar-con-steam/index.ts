import { leerPerfilSteam } from '../_shared/dota.ts'
import { IngresoInvalido, verificarIngreso } from '../_shared/openid.ts'
import { clienteAdmin, ErrorVisible, origenes, servir } from '../_shared/servidor.ts'

servir(async (req) => {
  const { respuesta } = await req.json().catch(() => ({}))
  if (typeof respuesta !== 'string' || respuesta.length > 5000) throw new ErrorVisible(400, 'Solicitud inválida')

  const steamId = await verificarIngreso(new URLSearchParams(respuesta), origenes).catch((e) => {
    if (!(e instanceof IngresoInvalido)) throw e
    console.warn('Ingreso rechazado:', e.message)
    throw new ErrorVisible(401, 'No pudimos confirmar tu ingreso con Steam. Intenta de nuevo.')
  })

  const clave = Deno.env.get('STEAM_API_KEY')
  if (!clave) throw new Error('Falta el secreto STEAM_API_KEY')
  const perfil = await leerPerfilSteam(steamId, clave)
  const admin = clienteAdmin()

  const buscar = async () => {
    const { data, error } = await admin.from('jugadores').select('id, estado').eq('steam_id64', steamId).maybeSingle()
    if (error) throw error
    return data
  }

  let jugador = await buscar()
  if (jugador) {
    if (jugador.estado === 'suspendido') throw new ErrorVisible(403, 'Tu cuenta está suspendida. Habla con un administrador.')
    const { error } = await admin
      .from('jugadores')
      .update({ nombre: perfil.nombre, avatar_url: perfil.avatarUrl })
      .eq('id', jugador.id)
    if (error) throw error
  } else {
    // Supabase exige un correo. Es interno y aleatorio: nadie puede registrarlo antes ni recibe mensajes.
    const { data, error } = await admin.auth.admin.createUser({
      email: `${crypto.randomUUID()}@steam.invalid`,
      email_confirm: true,
    })
    if (error) throw error
    const { error: errorAlta } = await admin
      .from('jugadores')
      .insert({ id: data.user.id, steam_id64: steamId, nombre: perfil.nombre, avatar_url: perfil.avatarUrl })
    if (errorAlta) {
      await admin.auth.admin.deleteUser(data.user.id)
      // Dos pestañas entrando a la vez: la otra ya creó al jugador.
      jugador = errorAlta.code === '23505' ? await buscar() : null
      if (!jugador) throw errorAlta
    } else {
      jugador = { id: data.user.id, estado: 'activo' }
    }
  }

  const { data: cuenta, error: errorCuenta } = await admin.auth.admin.getUserById(jugador.id)
  if (errorCuenta) throw errorCuenta
  const { data: enlace, error: errorEnlace } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: cuenta.user.email!,
  })
  if (errorEnlace) throw errorEnlace
  // De un solo uso: el navegador lo cambia por la sesión.
  return { token: enlace.properties.hashed_token }
})
