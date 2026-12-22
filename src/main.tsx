import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Marco } from './componentes/Marco'
import { RequiereSesion } from './componentes/RequiereSesion'
import { Entrar } from './paginas/Entrar'
import { Inicio } from './paginas/Inicio'
import { Jugadores } from './paginas/Jugadores'
import { MiPerfil, PerfilDeJugador } from './paginas/Perfil'
import { Privacidad } from './paginas/Privacidad'
import '@fontsource-variable/archivo/standard.css'
import './estilos.css'

const router = createBrowserRouter([
  {
    element: <Marco />,
    children: [
      { path: '/', element: <Inicio /> },
      { path: '/entrar', element: <Entrar /> },
      {
        element: <RequiereSesion />,
        children: [
          { path: '/perfil', element: <MiPerfil /> },
          { path: '/jugadores', element: <Jugadores /> },
          { path: '/jugadores/:steamId', element: <PerfilDeJugador /> },
        ],
      },
      { path: '/privacidad', element: <Privacidad /> },
    ],
  },
])
const consultas = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={consultas}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
