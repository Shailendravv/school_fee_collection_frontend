import { HttpResponse } from "msw";
import { http } from "msw/http";
import { describe, expect, it } from "vitest";

import { api, failure, server, tokenBody } from "@/test/server";

import { ApiError, request } from "./client";

describe("request with extra headers", () => {
  it("sends the same idempotency key again after renewing an expired token", async () => {
    const keys: (string | null)[] = [];
    server.use(
      http.post(api("/auth/refresh"), () => HttpResponse.json(tokenBody())),
      http.post(api("/collections"), ({ request: sent }) => {
        keys.push(sent.headers.get("idempotency-key"));
        return keys.length === 1
          ? failure(401, "UNAUTHENTICATED")
          : HttpResponse.json({ data: {} }, { status: 201 });
      }),
    );

    await request("/collections", {
      method: "POST",
      body: {},
      headers: { "Idempotency-Key": "key-1" },
    });

    expect(keys).toEqual(["key-1", "key-1"]);
  });

  it("passes on the details of a refusal", async () => {
    server.use(
      http.post(api("/collections"), () =>
        HttpResponse.json(
          {
            error: {
              code: "IDEMPOTENCY_KEY_REUSED",
              message: "Used.",
              details: { receipt_no: "REC-2026-0007" },
            },
          },
          { status: 409 },
        ),
      ),
    );

    const error = await request("/collections", { method: "POST", body: {} }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).details).toEqual({ receipt_no: "REC-2026-0007" });
  });
});
