import { HttpResponse } from "msw";
import { http } from "msw/http";
import { setupServer } from "msw/node";

import type { User } from "@/lib/api/client";

export const api = (path: string) => `http://localhost:3000/api/v1${path}`;

export const sampleUser: User = {
  id: 7,
  email: "sample.cashier@example.test",
  full_name: "Sample Cashier",
  role: "cashier",
  must_change_password: false,
};

export const tokenBody = (user: Partial<User> = {}, token = "access-1") => ({
  data: {
    access_token: token,
    token_type: "bearer",
    expires_in: 900,
    user: { ...sampleUser, ...user },
  },
});

export const failure = (status: number, code: string, message = code) =>
  HttpResponse.json({ error: { code, message, details: {} } }, { status });

/** By default nobody is signed in. */
export const server = setupServer(
  http.post(api("/auth/refresh"), () => failure(401, "UNAUTHENTICATED")),
);
