import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

const entorno = z
  .object({ VITE_SUPABASE_URL: z.url(), VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1) })
  .parse(import.meta.env)

export const supabase = createClient(entorno.VITE_SUPABASE_URL, entorno.VITE_SUPABASE_PUBLISHABLE_KEY)
