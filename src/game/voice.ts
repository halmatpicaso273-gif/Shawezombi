import { getSoldierQuoteById, pickRandomQuote, type SoldierQuote } from './quotes';
import { playVoiceWav, stopActiveVoice } from './sound';

const BROWSER_CACHE_NAME = 'zombie-night-tts-v1';

const wavCache = new Map<string, ArrayBuffer>();
const inflightFetches = new Map<string, Promise<ArrayBuffer | null>>();

let serverCachedIds = new Set<string>();
let serverQuotaAvailable = true;
let lastQuoteId: string | undefined;
let fallbackAudioEl: HTMLAudioElement | null = null;
let playbackToken = 0;

async function readBrowserCache(quoteId: string): Promise<ArrayBuffer | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(BROWSER_CACHE_NAME);
    const match = await cache.match(`/tts-cache/${quoteId}.wav`);
    if (!match) return null;
    const bytes = await match.arrayBuffer();
    return bytes.byteLength > 44 ? bytes : null;
  } catch {
    return null;
  }
}

async function writeBrowserCache(quoteId: string, bytes: ArrayBuffer): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(BROWSER_CACHE_NAME);
    await cache.put(
      `/tts-cache/${quoteId}.wav`,
      new Response(bytes.slice(0), {
        headers: { 'Content-Type': 'audio/wav' },
      }),
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function syncVoiceCacheStatus(): Promise<void> {
  try {
    const res = await fetch('/api/tts/cached');
    if (!res.ok) return;
    const data = (await res.json()) as { cachedIds?: unknown; quotaAvailable?: unknown };
    if (Array.isArray(data.cachedIds)) {
      serverCachedIds = new Set(data.cachedIds.filter((id): id is string => typeof id === 'string'));
    }
    if (typeof data.quotaAvailable === 'boolean') {
      serverQuotaAvailable = data.quotaAvailable;
    }
  } catch {
    // Offline or unreachable; local CacheStorage and speechSynthesis fallback still work
  }
}

function fetchQuoteWav(quoteId: string): Promise<ArrayBuffer | null> {
  const cached = wavCache.get(quoteId);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = inflightFetches.get(quoteId);
  if (existing) {
    return existing;
  }

  const task = (async () => {
    const localCached = await readBrowserCache(quoteId);
    if (localCached) {
      wavCache.set(quoteId, localCached);
      return localCached;
    }

    // Do not call /api/tts when server quota is exhausted and quote is not cached on server
    if (!serverQuotaAvailable && !serverCachedIds.has(quoteId)) {
      return null;
    }

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId }),
      });

      if (response.status === 204) {
        const status = response.headers.get('X-TTS-Status');
        if (status === 'quota-exhausted' || status === 'unconfigured') {
          serverQuotaAvailable = false;
        }
        return null;
      }

      if (!response.ok) {
        return null;
      }

      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > 44) {
        wavCache.set(quoteId, bytes);
        serverCachedIds.add(quoteId);
        void writeBrowserCache(quoteId, bytes);
        return bytes;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightFetches.delete(quoteId);
    }
  })();

  inflightFetches.set(quoteId, task);
  return task;
}

function pickMaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const kurdishOrArabic = voices.filter((v) => /^(ckb|ku|ar)/i.test(v.lang));
  const maleHints = /(male|man|maged|tarik|naayf|hamed|hassan|omar|ali|karim|david|mark|alex|daniel|george)/i;
  return (
    kurdishOrArabic.find((v) => maleHints.test(v.name)) ||
    kurdishOrArabic[0] ||
    voices.find((v) => maleHints.test(v.name)) ||
    null
  );
}

function speakWithSpeechSynthesis(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ckb';
    utterance.pitch = 0.72; // Deep adult male register
    utterance.rate = 0.92;
    utterance.volume = 1;
    const voice = pickMaleVoice(window.speechSynthesis.getVoices());
    if (voice) {
      utterance.voice = voice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore unsupported speechSynthesis environments
  }
}

function chooseWaveQuote(): SoldierQuote {
  // If Gemini quota is currently cooled down, prefer already-cached real Gemini voices first
  if (!serverQuotaAvailable && serverCachedIds.size > 0) {
    const cachedChoices = Array.from(serverCachedIds)
      .filter((id) => id !== lastQuoteId || serverCachedIds.size === 1)
      .map((id) => getSoldierQuoteById(id))
      .filter((q): q is SoldierQuote => Boolean(q));
    if (cachedChoices.length > 0) {
      const picked = cachedChoices[Math.floor(Math.random() * cachedChoices.length)];
      lastQuoteId = picked.id;
      return picked;
    }
  }

  const picked = pickRandomQuote(lastQuoteId);
  lastQuoteId = picked.id;
  return picked;
}

export function stopSoldierVoice(): void {
  playbackToken++;
  stopActiveVoice();
  if (fallbackAudioEl) {
    try {
      fallbackAudioEl.pause();
      fallbackAudioEl.currentTime = 0;
    } catch {
      // Ignore cleanup error
    }
    fallbackAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cleanup error
    }
  }
}

export function triggerWaveEndVoice(
  isMuted: () => boolean,
  isGameActive: () => boolean,
): string {
  const chosen = chooseWaveQuote();

  if (isMuted()) {
    return chosen.text;
  }

  const token = ++playbackToken;
  const triggeredAt = performance.now();

  void (async () => {
    const wavBytes = await fetchQuoteWav(chosen.id);
    if (token !== playbackToken || isMuted() || !isGameActive()) return;
    if (performance.now() - triggeredAt > 3200) return;

    const elapsed = performance.now() - triggeredAt;
    const chimeDelay = Math.max(0, 220 - elapsed);
    if (chimeDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, chimeDelay));
      if (token !== playbackToken || isMuted() || !isGameActive()) return;
    }

    if (!wavBytes) {
      speakWithSpeechSynthesis(chosen.text);
      return;
    }

    const playedViaCtx = await playVoiceWav(wavBytes);
    if (!playedViaCtx && !isMuted() && isGameActive() && token === playbackToken) {
      const blob = new Blob([wavBytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      fallbackAudioEl = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (fallbackAudioEl === audio) fallbackAudioEl = null;
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
      };
      void audio.play().catch(() => {
        URL.revokeObjectURL(url);
      });
    }
  })();

  return chosen.text;
}
