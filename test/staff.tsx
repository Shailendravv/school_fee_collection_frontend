import { render } from "@testing-library/react";
import { HttpResponse } from "msw";
import { http } from "msw/http";

import { SessionProvider } from "@/components/auth/session-provider";
import { StaffShell } from "@/components/staff/staff-shell";
import type { Role } from "@/lib/api/client";

import { api, server, tokenBody } from "./server";

export const signedInAs = (role: Role) =>
  server.use(
    http.post(api("/auth/refresh"), () =>
      HttpResponse.json(tokenBody({ role, full_name: `Sample ${role}` })),
    ),
  );

export const renderStaff = (screen: React.ReactNode) =>
  render(
    <SessionProvider>
      <StaffShell>{screen}</StaffShell>
    </SessionProvider>,
  );

export const pageBody = <T,>(data: T[], total = data.length, page = 1) =>
  HttpResponse.json({ data, meta: { page, page_size: 20, total } });

/** Answer a GET with a list. */
export const serves = <T,>(path: string, rows: T[]) =>
  server.use(http.get(api(path), () => pageBody(rows)));

/** Record the bodies sent to a path, and answer with `reply`. */
export function records(method: "post" | "patch", path: string, reply: object, status = 200) {
  const sent: unknown[] = [];
  server.use(
    http[method](api(path), async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json({ data: reply }, { status });
    }),
  );
  return sent;
}
