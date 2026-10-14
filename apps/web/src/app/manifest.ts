import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/en',
    name: 'Lagoon Open Water Weekend',
    short_name: 'Lagoon',
    description: 'Schedule, courses, start lists and results for the open-water swim weekend.',
    start_url: '/en',
    scope: '/',
    display: 'standalone',
    theme_color: '#1c1f23',
    background_color: '#1c1f23',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
