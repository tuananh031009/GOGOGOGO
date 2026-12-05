import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function dualEntryHtmlPlugin(): Plugin {
  return {
    name: 'gonow-dual-entry-html',
    enforce: 'pre',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const target = (ctx.filename || ctx.path || '').toLowerCase();
        let entrySrc = '';
        if (target.includes('driver')) {
          entrySrc = '/src/driver/main.tsx';
        } else if (target.includes('partner')) {
          entrySrc = '/src/partner/main.tsx';
        }
        if (!entrySrc) return html;
        return html.replace(
          /<!--\s*VITE_ENTRY_START\s*-->[\s\S]*?<!--\s*VITE_ENTRY_END\s*-->/,
          `<script type="module" src="${entrySrc}"></script>`
        );
      }
    }
  };
}

export default defineConfig(({ command }) => ({
  plugins: [dualEntryHtmlPlugin(), react(), tailwindcss()],
  base: command === 'build' ? './' : '/',
  resolve: {
    dedupe: ['react', 'react-dom']
  },
  optimizeDeps: {
    entries: ['src/driver/main.tsx', 'src/partner/main.tsx'],
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'lucide-react',
      'leaflet',
      'firebase/app',
      'firebase/auth',
      'firebase/firestore'
    ]
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    hmr: false,
    allowedHosts: true
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        driver: path.resolve(__dirname, 'driver.html'),
        partner: path.resolve(__dirname, 'partner.html')
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = assetInfo.names?.[0] || '';
          if (name.endsWith('.css')) {
            return 'assets/[name][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        }
      }
    }
  }
}));
