import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { getSoldierQuoteById } from './src/game/quotes.ts';

const PORT = Number(process.env.PORT) || 3000;
const TTS_CACHE_DIR = path.resolve(process.cwd(), '.tts-cache');
const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;

let ttsAiClient: GoogleGenAI | null = null;

function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!ttsAiClient) {
    // speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
    ttsAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return ttsAiClient;
}

// Persistent + in-memory WAV cache so each quote only ever consumes 1 TTS request
const audioCache = new Map<string, Buffer>();
const inFlightRequests = new Map<string, Promise<Buffer | null>>();
const modelCooldownUntil = new Map<string, number>();

function loadDiskAudioCache(): void {
  try {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    for (const file of fs.readdirSync(TTS_CACHE_DIR)) {
      if (!file.endsWith('.wav')) continue;
      const quoteId = file.slice(0, -4);
      if (!getSoldierQuoteById(quoteId)) continue;
      const buf = fs.readFileSync(path.join(TTS_CACHE_DIR, file));
      if (buf.byteLength > 44) {
        audioCache.set(quoteId, buf);
      }
    }
  } catch {
    // Non-fatal if cache directory is read-only
  }
}

function persistAudioToDisk(quoteId: string, wavBuffer: Buffer): void {
  try {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
    fs.writeFileSync(path.join(TTS_CACHE_DIR, `${quoteId}.wav`), wavBuffer);
  } catch {
    // Non-fatal if disk cache write fails
  }
}

function hasAvailableModel(): boolean {
  if (!process.env.GEMINI_API_KEY) return false;
  const now = Date.now();
  return TTS_MODELS.some((m) => now >= (modelCooldownUntil.get(m) ?? 0));
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; message?: string };
  if (e.status === 429) return true;
  const msg = String(e.message ?? '');
  return msg.includes('"code":429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function parseRetryDelayMs(err: unknown): number {
  const fallbackMs = 60 * 60 * 1000;
  try {
    const msg = String((err as { message?: string })?.message ?? '');
    const match = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/);
    if (match) {
      return Math.max(60_000, Number(match[1]) * 1000);
    }
  } catch {
    // Ignore parse error
  }
  return fallbackMs;
}

async function synthesizeQuoteAudio(quoteId: string, text: string, style: string): Promise<Buffer | null> {
  const cached = audioCache.get(quoteId);
  if (cached) return cached;

  const existing = inFlightRequests.get(quoteId);
  if (existing) return existing;

  const task = (async (): Promise<Buffer | null> => {
    const client = getTtsClient();
    if (!client) return null;

    const now = Date.now();
    for (const model of TTS_MODELS) {
      if (now < (modelCooldownUntil.get(model) ?? 0)) {
        continue;
      }

      try {
        const response = await client.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style: `${style}. Central Kurdish (Sorani) accent, mature adult male voice (35-45 years old), deep and natural.`,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          throw new Error('Empty audio payload returned from Gemini TTS');
        }
        const wavBuffer = Buffer.from(base64Audio, 'base64');
        audioCache.set(quoteId, wavBuffer);
        persistAudioToDisk(quoteId, wavBuffer);
        return wavBuffer;
      } catch (err) {
        if (isQuotaError(err)) {
          const retryMs = parseRetryDelayMs(err);
          modelCooldownUntil.set(model, Date.now() + retryMs);
          console.warn(`TTS quota exhausted for ${model}; cooling down for ${Math.round(retryMs / 60000)}m.`);
          continue;
        }
        throw err;
      }
    }

    return null;
  })();

  inFlightRequests.set(quoteId, task);
  try {
    return await task;
  } finally {
    inFlightRequests.delete(quoteId);
  }
}

async function startServer() {
  loadDiskAudioCache();

  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/tts/cached', (_req, res) => {
    res.json({
      cachedIds: Array.from(audioCache.keys()),
      quotaAvailable: hasAvailableModel(),
    });
  });

  app.post('/api/tts', async (req, res) => {
    const quoteId = typeof req.body?.quoteId === 'string' ? req.body.quoteId.trim() : '';
    const quote = getSoldierQuoteById(quoteId);
    if (!quote) {
      res.status(400).json({ error: 'Invalid quoteId' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(204).setHeader('X-TTS-Status', 'unconfigured').end();
      return;
    }

    try {
      const wavBuffer = await synthesizeQuoteAudio(quote.id, quote.text, quote.style);
      if (!wavBuffer) {
        res.status(204).setHeader('X-TTS-Status', 'quota-exhausted').end();
        return;
      }
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      console.warn('TTS generation warning:', err instanceof Error ? err.message : String(err));
      res.status(204).setHeader('X-TTS-Status', 'unavailable').end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
