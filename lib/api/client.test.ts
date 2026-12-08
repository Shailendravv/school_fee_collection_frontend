import { HttpResponse } from "msw";
import { http } from "msw/http";
import { describe, expect, it, vi } from "vitest";

import { api, failure, server, tokenBody } from "@/test/server";

import {
  ApiError,
  onSignedOut,
  refreshSession,
  request,
  requestPage,
  setAccessToken,
} from "./client";

const bearer = (value: Request) => value.headers.get("authorization");

describe("request", () => {
  it("returns the data of the envelope and sends the token and app header", async () => {
    setAccessToken("access-1");
    let seen: Headers | undefined;
    server.use(
      http.get(api("/me"), ({ request: incoming }) => {
        seen = incoming.headers;
        return HttpResponse.json({ data: { id: 7 } });
      }),
    );

    await expect(request("/me")).resolves.toEqual({ id: 7 });
    expect(seen?.get("authorization")).toBe("Bearer access-1");
    expect(seen?.get("x-requested-with")).toBe("eduledger");
  });

  it("turns an error envelope into an ApiError with the server's message", async () => {
    server.use(http.post(api("/users"), () => failure(409, "EMAIL_TAKEN", "Already used.")));

    const error = await request("/users", { method: "POST", body: {} }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "EMAIL_TAKEN", status: 409, message: "Already used." });
  });

  it("explains a network failure", async () => {
    server.use(http.get(api("/me"), () => HttpResponse.error()));

    await expect(request("/me")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });

  it("explains a reply that did not come from the API", async () => {
    server.use(
      http.get(api("/me"), () => new HttpResponse("Internal Server Error", { status: 500 })),
    );

    await expect(request("/me")).rejects.toMatchObject({ code: "SERVER_UNREACHABLE", status: 500 });
  });

  it("refreshes once after a 401 and repeats the call with the new token", async () => {
    setAccessToken("stale");
    server.use(
      http.post(api("/auth/refresh"), () => HttpResponse.json(tokenBody({}, "fresh"))),
      http.get(api("/me"), ({ request: incoming }) =>
        bearer(incoming) === "Bearer fresh"
          ? HttpResponse.json({ data: { ok: true } })
          : failure(401, "TOKEN_EXPIRED"),
      ),
    );

    await expect(request("/me")).resolves.toEqual({ ok: true });
  });

  it("shares one refresh between calls that expire together", async () => {
    let refreshes = 0;
    server.use(
      http.post(api("/auth/refresh"), () => {
        refreshes += 1;
        return HttpResponse.json(tokenBody({}, "fresh"));
      }),
      http.get(api("/me"), ({ request: incoming }) =>
        bearer(incoming) === "Bearer fresh"
          ? HttpResponse.json({ data: 1 })
          : failure(401, "TOKEN_EXPIRED"),
      ),
    );

    await Promise.all([request("/me"), request("/me"), request("/me")]);

    expect(refreshes).toBe(1);
  });

  it("announces that the session ended when the refresh is refused", async () => {
    const ended = vi.fn();
    const stop = onSignedOut(ended);
    server.use(http.get(api("/me"), () => failure(401, "TOKEN_EXPIRED")));

    await expect(request("/me")).rejects.toMatchObject({ status: 401 });
    stop();

    expect(ended).toHaveBeenCalledOnce();
  });

  it("does not try to refresh when signing in fails", async () => {
    let refreshes = 0;
    server.use(
      http.post(api("/auth/refresh"), () => {
        refreshes += 1;
        return failure(401, "UNAUTHENTICATED");
      }),
      http.post(api("/auth/login"), () => failure(401, "INVALID_CREDENTIALS")),
    );

    await expect(
      request("/auth/login", { method: "POST", body: {}, auth: false }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(refreshes).toBe(0);
  });
});

describe("requestPage", () => {
  it("keeps the page counts alongside the rows", async () => {
    const meta = { page: 1, page_size: 20, total: 3 };
    server.use(http.get(api("/users"), () => HttpResponse.json({ data: [1, 2], meta })));

    await expect(requestPage("/users")).resolves.toEqual({ data: [1, 2], meta });
  });
});

describe("a deactivated account", () => {
  it("ends the session on the next call", async () => {
    const ended = vi.fn();
    const stop = onSignedOut(ended);
    server.use(http.get(api("/me"), () => failure(403, "ACCOUNT_INACTIVE")));

    await expect(request("/me")).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
    stop();

    expect(ended).toHaveBeenCalledOnce();
  });
});

describe("refreshSession", () => {
  it("holds a browser-wide lock, so two tabs cannot spend the same cookie", async () => {
    const lock = vi.fn((_name: string, run: () => Promise<unknown>) => run());
    vi.stubGlobal("navigator", { locks: { request: lock } });
    server.use(http.post(api("/auth/refresh"), () => HttpResponse.json(tokenBody())));

    await refreshSession();
    vi.unstubAllGlobals();

    expect(lock).toHaveBeenCalledWith("eduledger-refresh", expect.any(Function));
  });
});
