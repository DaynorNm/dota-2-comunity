import { supabase } from './supabase'

export type Jugador = {
  id: string
  steam_id64: string
  nombre: string
  avatar_url: string | null
  discord_usuario: string | null
  medalla_codigo: number | null
  estrellas: number | null
  puesto_ranking: number | null
  datos_dota_actualizados_en: string | null
  medallas: { nombre: string } | null
  jugador_roles: { posicion: number; prioridad: number; roles_juego: { nombre: string } }[]
}

const COLUMNAS =
  'id, steam_id64, nombre, avatar_url, discord_usuario, medalla_codigo, estrellas, puesto_ranking, datos_dota_actualizados_en, medallas(nombre), jugador_roles(posicion, prioridad, roles_juego(nombre))'

export async function leerJugador(columna: 'id' | 'steam_id64', valor: string) {
  const { data, error } = await supabase
    .from('jugadores')
    .select(COLUMNAS)
    .eq(columna, valor)
    .order('prioridad', { referencedTable: 'jugador_roles' })
    .maybeSingle()
    .overrideTypes<Jugador, { merge: false }>()
  if (error) throw error
  return data
}

export async function leerJugadores() {
  const { data, error } = await supabase
    .from('jugadores')
    .select(COLUMNAS)
    .eq('estado', 'activo')
    .order('medalla_codigo', { ascending: false, nullsFirst: false })
    .order('puesto_ranking', { nullsFirst: false })
    .order('estrellas', { ascending: false, nullsFirst: false })
    .order('nombre')
    .order('prioridad', { referencedTable: 'jugador_roles' })
    .overrideTypes<Jugador[], { merge: false }>()
  if (error) throw error
  return data
}

export async function guardarMisDatos(datos: { discord: string; roles: number[] }) {
  const { error } = await supabase.rpc('guardar_mis_datos', { p_discord: datos.discord, p_roles: datos.roles })
  if (error?.message.includes('jugadores_discord_valido'))
    throw new Error('El usuario de Discord debe tener entre 2 y 40 caracteres.')
  if (error) throw new Error('No se guardaron los cambios. Intenta de nuevo.')
}
