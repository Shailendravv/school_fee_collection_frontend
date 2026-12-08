import type { components } from "./schema";

export type User = components["schemas"]["UserRead"];
export type Role = components["schemas"]["Role"];
export type TokenData = components["schemas"]["TokenRead"];

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    /** From the X-Request-ID header: what to quote when reporting a fault. */
    readonly requestId?: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  /** False for calls that do not use the access token, such as signing in. */
  auth?: boolean;
  headers?: Record<string, string>;
}

// Held in memory only: never in localStorage. A reload restores it from the refresh cookie.
let accessToken: string | null = null;
let refreshing: Promise<TokenData> | null = null;
const signedOutListeners = new Set<() => void>();

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function resetClient(): void {
  accessToken = null;
  refreshing = null;
}

export function onSignedOut(listener: () => void): () => void {
  signedOutListeners.add(listener);
  return () => void signedOutListeners.delete(listener);
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { method = "GET", body } = options;
  const headers = new Headers({ ...options.headers, "X-Requested-With": "eduledger" });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  try {
    return await fetch(new URL(`/api/v1${path}`, window.location.origin), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", "Can't reach the server. Check your connection.", 0);
  }
}

export type PageMeta = components["schemas"]["PageMeta"];

interface Envelope<T> {
  data: T;
  meta?: PageMeta;
}

async function read<T>(response: Response): Promise<Envelope<T>> {
  if (response.status === 204) return { data: undefined as T };
  const payload = await response.json().catch(() => null);
  if (response.ok && payload && "data" in payload) return payload as Envelope<T>;
  const requestId = response.headers.get("x-request-id") ?? undefined;
  if (payload?.error?.code) {
    const { code, message, details } = payload.error;
    throw new ApiError(code, message, response.status, requestId, details);
  }
  throw new ApiError(
    "SERVER_UNREACHABLE",
    "The server did not answer properly. Try again in a minute.",
    response.status,
    requestId,
  );
}

function withLock<T>(run: () => Promise<T>): Promise<T> {
  // The refresh cookie works once. Without a lock two tabs could both spend it, which the
  // server treats as theft and ends every session.
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("eduledger-refresh", run) as Promise<T>;
  }
  return run();
}

/** Trade the refresh cookie for a new access token. Calls made meanwhile share the result. */
export function refreshSession(): Promise<TokenData> {
  refreshing ??= withLock(async () => {
    const { data } = await read<TokenData>(await send("/auth/refresh", { method: "POST" }));
    accessToken = data.access_token;
    return data;
  }).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function isSessionOver(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

function endSession(): void {
  accessToken = null;
  signedOutListeners.forEach((listener) => listener());
}

async function call<T>(path: string, options: RequestOptions): Promise<Envelope<T>> {
  const { auth = true } = options;
  let response = await send(path, options);
  if (auth && response.status === 401) {
    try {
      await refreshSession();
    } catch (error) {
      if (isSessionOver(error)) endSession();
      throw error;
    }
    response = await send(path, options);
  }
  try {
    return await read<T>(response);
  } catch (error) {
    if (auth && error instanceof ApiError && error.code === "ACCOUNT_INACTIVE") endSession();
    throw error;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await call<T>(path, options)).data;
}

/** For lists: the rows plus the page counts. */
export async function requestPage<T>(path: string): Promise<{ data: T[]; meta: PageMeta }> {
  const { data, meta } = await call<T[]>(path, {});
  if (!meta) throw new ApiError("SERVER_UNREACHABLE", "The list was incomplete.", 200);
  return { data, meta };
}
