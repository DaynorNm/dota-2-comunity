import { createClient, FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'

const entorno = z
  .object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1) })
  .parse(import.meta.env)

export const supabase = createClient(entorno.VITE_SUPABASE_URL, entorno.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { detectSessionInUrl: false },
})

/** Llama a una función del servidor y convierte su error en un mensaje para el jugador. */
export async function llamar<T>(funcion: string, cuerpo: object = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(funcion, { body: cuerpo })
  if (error instanceof FunctionsHttpError) {
    const detalle = await error.context.json().catch(() => null)
    throw new Error(detalle?.error ?? 'Algo falló. Intenta de nuevo.')
  }
  if (error) throw new Error('No hay conexión con el servidor. Intenta de nuevo.')
  return data as T
}
