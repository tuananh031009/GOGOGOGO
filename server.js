const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use((req, res, next) => {
    if (/^\/(\.|server\.js|package(-lock)?\.json|tsconfig\.json|vite\.config\.ts|dist(\/|$))/.test(req.path)) {
      return res.status(404).send('Not found');
    }
    next();
  });

  let vite = null;
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'custom'
    });
  }

  // Route /driver and /driver.html to the React + Tailwind driver prototype
  app.get(['/driver', '/driver/', '/driver.html'], async (req, res, next) => {
    try {
      if (isProd) {
        const builtPath = path.join(__dirname, 'dist', 'driver.html');
        if (fs.existsSync(builtPath)) {
          return res.sendFile(builtPath);
        }
      }
      const rawHtml = fs.readFileSync(path.join(__dirname, 'driver.html'), 'utf-8');
      if (vite) {
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        return res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      }
      return res.status(200).set({ 'Content-Type': 'text/html' }).end(rawHtml);
    } catch (err) {
      if (vite) vite.ssrFixStacktrace(err);
      next(err);
    }
  });

  // Route /partner and /partner.html to the React + Tailwind GrabMerchant portal
  app.get(['/partner', '/partner/', '/partner.html'], async (req, res, next) => {
    try {
      if (isProd) {
        const builtPath = path.join(__dirname, 'dist', 'partner.html');
        if (fs.existsSync(builtPath)) {
          return res.sendFile(builtPath);
        }
      }
      const rawHtml = fs.readFileSync(path.join(__dirname, 'partner.html'), 'utf-8');
      if (vite) {
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        return res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      }
      return res.status(200).set({ 'Content-Type': 'text/html' }).end(rawHtml);
    } catch (err) {
      if (vite) vite.ssrFixStacktrace(err);
      next(err);
    }
  });

  // Serve built assets in production
  if (isProd) {
    app.use(['/assets', '/driver/assets', '/partner/assets'], express.static(path.join(__dirname, 'dist', 'assets')));
  }

  // Existing GoNow customer and admin routes
  app.get(['/', '/index.html'], (_req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });
  app.get(['/admin', '/admin.html'], (_req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
  });

  app.use('/css', express.static(path.join(__dirname, 'css')));
  app.use(['/js', '/driver/js', '/partner/js'], express.static(path.join(__dirname, 'js')));
  app.use('/images', express.static(path.join(__dirname, 'images')));
  app.use('/video', express.static(path.join(__dirname, 'video')));

  if (vite) {
    app.use(vite.middlewares);
  }

  app.get('*', (req, res) => {
    if (path.extname(req.path)) {
      return res.status(404).send('Not found');
    }
    res.sendFile(path.join(__dirname, 'index.html'));
  });

  app.listen(PORT, HOST, () => {
    console.log(`GoNow server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GoNow server:', err);
  process.exit(1);
});
