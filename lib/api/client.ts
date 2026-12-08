import type { components } from "./schema";

export type User = components["schemas"]["UserRead"];
export type Role = components["schemas"]["Role"];
export type TokenData = components["schemas"]["TokenRead"];

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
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

async function send(path: string, { method = "GET", body }: RequestOptions): Promise<Response> {
  const headers = new Headers({ "X-Requested-With": "eduledger" });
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

async function read<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (response.ok && payload && "data" in payload) return payload.data as T;
  if (payload?.error?.code) {
    throw new ApiError(payload.error.code, payload.error.message, response.status);
  }
  throw new ApiError(
    "SERVER_UNREACHABLE",
    "The server did not answer properly. Try again in a minute.",
    response.status,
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
    const data = await read<TokenData>(await send("/auth/refresh", { method: "POST" }));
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

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true } = options;
  let response = await send(path, options);
  if (auth && response.status === 401) {
    try {
      await refreshSession();
    } catch (error) {
      if (isSessionOver(error)) {
        accessToken = null;
        signedOutListeners.forEach((listener) => listener());
      }
      throw error;
    }
    response = await send(path, options);
  }
  return read<T>(response);
}
