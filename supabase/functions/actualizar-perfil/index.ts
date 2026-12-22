import { leerCatalogoHeroes, leerDatosDota } from '../_shared/dota.ts'
import { clienteAdmin, ErrorVisible, servir } from '../_shared/servidor.ts'

const ESPERA_MS = 10 * 60_000

servir(async (req) => {
  const admin = clienteAdmin()
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '') ?? ''
  const { data: sesion } = await admin.auth.getUser(token)
  if (!sesion.user) throw new ErrorVisible(401, 'Vuelve a entrar con Steam.')

  const { data: jugador, error } = await admin
    .from('jugadores')
    .select('id, steam_id64, estado, datos_dota_actualizados_en')
    .eq('id', sesion.user.id)
    .maybeSingle()
  if (error) throw error
  if (!jugador || jugador.estado === 'suspendido') throw new ErrorVisible(403, 'Tu cuenta no puede hacer esto.')

  const ultima = jugador.datos_dota_actualizados_en ? Date.parse(jugador.datos_dota_actualizados_en) : 0
  if (Date.now() - ultima < ESPERA_MS) throw new ErrorVisible(429, 'Ya actualizaste hace poco. Espera 10 minutos.')

  const datos = await leerDatosDota(jugador.steam_id64).catch((e) => {
    console.error(e)
    throw new ErrorVisible(503, 'OpenDota no responde. Intenta más tarde.')
  })

  const ids = datos.heroes.map((h) => h.id)
  const { count, error: errorHeroes } = await admin
    .from('heroes')
    .select('id', { count: 'exact', head: true })
    .in('id', ids)
  if (errorHeroes) throw errorHeroes
  if (count !== ids.length) {
    const { error: errorCatalogo } = await admin.from('heroes').upsert(await leerCatalogoHeroes())
    if (errorCatalogo) throw errorCatalogo
  }

  const { error: errorGuardar } = await admin.rpc('guardar_datos_dota', {
    p_jugador: jugador.id,
    p_medalla: datos.medalla,
    p_estrellas: datos.estrellas,
    p_puesto: datos.puesto,
    p_heroes: datos.heroes,
  })
  if (errorGuardar) throw errorGuardar
  return { listo: true }
})
