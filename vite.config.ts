import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function localDevCatalogSyncPlugin(): Plugin {
  let latestStateJson: string | null = null;

  return {
    name: 'local-dev-catalog-sync',
    configureServer(server) {
      server.middlewares.use('/__dev-catalog', (req, res) => {
        if (req.method === 'GET') {
          if (!latestStateJson) {
            res.statusCode = 204;
            res.end();
            return;
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          res.end(latestStateJson);
          return;
        }

        if (req.method === 'POST') {
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', () => {
            try {
              const raw = Buffer.concat(chunks).toString('utf8');
              const parsed = JSON.parse(raw) as {
                products?: unknown[];
                settings?: unknown;
                updatedAt?: number;
              };
              if (Array.isArray(parsed.products) && parsed.settings) {
                latestStateJson = JSON.stringify({
                  products: parsed.products,
                  settings: parsed.settings,
                  updatedAt: parsed.updatedAt ?? Date.now(),
                });
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(latestStateJson);
                return;
              }
            } catch {
              // ignore malformed dev payload
            }
            res.statusCode = 400;
            res.end('Invalid payload');
          });
          return;
        }

        res.statusCode = 405;
        res.end();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localDevCatalogSyncPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      ignored: [
        /[/\\]node_modules[/\\]/,
        /[/\\]dist[/\\]/,
        /[/\\]public[/\\]/,
        /[/\\]scripts[/\\]/,
        /[/\\]tests[/\\]/,
      ],
    },
    warmup: {
      clientFiles: ['./src/main.tsx', './src/App.tsx'],
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          state: ['zustand'],
        },
      },
    },
  },
});
