// ---------------------------------------------------------------------------
// Express server — dev mode (Vike dev middleware) + prod mode (static files)
// ---------------------------------------------------------------------------

import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { rpcRouter } from './rpc';
import { closeAllDbs } from './db';

const PORT = parseInt(process.env['PORT'] ?? '3002', 10);
const IS_PROD = process.env['NODE_ENV'] === 'production';

async function startServer(): Promise<void> {
  const app = express();

  // JSON body parsing (increase limit for import)
  app.use(express.json({ limit: '50mb' }));

  // Mount API routes before Vike/static middleware
  app.use('/api', rpcRouter);

  if (IS_PROD) {
    const distPath = path.join(process.cwd(), 'dist', 'client');
    app.use(express.static(distPath));
  } else {
    const { createDevMiddleware } = await import('vike/server');
    const { devMiddleware } = await createDevMiddleware({ root: process.cwd() });
    app.use(devMiddleware);
  }

  // Vike renderPage catch-all — serves HTML for all page routes
  const { renderPage } = await import('vike/server');
  app.get('/{*path}', async (req: Request, res: Response) => {
    const pageContext = await renderPage({ urlOriginal: req.originalUrl });
    const { httpResponse } = pageContext;
    if (!httpResponse) {
      res.status(404).send('Not Found');
      return;
    }
    const { body, statusCode, headers } = httpResponse;
    headers.forEach(([name, value]) => res.setHeader(name, value));
    res.status(statusCode).send(body);
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    const addr = server.address();
    const host = typeof addr === 'object' && addr ? addr.address : '0.0.0.0';
    const port = typeof addr === 'object' && addr ? addr.port : PORT;
    // eslint-disable-next-line no-console
    console.log(`Server running at http://${host}:${port}`);
  });

  // Graceful shutdown
  const shutdown = (): void => {
    closeAllDbs();
    server.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void startServer();
