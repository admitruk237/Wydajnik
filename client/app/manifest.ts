import type { MetadataRoute } from 'next';
import { APP_NAME, BROWSER_THEME_COLORS } from '@/shared/config/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: APP_NAME,
    short_name: APP_NAME,
    description: 'Видайність, пороги й заробіток після кожної зміни',
    lang: 'uk',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: BROWSER_THEME_COLORS.LIGHT,
    theme_color: BROWSER_THEME_COLORS.APP_ICON,
    categories: ['productivity', 'finance'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Додати запис',
        url: '/uk/dashboard?action=add-entry',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
    screenshots: [
      {
        src: '/screenshots/landing-narrow.webp',
        sizes: '780x1688',
        type: 'image/webp',
        form_factor: 'narrow',
        label: 'Головна сторінка',
      },
      {
        src: '/screenshots/dashboard-narrow.webp',
        sizes: '780x1688',
        type: 'image/webp',
        form_factor: 'narrow',
        label: 'Пороги й заробіток за місяць',
      },
    ],
  };
}
