import { Link, Outlet } from 'react-router'
import { useSesion } from '../lib/sesion'
import { supabase } from '../lib/supabase'

export function Marco() {
  const sesion = useSesion()
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-linea py-5">
        <Link to="/" className="font-bold">COMUNIDAD.DT</Link>
        {sesion && (
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/perfil" className="hover:underline">Mi perfil</Link>
            <button type="button" className="cursor-pointer text-suave hover:text-texto" onClick={() => supabase.auth.signOut({ scope: 'local' })}>
              Salir
            </button>
          </nav>
        )}
      </header>
      <main className="flex-1 py-12"><Outlet /></main>
      <footer className="flex flex-col gap-2 border-t border-linea py-6 text-sm text-suave">
        <p>Proyecto de la comunidad, sin relación con Valve ni Steam. Dota 2 es una marca de Valve Corporation.</p>
        <Link to="/privacidad" className="self-start underline">Privacidad</Link>
      </footer>
    </div>
  )
}
