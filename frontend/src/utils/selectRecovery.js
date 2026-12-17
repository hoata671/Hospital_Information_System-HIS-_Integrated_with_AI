import { getFallbackData } from "../fallbackData";
import { normalizeSelectOptions } from "./selectNormalizer";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function devWarn(message, detail) {
  if (!import.meta.env.DEV) return;
  // eslint-disable-next-line no-console
  console.warn(`[SelectRecovery] ${message}`, detail ?? "");
}

export async function requestWithRetry(requestFn, retries = 1, delayMs = 220) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await requestFn();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        // eslint-disable-next-line no-await-in-loop
        await sleep(delayMs);
      }
    }
  }
  throw lastError;
}

export async function loadOptionsWithRecovery({
  requestFn,
  fallbackKey,
  context = {},
  normalizeConfig = {},
  retries = 1,
}) {
  try {
    const data = await requestWithRetry(requestFn, retries);
    const normalized = normalizeSelectOptions(data, normalizeConfig);
    if (normalized.length > 0) return normalized;

    devWarn(`API returned empty options. Using fallback for "${fallbackKey}".`, {
      fallbackKey,
      context,
    });
  } catch (error) {
    devWarn(`API request failed. Using fallback for "${fallbackKey}".`, {
      fallbackKey,
      context,
      error,
    });
  }

  const fallbackRows = getFallbackData(fallbackKey, context);
  return normalizeSelectOptions(fallbackRows, normalizeConfig);
}
