import type { MetadataRoute } from 'next';

/** Torna a app instalável no telemóvel ("Adicionar ao ecrã principal"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Agendamento dos blocos',
    short_name: 'Blocos',
    description: 'Coordenação do percurso cirúrgico: lista de espera, sessões e marcações.',
    start_url: '/lista',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#e8f2fc',
    theme_color: '#0369a1',
    lang: 'pt-PT',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
