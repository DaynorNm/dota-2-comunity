import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

/** Webs que pueden usar las funciones, separadas por comas. */
export const origenes = (Deno.env.get('ORIGENES_PERMITIDOS') ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())

export function clienteAdmin() {
  const claves = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
  const clave = claves.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  return createClient(Deno.env.get('SUPABASE_URL')!, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Error cuyo mensaje sí puede leer el jugador. */
export class ErrorVisible extends Error {
  constructor(readonly estado: number, mensaje: string) {
    super(mensaje)
  }
}

/** Resuelve CORS y errores. Los fallos internos van al registro, no al navegador. */
export function servir(accion: (req: Request) => Promise<unknown>) {
  Deno.serve(async (req) => {
    const origen = req.headers.get('origin') ?? ''
    const cabeceras = {
      'Access-Control-Allow-Origin': origenes.includes(origen) ? origen : origenes[0]!,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST',
      Vary: 'Origin',
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras })
    if (req.method !== 'POST') return Response.json({ error: 'Método no permitido' }, { status: 405, headers: cabeceras })
    try {
      return Response.json(await accion(req), { headers: cabeceras })
    } catch (e) {
      if (e instanceof ErrorVisible) return Response.json({ error: e.message }, { status: e.estado, headers: cabeceras })
      console.error(e)
      return Response.json({ error: 'Algo falló de nuestro lado. Intenta de nuevo.' }, { status: 500, headers: cabeceras })
    }
  })
}
