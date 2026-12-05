import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  courtChallenge,
  courtVerdict,
  documentReview,
  enginesStatus,
  aiTest,
  expertAnalysis,
  interrogate,
  mentorChat,
  caseOpeningReview,
  indictmentReview,
  routeInterrogation,
  type AiResult,
} from './server/ai-core';
import { voiceStatus, voiceStt, voiceTest, voiceTts } from './server/voice';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
// `npm start` (yoki NODE_ENV=production) — tayyor dist dan; `npm run dev` — Vite HMR bilan
const isProduction = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

async function startServer() {
  const app = express();
  const send = (res: express.Response, result: AiResult) => res.status(result.status).json(result.body);

  // Ovoz (ElevenLabs): audio yozuvlar katta bo'lishi mumkin — umumiy 1 MB chegarasidan oldin ro'yxatga olinadi
  app.get('/api/voice/status', (_req, res) => res.json(voiceStatus()));
  app.get('/api/voice/test', async (_req, res) => send(res, await voiceTest()));
  app.post('/api/voice/tts', express.json({ limit: '64kb' }), async (req, res) => send(res, await voiceTts(req.body)));
  app.post('/api/voice/stt', express.json({ limit: '8mb' }), async (req, res) => send(res, await voiceStt(req.body)));

  app.use(express.json({ limit: '1mb' }));

  // Same handlers as the Netlify Function (netlify/functions/api.mts), so local and live behave alike.
  app.get('/api/ai/engines', (_req, res) => res.json(enginesStatus()));
  app.get('/api/ai/test', async (_req, res) => send(res, await aiTest({ model: String(_req.query.model ?? ''), think: String(_req.query.think ?? '') || undefined })));
  app.post('/api/tts', (_req, res) => res.status(200).json({ useFallback: true }));
  app.post('/api/interrogate', async (req, res) => send(res, await interrogate(req.body)));
  app.post('/api/court/challenge', async (req, res) => send(res, await courtChallenge(req.body)));
  app.post('/api/court/verdict', async (req, res) => send(res, await courtVerdict(req.body)));
  app.post('/api/ai-expert-analysis', async (req, res) => send(res, await expertAnalysis(req.body)));
  app.post('/api/practice/review', async (req, res) => send(res, await documentReview(req.body)));
  app.post('/api/mentor', async (req, res) => send(res, await mentorChat(req.body)));
  app.post('/api/prosecutor/case-review', async (req, res) => send(res, await caseOpeningReview(req.body)));
  app.post('/api/prosecutor/indictment-review', async (req, res) => send(res, await indictmentReview(req.body)));
  app.post('/api/route/interrogate', async (req, res) => send(res, await routeInterrogation(req.body)));

  const httpServer = http.createServer(app);

  if (!isProduction) {
    // Jonli rejim: kod o'zgarsa brauzer o'zi yangilanadi (HMR). AI Studio kabi muhitlarda DISABLE_HMR=true.
    const noHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: noHmr ? false : { server: httpServer } },
      appType: 'spa',
    });

    if (noHmr) {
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
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`E-Tergov Lab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
