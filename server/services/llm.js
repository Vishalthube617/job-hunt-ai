import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const DEFAULT_TEXT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
const REQUEST_TIMEOUT_MS = 35000;
const RETRY_DELAYS_MS = [1500, 3500];

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 500;
    err.exposeMessage = true;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTextModel() {
  return process.env.GEMINI_TEXT_MODEL || DEFAULT_TEXT_MODEL;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('AI generation request timed out. Please try again.');
      err.statusCode = 504;
      err.exposeMessage = true;
      reject(err);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function isDailyQuotaError(err) {
  const message = String(err?.message || '');
  return (
    message.includes('GenerateRequestsPerDay') ||
    message.includes('per day limit') ||
    message.includes('exceeded your current quota')
  );
}

function isRetryableBusyError(err) {
  if (isDailyQuotaError(err)) {
    return false;
  }
  const status = err?.status || err?.statusCode || err?.code;
  const message = String(err?.message || '');
  return (
    status === 429 ||
    status === 503 ||
    message.includes('429') ||
    message.includes('503') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    message.includes('UNAVAILABLE')
  );
}

function buildConfig(model, { systemInstruction, jsonMode, responseSchema }) {
  const config = {};
  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }
  if (jsonMode) {
    config.responseMimeType = 'application/json';
  }
  if (responseSchema) {
    config.responseSchema = responseSchema;
  }
  if (model.startsWith('gemini-4-')) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  }
  return config;
}

export async function generateText({
  systemInstruction,
  prompt,
  jsonMode = false,
  responseSchema,
}) {
  const ai = getClient();
  const primaryModel = getTextModel();
  const usingDefaultModel = !process.env.GEMINI_TEXT_MODEL;

  const attemptModels = [primaryModel, primaryModel];
  if (usingDefaultModel && primaryModel !== FALLBACK_TEXT_MODEL) {
    attemptModels.push(FALLBACK_TEXT_MODEL);
  } else {
    attemptModels.push(primaryModel);
  }

  let lastError;
  let sawDailyQuota = false;
  for (let attempt = 0; attempt < attemptModels.length; attempt++) {
    const model = attemptModels[attempt];
    const config = buildConfig(model, { systemInstruction, jsonMode, responseSchema });

    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: prompt,
          config,
        }),
        REQUEST_TIMEOUT_MS
      );

      const text = (response?.text || '').trim();
      if (!text) {
        const emptyErr = new Error('AI returned an empty response. Please try again.');
        emptyErr.statusCode = 502;
        emptyErr.exposeMessage = true;
        throw emptyErr;
      }
      return text;
    } catch (err) {
      lastError = err;

      // On daily quota exhaustion, jump straight to a different fallback model if available
      if (isDailyQuotaError(err)) {
        sawDailyQuota = true;
        const nextDifferentIdx = attemptModels.findIndex((m, idx) => idx > attempt && m !== model);
        if (nextDifferentIdx !== -1) {
          attempt = nextDifferentIdx - 1;
          continue;
        }
        const quotaErr = new Error(
          'Daily free-tier Gemini quota reached for this model. Wait for the daily reset, switch GEMINI_TEXT_MODEL in Settings > Secrets, or select a billing-enabled API key.'
        );
        quotaErr.statusCode = 429;
        quotaErr.exposeMessage = true;
        throw quotaErr;
      }

      if (isRetryableBusyError(err) && attempt < attemptModels.length - 1) {
        await sleep(RETRY_DELAYS_MS[attempt] || 2000);
        continue;
      }
      if (isRetryableBusyError(err)) {
        const busyErr = new Error(
          sawDailyQuota
            ? 'Daily free-tier Gemini quota reached for the primary model and the fallback model is currently busy. Try again later or select a billing-enabled API key in Settings > Secrets.'
            : 'AI is busy, try again in a minute.'
        );
        busyErr.statusCode = 429;
        busyErr.exposeMessage = true;
        throw busyErr;
      }
      throw err;
    }
  }

  throw lastError;
}
