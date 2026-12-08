import { afterEach, describe, expect, it, vi } from "vitest";

import { newKey } from "./new-key";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("newKey", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("makes a different UUID each time", () => {
    expect(newKey()).toMatch(UUID_V4);
    expect(newKey()).not.toBe(newKey());
  });

  it("still works on a plain-http page, where randomUUID is missing", () => {
    const real = globalThis.crypto;
    vi.stubGlobal("crypto", { getRandomValues: real.getRandomValues.bind(real) });

    expect(newKey()).toMatch(UUID_V4);
  });
});
