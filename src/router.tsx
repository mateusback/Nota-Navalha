import { createHashRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { RouteError } from '@/components/layout/RouteError'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const page = <T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T) => ({
  lazy: async () => ({ Component: (await load())[name] as React.ComponentType }),
})

/** Hash routing: GitHub Pages has no SPA fallback, so deep links must not hit the server. */
export const router = createHashRouter([
  {
    element: <AppLayout />,
    children: [
      {
        // Keeps the header and footer when a page fails (e.g. a stale tab after a deploy).
        errorElement: <RouteError />,
        children: [
          { index: true, element: <HomePage /> },
          // Heavier pages are split into their own chunks (dnd-kit, markdown…).
          { path: 'nota-navalha', ...page(() => import('@/pages/NavalhaPage'), 'NavalhaPage') },
          { path: 'nota-navalha/geral', ...page(() => import('@/pages/NavalhaOverviewPage'), 'NavalhaOverviewPage') },
          { path: 'nota-navalha/:id', ...page(() => import('@/pages/NavalhaGamePage'), 'NavalhaGamePage') },
          { path: 'promessas', ...page(() => import('@/pages/PromisesPage'), 'PromisesPage') },
          { path: 'bolao', ...page(() => import('@/pages/BolaoPage'), 'BolaoPage') },
          { path: 'biblioteca', ...page(() => import('@/pages/LibraryPage'), 'LibraryPage') },
          { path: 'jogo/:id', ...page(() => import('@/pages/GamePage'), 'GamePage') },
          { path: 'sobre', ...page(() => import('@/pages/AboutPage'), 'AboutPage') },
          { path: 'ajustes', ...page(() => import('@/pages/SettingsPage'), 'SettingsPage') },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
