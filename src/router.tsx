import { createHashRouter } from 'react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

/** Hash routing: GitHub Pages has no SPA fallback, so deep links must not hit the server. */
export const router = createHashRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      // Heavier pages are split into their own chunks (dnd-kit, markdown…).
      { path: 'nota-navalha', lazy: async () => ({ Component: (await import('@/pages/NavalhaPage')).NavalhaPage }) },
      {
        path: 'nota-navalha/:id',
        lazy: async () => ({ Component: (await import('@/pages/NavalhaGamePage')).NavalhaGamePage }),
      },
      { path: 'promessas', lazy: async () => ({ Component: (await import('@/pages/PromisesPage')).PromisesPage }) },
      { path: 'biblioteca', lazy: async () => ({ Component: (await import('@/pages/LibraryPage')).LibraryPage }) },
      { path: 'jogo/:id', lazy: async () => ({ Component: (await import('@/pages/GamePage')).GamePage }) },
      { path: 'sobre', lazy: async () => ({ Component: (await import('@/pages/AboutPage')).AboutPage }) },
      { path: 'ajustes', lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
