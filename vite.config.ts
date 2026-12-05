import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createGenesisApi, startDailyJobs } from './server/genesisApi';

/**
 * Mounts the Genesis server API (auth, data, AI/search/email/payment proxies) into both
 * `vite` (dev) and `vite preview`. All secrets are read here, on the server side only.
 */
function genesisApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'genesis-server-api',
    configureServer(server) {
      const api = createGenesisApi(env);
      server.middlewares.use(api);
      server.httpServer?.once('close', startDailyJobs(api));
    },
    configurePreviewServer(server) {
      const api = createGenesisApi(env);
      server.middlewares.use(api);
      server.httpServer?.once('close', startDailyJobs(api));
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), genesisApiPlugin(env)],
    // Only VITE_* variables are ever exposed to browser code. Never add prefixes that match secrets.
    envPrefix: ['VITE_'],
    server: {
      port: 3000,
      host: true
    },
    build: {
      // The `three` chunk (~870 kB) loads only for the landing page's 3D stage, after the page itself.
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          // Long-lived vendor chunks: app deploys don't invalidate cached libraries.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\/]node_modules[\/](react|react-dom|scheduler)[\/]/.test(id)) return 'react';
            if (/[\/]node_modules[\/](three|@react-three)[\/]/.test(id)) return 'three';
            if (/[\/]node_modules[\/](gsap|lenis)[\/]/.test(id)) return 'scroll';
            if (/[\/]node_modules[\/](motion|motion-dom|motion-utils|framer-motion)[\/]/.test(id)) return 'motion';
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('marked') || id.includes('dompurify')) return 'markdown';
            return undefined;
          }
        }
      }
    }
  };
});
