const DEFAULT_API_ORIGIN = 'http://127.0.0.1:8180';
const DEFAULT_TIMEOUT_MS = 2500;

export type ServerFetchResult<T> =
  | { readonly ok: true; readonly status: number; readonly data: T }
  | {
      readonly ok: false;
      readonly status: number;
      readonly reason: 'http_error' | 'network_error' | 'parse_error';
    };

export interface ServerFetchOptions<T> {
  readonly timeoutMs?: number;
  readonly isValid?: (value: unknown) => value is T;
}

function resolveApiOrigin(): string {
  const configured = process.env.API_ORIGIN?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_API_ORIGIN;
}

export async function fetchServerJson<T>(
  path: string,
  options: ServerFetchOptions<T> = {}
): Promise<ServerFetchResult<T>> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, isValid } = options;
  const targetUrl = new URL(path, resolveApiOrigin());

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch {
    return { ok: false, status: 0, reason: 'network_error' };
  }

  if (!response.ok) {
    return { ok: false, status: response.status, reason: 'http_error' };
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    return { ok: false, status: response.status, reason: 'parse_error' };
  }

  if (isValid && !isValid(parsed)) {
    return { ok: false, status: response.status, reason: 'parse_error' };
  }

  return { ok: true, status: response.status, data: parsed as T };
}
