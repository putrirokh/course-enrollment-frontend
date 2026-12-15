// The ONE place where this app talks to the network (Task 5).
//
// Every function in src/api/ calls apiRequest() below instead of
// using fetch directly. That gives us one place that:
//   - prefixes "/api"       -> the dev proxy (vite.config.ts) relays
//                              /api/... to http://localhost:3000/...
//   - sets JSON headers and stringifies request bodies
//   - attaches "Authorization: Bearer <token>" once logged in
//   - converts EVERY failure into one error type: ApiError
//
// Beginner recap of the concepts used here:
// - fetch(): the browser's built-in function for making HTTP requests.
// - async / await: a network request takes time. `await` pauses THIS
//   function until the response arrives, without freezing the page.
// - Promise<T>: a value that arrives later. apiRequest<T>() returns
//   Promise<T> - "eventually, the parsed response, typed as T".

import type { ApiError as ApiErrorShape } from "../types/api";

/**
 * The one error type every API call throws. UI code catches this and
 * shows `message` to the user directly - the API's messages are
 * written to be human-readable. The shape comes from types/api.ts.
 */
export class ApiError extends Error implements ApiErrorShape {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** The methods this API actually uses. */
export type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export interface RequestOptions {
  method?: HttpMethod;
  /** Anything JSON-serializable; stringified automatically. */
  body?: unknown;
}

/** The limit/offset pair EVERY list endpoint accepts (API README). */
export interface PageParams {
  limit?: number;
  offset?: number;
}

/**
 * Builds a query string from the params actually set:
 * buildQuery({ limit: 10 }) -> "?limit=10", buildQuery({}) -> "".
 * URLSearchParams (built into browsers and Node) percent-encodes
 * values, so everything is safe to send as-is.
 */
export function buildQuery(
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }
  const encoded = search.toString();
  return encoded === "" ? "" : `?${encoded}`;
}

// The logged-in user's token, held here so EVERY request gets it
// automatically - callers never touch headers themselves. The
// AuthContext (Task 7) calls setApiToken() on login and logout.
let currentToken: string | null = null;

export function setApiToken(token: string | null): void {
  currentToken = token;
}

// Base URL prefix for every request. The default "/api" + dev proxy
// is the normal browser path. setApiBase() exists so the live smoke
// test (scripts/smoke-api.ts) can point the client at an absolute
// URL - Node's fetch, unlike a browser's, cannot use relative ones.
let apiBase = "/api";

export function setApiBase(base: string): void {
  apiBase = base;
}

/**
 * One request to the API. `path` starts with "/" and is prefixed
 * with the apiBase (default "/api"), e.g. "/courses" -> GET
 * /api/courses -> relayed to http://localhost:3000/courses by the
 * dev proxy.
 *
 * The type parameter T is what the caller expects back, e.g.
 * apiRequest<Paginated<Course>>("/courses"). The API's actual JSON
 * is trusted to match - types/api.ts is the contract.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (currentToken !== null) {
    headers["Authorization"] = `Bearer ${currentToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch() rejects only for NETWORK-level problems: the API is
    // down, the dev server stopped, the wifi is gone. No status code
    // exists, so 0 stands in for "never reached the server".
    throw new ApiError(0, "Cannot reach the server. Is the API running?");
  }

  if (!response.ok) {
    // Failure: the API's contract is { "error": "message" }. Read it
    // defensively - a 500 from the dev proxy is an HTML page, not JSON.
    const message = await readErrorMessage(response);
    throw new ApiError(response.status, message);
  }

  // 204 No Content: success with an EMPTY body (the DELETE endpoint).
  // There is nothing to parse, so hand back undefined.
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

/** Best-effort read of the API's { "error": "..." } error body. */
async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (typeof data.error === "string") {
      return data.error;
    }
  } catch {
    // Body was not JSON - fall through to the generic message below.
  }
  return `Request failed (HTTP ${response.status})`;
}

/**
 * Turns anything thrown into a sentence safe to show users: the
 * API's human-readable message for expected failures (400-409, the
 * network message), a neutral fallback for anything else - never
 * leak internals to the UI.
 */
export function describeError(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Unexpected error. Please try again.";
}
