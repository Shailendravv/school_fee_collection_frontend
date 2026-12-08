import { describe, expect, it } from "vitest";

import { apiOrigin } from "./api-origin";

describe("apiOrigin", () => {
  it("uses the local backend over IPv4 when nothing is set", () => {
    expect(apiOrigin({})).toBe("http://127.0.0.1:8000");
  });

  it("uses API_ORIGIN without a trailing slash", () => {
    expect(apiOrigin({ API_ORIGIN: "https://api.example.test/" })).toBe("https://api.example.test");
  });

  it("fails a hosted build that forgot to set it", () => {
    expect(() => apiOrigin({ VERCEL: "1" })).toThrow(/API_ORIGIN/);
  });

  it("rejects a value that is not an http address", () => {
    expect(() => apiOrigin({ API_ORIGIN: "api.example.test" })).toThrow(/API_ORIGIN/);
  });
});
