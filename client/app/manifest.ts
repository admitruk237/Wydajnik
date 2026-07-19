import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Wydajnik',
    short_name: 'Wydajnik',
    description: 'Warehouse productivity & salary calculator',
    // The locale middleware redirects "/" to the user's saved language.
    start_url: '/',
    display: 'standalone',
    background_color: '#191430',
    theme_color: '#191430',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
