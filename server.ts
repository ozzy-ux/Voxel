import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const ROOT_DIR = process.cwd();
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();

  app.use('/assets', (req, res, next) => {
    if (req.path.endsWith('.webp')) {
      res.setHeader(
        'Cache-Control',
        process.env.NODE_ENV === 'production' ? 'public, max-age=86400' : 'no-cache'
      );
    }
    next();
  });

  app.use('/vendor', (_req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    next();
  });

  app.use('/fonts', (_req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    next();
  });

  app.use((req, res, next) => {
    if (
      req.path === '/voxel-shared.js' ||
      req.path === '/bridge.js' ||
      req.path === '/game-common.css' ||
      req.path === '/warmup.html' ||
      req.path === '/podium.html'
    ) {
      res.setHeader('Cache-Control', 'public, max-age=60');
    } else if (req.path.startsWith('/games/') && req.path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'public, max-age=15');
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Voxel Party server listening on http://localhost:${PORT}`);
  });
}

startServer();
