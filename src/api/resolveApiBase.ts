import { z } from 'zod';
import {
  DEFAULT_API_BASE_URL,
  normalizeApiBaseUrl,
  setResolvedApiBaseUrl,
} from './client';

const CONFIG_TIMEOUT_MS = 3000;
const HEALTH_TIMEOUT_MS = 3500;
const GITHUB_RAW_ACCEPT = 'application/vnd.github.raw+json';

const runtimeConfigSchema = z.object({
  apiUrl: z.string().trim().min(1),
  fallbackApiUrls: z.array(z.string().trim().min(1)).optional(),
});

const healthSchema = z.object({
  status: z.string(),
  database: z.string(),
});

interface RuntimeApiConfig {
  apiUrl: string;
  fallbackApiUrls: string[];
}

async function fetchRuntimeConfig(url: string, accept: string): Promise<RuntimeApiConfig | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: accept },
      cache: 'no-store',
      signal: AbortSignal.timeout(CONFIG_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const parsed = runtimeConfigSchema.safeParse((await response.json()) as unknown);
    if (!parsed.success) {
      return null;
    }
    return {
      apiUrl: parsed.data.apiUrl,
      fallbackApiUrls: parsed.data.fallbackApiUrls ?? [],
    };
  } catch {
    return null;
  }
}

/**
 * Loads runtime API configuration from a fresh remote source (GitHub Contents API, when
 * VITE_API_CONFIG_URL is set) and from `api-config.json` next to the app. This lets the
 * same built bundle follow a changing public tunnel URL without rebuilding or republishing
 * the whole frontend.
 */
async function loadRuntimeConfigs(): Promise<RuntimeApiConfig[]> {
  const requests: Promise<RuntimeApiConfig | null>[] = [];
  const remoteConfigUrl = import.meta.env.VITE_API_CONFIG_URL?.trim();
  if (remoteConfigUrl) {
    requests.push(fetchRuntimeConfig(remoteConfigUrl, GITHUB_RAW_ACCEPT));
  }
  if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) {
    const sameOriginBase = new URL(import.meta.env.BASE_URL, window.location.origin);
    const sameOriginConfigUrl = new URL(
      `api-config.json?t=${Date.now()}`,
      sameOriginBase,
    ).toString();
    requests.push(fetchRuntimeConfig(sameOriginConfigUrl, 'application/json'));
  }
  const configs = await Promise.all(requests);
  return configs.filter((config): config is RuntimeApiConfig => config !== null);
}

async function probeApiBaseUrl(baseUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!response.ok) {
      return false;
    }
    const parsed = healthSchema.safeParse((await response.json()) as unknown);
    return parsed.success && parsed.data.status === 'ok' && parsed.data.database === 'up';
  } catch {
    return false;
  }
}

let resolution: Promise<string> | null = null;

/**
 * Resolves which public API base URL to use, probing every configured candidate's `/health`
 * in parallel. Candidates keep their priority order (runtime config first, then same-origin
 * config, the current page origin and the built-in fallback). If none responds, the first
 * candidate is kept so the UI shows the usual error state with a retry button.
 */
export function resolveApiBaseUrl(): Promise<string> {
  if (resolution) {
    return resolution;
  }
  resolution = (async () => {
    const configs = await loadRuntimeConfigs();
    const candidates: string[] = [];
    const addCandidate = (raw: string | undefined): void => {
      const normalized = normalizeApiBaseUrl(raw);
      if (normalized && !candidates.includes(normalized)) {
        candidates.push(normalized);
      }
    };

    for (const config of configs) {
      addCandidate(config.apiUrl);
      for (const fallback of config.fallbackApiUrls) {
        addCandidate(fallback);
      }
    }
    if (typeof window !== 'undefined') {
      addCandidate(window.location.origin);
    }
    addCandidate(DEFAULT_API_BASE_URL);
    if (candidates.length === 0) {
      addCandidate(DEFAULT_API_BASE_URL);
    }

    const healthy = await Promise.all(candidates.map((candidate) => probeApiBaseUrl(candidate)));
    const selected =
      candidates.find((_, index) => healthy[index]) ?? candidates[0] ?? DEFAULT_API_BASE_URL;
    setResolvedApiBaseUrl(selected, candidates);
    return selected;
  })();
  return resolution;
}
