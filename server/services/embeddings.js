import { GoogleGenAI } from '@google/genai';

const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-2';
const EMBED_BATCH_SIZE = 5;
const BATCH_DELAY_MS = 250;
const REQUEST_TIMEOUT_MS = 20000;
const RATE_LIMIT_RETRY_DELAY_MS = 1800;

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

function getEmbeddingModel() {
  return process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout(promise, ms) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('AI embedding request timed out. Please try again.');
      err.statusCode = 504;
      err.exposeMessage = true;
      reject(err);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function isRetryableBusyError(err) {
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

async function callEmbedBatch(ai, model, batch) {
  const execute = () =>
    withTimeout(
      ai.models.embedContent({
        model,
        contents: batch,
      }),
      REQUEST_TIMEOUT_MS
    );

  try {
    return await execute();
  } catch (err) {
    if (isRetryableBusyError(err)) {
      await sleep(RATE_LIMIT_RETRY_DELAY_MS);
      try {
        return await execute();
      } catch (retryErr) {
        if (isRetryableBusyError(retryErr)) {
          const busyErr = new Error('AI is busy, try again in a minute.');
          busyErr.statusCode = 429;
          busyErr.exposeMessage = true;
          throw busyErr;
        }
        throw retryErr;
      }
    }
    throw err;
  }
}

export async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const ai = getClient();
  const model = getEmbeddingModel();
  const vectors = [];

  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBED_BATCH_SIZE);
    const response = await callEmbedBatch(ai, model, batch);
    const batchEmbeddings = response?.embeddings || [];

    if (batchEmbeddings.length !== batch.length) {
      const err = new Error('Unexpected embedding response from AI service.');
      err.statusCode = 502;
      throw err;
    }

    for (const item of batchEmbeddings) {
      if (!Array.isArray(item?.values) || item.values.length === 0) {
        const err = new Error('Empty embedding vector returned by AI service.');
        err.statusCode = 502;
        throw err;
      }
      vectors.push(item.values);
    }

    if (i + EMBED_BATCH_SIZE < texts.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  return vectors;
}

export async function embedText(text) {
  const [vector] = await embedTexts([text]);
  return vector;
}
