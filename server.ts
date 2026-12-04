import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  courtChallenge,
  courtVerdict,
  documentReview,
  enginesStatus,
  expertAnalysis,
  interrogate,
  mentorChat,
  caseOpeningReview,
  type AiResult,
} from './server/ai-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const send = (res: express.Response, result: AiResult) => res.status(result.status).json(result.body);

  // Same handlers as the Netlify Function (netlify/functions/api.mts), so local and live behave alike.
  app.get('/api/ai/engines', (_req, res) => res.json(enginesStatus()));
  app.post('/api/tts', (_req, res) => res.status(200).json({ useFallback: true }));
  app.post('/api/interrogate', async (req, res) => send(res, await interrogate(req.body)));
  app.post('/api/court/challenge', async (req, res) => send(res, await courtChallenge(req.body)));
  app.post('/api/court/verdict', async (req, res) => send(res, await courtVerdict(req.body)));
  app.post('/api/ai-expert-analysis', async (req, res) => send(res, await expertAnalysis(req.body)));
  app.post('/api/practice/review', async (req, res) => send(res, await documentReview(req.body)));
  app.post('/api/mentor', async (req, res) => send(res, await mentorChat(req.body)));
  app.post('/api/prosecutor/case-review', async (req, res) => send(res, await caseOpeningReview(req.body)));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Serve a clean WebSocket-free @vite/client module in dev middleware mode
    // so CSS injection & module transforms work without opening failing HMR sockets.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(`
export class ErrorOverlay extends HTMLElement {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function updateStyle(id, content) {
  let style = document.querySelector('style[data-vite-dev-id="' + CSS.escape(id) + '"]');
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = document.querySelector('style[data-vite-dev-id="' + CSS.escape(id) + '"]');
  if (style) style.remove();
}
export function injectQuery(url) {
  return url;
}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`E-Tergov Lab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
