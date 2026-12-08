import { http } from "msw/http";
import { describe, expect, it } from "vitest";

import { api, server } from "@/test/server";
import { pageBody } from "@/test/staff";

import { query, requestAll } from "./query";

/** Serves the given pages and records which were asked for. */
function pages(total: number, ...sizes: number[]) {
  const asked: string[] = [];
  server.use(
    http.get(api("/classes"), ({ request }) => {
      const page = new URL(request.url).searchParams.get("page") ?? "";
      asked.push(page);
      const size = sizes[Number(page) - 1] ?? 0;
      return pageBody(
        Array.from({ length: size }, (_, index) => `${page}:${index}`),
        total,
      );
    }),
  );
  return asked;
}

describe("requestAll", () => {
  it("reads every page of a long list", async () => {
    const asked = pages(150, 100, 50);

    await expect(requestAll("/classes")).resolves.toHaveLength(150);
    expect(asked).toEqual(["1", "2"]);
  });

  it("stops when a page comes back empty", async () => {
    const asked = pages(150, 100);

    await expect(requestAll("/classes")).resolves.toHaveLength(100);
    expect(asked).toEqual(["1", "2"]);
  });
});

describe("query", () => {
  it("leaves out values that are not set", () => {
    expect(query({ q: "", class_id: undefined, page: 2 })).toBe("?page=2");
    expect(query({})).toBe("");
  });
});
