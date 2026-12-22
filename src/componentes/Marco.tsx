import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useSesion } from '../lib/sesion'
import { supabase } from '../lib/supabase'

const enlace = 'py-1 aria-[current=page]:border-b-2 aria-[current=page]:border-accion hover:text-accion'

export function Marco() {
  const sesion = useSesion()
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5">
        <Link to="/" className="titulo text-xl">COMUNIDAD.DT</Link>
        {sesion && (
          <nav className="flex items-center gap-6">
            <NavLink to="/jugadores" className={enlace}>Jugadores</NavLink>
            <NavLink to="/perfil" className={enlace}>Mi perfil</NavLink>
            <button type="button" className="cursor-pointer text-suave hover:text-texto" onClick={() => supabase.auth.signOut({ scope: 'local' })}>
              Salir
            </button>
          </nav>
        )}
      </header>
      <main className="flex-1 pt-6 pb-16"><Outlet /></main>
      <footer className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-linea py-6 text-sm text-suave">
        <p>Proyecto de la comunidad, sin relación con Valve ni Steam. Dota 2 es una marca de Valve Corporation.</p>
        <Link to="/privacidad" className="underline">Privacidad</Link>
      </footer>
      <ScrollRestoration />
    </div>
  )
}
