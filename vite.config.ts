import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiTarget = env.VITE_PAPERLESS_URL || 'http://localhost:8000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('cookie');
              proxyReq.setHeader('origin', apiTarget);
              proxyReq.setHeader('referer', `${apiTarget}/`);
            });
          },
        },
      },
    },
    build: {
      sourcemap: false,
      target: 'es2022',
    },
  };
});
