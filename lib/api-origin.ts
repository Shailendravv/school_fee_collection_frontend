/** Where the Next.js server forwards /api/v1 to. Server-side only; used by next.config.ts. */
export function apiOrigin(env: Record<string, string | undefined>): string {
  const value = env.API_ORIGIN;
  if (!value) {
    if (env.VERCEL) throw new Error("API_ORIGIN is not set for this deployment.");
    // IPv4 on purpose: "localhost" can try IPv6 first and stall.
    return "http://127.0.0.1:8000";
  }
  if (!/^https?:\/\/[^/]+\/?$/.test(value)) {
    throw new Error("API_ORIGIN must be an address such as https://api.example.test");
  }
  return value.replace(/\/$/, "");
}
