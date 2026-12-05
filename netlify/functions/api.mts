/**
 * Netlify Function that serves the simulator's /api/* routes on the live site.
 *
 * Set GEMINI_API_KEY and/or ANTHROPIC_API_KEY in Netlify → Site configuration →
 * Environment variables to switch the AI interrogation, advocate, judge and
 * expert assistant to live models. Without a key every route answers 503 with
 * `useFallback: true`, and the browser uses its offline scoring engine.
 */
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
} from '../../server/ai-core';
import { voiceStatus, voiceStt, voiceTest, voiceTts } from '../../server/voice';

function json(result: AiResult): Response {
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** Works whether the request arrives as /api/<route> or /.netlify/functions/api/<route>. */
function routeOf(url: string): string {
  const path = new URL(url).pathname;
  const m = path.match(/\/(?:\.netlify\/functions\/)?api\/(.*)$/);
  return (m ? m[1] : '').replace(/\/+$/, '');
}

export default async (req: Request): Promise<Response> => {
  const route = routeOf(req.url);

  if (req.method === 'GET' && route === 'ai/engines') {
    return json({ status: 200, body: { ...enginesStatus() } });
  }
  if (req.method === 'GET' && route === 'ai/test') {
    {
      const u = new URL(req.url);
      return json(await aiTest({ model: u.searchParams.get('model') ?? '', think: u.searchParams.get('think') ?? undefined }));
    }
  }
  if (req.method === 'GET' && route === 'voice/status') {
    return json({ status: 200, body: voiceStatus() });
  }
  if (req.method === 'GET' && route === 'voice/test') {
    return json(await voiceTest());
  }

  if (req.method !== 'POST') {
    return json({ status: 405, body: { error: 'Method not allowed' } });
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    return json({ status: 400, body: { error: 'JSON so‘rov noto‘g‘ri.' } });
  }

  switch (route) {
    case 'interrogate':
      return json(await interrogate(body));
    case 'court/challenge':
      return json(await courtChallenge(body));
    case 'court/verdict':
      return json(await courtVerdict(body));
    case 'ai-expert-analysis':
      return json(await expertAnalysis(body));
    case 'practice/review':
      return json(await documentReview(body));
    case 'mentor':
      return json(await mentorChat(body));
    case 'prosecutor/case-review':
      return json(await caseOpeningReview(body));
    case 'prosecutor/indictment-review':
      return json(await indictmentReview(body));
    case 'route/interrogate':
      return json(await routeInterrogation(body));
    case 'voice/tts':
      return json(await voiceTts(body));
    case 'voice/stt':
      return json(await voiceStt(body));
    case 'tts':
      return json({ status: 200, body: { useFallback: true } });
    default:
      return json({ status: 404, body: { error: 'Noma’lum API yo‘li.' } });
  }
};
