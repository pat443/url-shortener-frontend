import { z } from 'zod';
import { getApiBaseUrlCandidates } from '../api/client';

export const CUSTOM_CODE_REGEX = /^[A-Za-z0-9-]{4,20}$/;
export const GENERATED_CODE_LENGTH = 7;
export const MAX_TARGET_URL_LENGTH = 2048;
export const MAX_CLICKS_LIMIT = 10_000_000;

/** Kept in sync with backend R1 RESERVED_CODES (S-08). */
export const RESERVED_CODES: ReadonlySet<string> = new Set([
  'admin',
  'admins',
  'api',
  'assets',
  'auth',
  'about',
  'cdn',
  'create',
  'delete',
  'docs',
  'edit',
  'error',
  'errors',
  'favicon',
  'favicon.ico',
  'ftp',
  'graphql',
  'health',
  'help',
  'internal',
  'jobs',
  'link',
  'links',
  'login',
  'logout',
  'mail',
  'me',
  'metrics',
  'new',
  'privacy',
  'private',
  'public',
  'r',
  'register',
  'report',
  'reports',
  'robots.txt',
  'sitemap',
  'sitemap.xml',
  'signin',
  'signup',
  'static',
  'stats',
  'status',
  'support',
  'swagger',
  'system',
  'terms',
  'u',
  'unlock',
  'user',
  'users',
  'webhook',
  'webhooks',
  'www',
]);

function getOwnHostnames(): string[] {
  const hosts = new Set<string>();
  for (const baseUrl of getApiBaseUrlCandidates()) {
    try {
      const host = new URL(baseUrl).hostname.toLowerCase();
      if (host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') {
        hosts.add(host);
      }
    } catch {
      // Ignore malformed candidate URL.
    }
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    hosts.add(window.location.hostname.toLowerCase());
  }
  return [...hosts];
}

/** Mirrors backend R2: only http/https URLs and never our own hostnames. */
export function getTargetUrlError(rawValue: string): string | null {
  const value = rawValue.trim();
  if (value.length === 0) {
    return 'Ciljni URL je obvezen.';
  }
  if (value.length > MAX_TARGET_URL_LENGTH) {
    return `Ciljni URL je lahko dolg največ ${MAX_TARGET_URL_LENGTH} znakov.`;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return 'Ciljni URL ni veljaven URL.';
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Dovoljeni sta samo shemi http in https.';
  }
  if (!parsed.hostname) {
    return 'Ciljni URL mora vsebovati veljavno domeno.';
  }

  const host = parsed.hostname.toLowerCase();
  for (const ownHost of getOwnHostnames()) {
    if (host === ownHost || host.endsWith(`.${ownHost}`)) {
      return 'Ciljni URL ne sme kazati na lastno domeno (preprečitev zanke).';
    }
  }
  return null;
}

const targetUrlSchema = z
  .string()
  .trim()
  .min(1, 'Ciljni URL je obvezen.')
  .max(MAX_TARGET_URL_LENGTH, `Ciljni URL je lahko dolg največ ${MAX_TARGET_URL_LENGTH} znakov.`)
  .superRefine((value, context) => {
    const error = getTargetUrlError(value);
    if (error) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: error });
    }
  });

const codeSchema = z
  .string()
  .trim()
  .superRefine((value, context) => {
    if (value.length === 0) {
      return;
    }
    if (!CUSTOM_CODE_REGEX.test(value)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Lastna koda mora imeti 4–20 znakov (črke A–Z, a–z, števke 0–9 in vezaj).',
      });
      return;
    }
    if (RESERVED_CODES.has(value.toLowerCase())) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ta koda je rezervirana. Izberite drugo kodo.',
      });
    }
  });

const passwordSchema = z.string().superRefine((value, context) => {
  if (value.length === 0) {
    return;
  }
  if (value.length < 4 || value.length > 72) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Geslo povezave mora imeti od 4 do 72 znakov.',
    });
  }
});

const expiresAtSchema = z.string().superRefine((value, context) => {
  if (value.length === 0) {
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Datum poteka ni v veljavni obliki.',
    });
    return;
  }
  if (Number.isNaN(new Date(`${value}:00`).getTime())) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Datum poteka ni veljaven.',
    });
  }
});

const maxClicksSchema = z.string().superRefine((value, context) => {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return;
  }
  if (!/^\d+$/.test(trimmed)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Največje število klikov mora biti celo število.',
    });
    return;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_CLICKS_LIMIT) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Največje število klikov mora biti med 1 in ${MAX_CLICKS_LIMIT.toLocaleString('sl-SI')}.`,
    });
  }
});

export const createLinkSchema = z.object({
  targetUrl: targetUrlSchema,
  code: codeSchema,
  password: passwordSchema,
  expiresAt: expiresAtSchema,
  maxClicks: maxClicksSchema,
});

export type CreateLinkFormValues = z.infer<typeof createLinkSchema>;

export const editLinkSchema = z.object({
  targetUrl: targetUrlSchema,
  password: passwordSchema,
  clearPassword: z.boolean(),
  expiresAt: expiresAtSchema,
  maxClicks: maxClicksSchema,
});

export type EditLinkFormValues = z.infer<typeof editLinkSchema>;
