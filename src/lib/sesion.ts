import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** `undefined` mientras se averigua, `null` si no hay sesión. */
export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>()
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, nueva) => setSesion(nueva))
    return () => data.subscription.unsubscribe()
  }, [])
  return sesion
}
