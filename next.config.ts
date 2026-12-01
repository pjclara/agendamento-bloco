import type { NextConfig } from 'next';

import path from 'node:path';

const config: NextConfig = {
  turbopack: { root: path.resolve(import.meta.dirname) },
  // Dados de saúde: nunca guardar páginas em cache partilhada.
  headers: async () => [
    {
      source: '/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    },
  ],
};

export default config;
