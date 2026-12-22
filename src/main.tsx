import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Marco } from './componentes/Marco'
import { Entrar } from './paginas/Entrar'
import { Inicio } from './paginas/Inicio'
import { Perfil } from './paginas/Perfil'
import { Privacidad } from './paginas/Privacidad'
import './estilos.css'

const router = createBrowserRouter([
  {
    element: <Marco />,
    children: [
      { path: '/', element: <Inicio /> },
      { path: '/entrar', element: <Entrar /> },
      { path: '/perfil', element: <Perfil /> },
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
