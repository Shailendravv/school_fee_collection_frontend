"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  ApiError,
  onSignedOut,
  refreshSession,
  request,
  setAccessToken,
  type TokenData,
  type User,
} from "@/lib/api/client";
import type { ChangePasswordValues, LoginValues } from "@/lib/schemas/auth";

export type SessionState =
  | { status: "loading" }
  | { status: "unreachable" }
  /** `chosen` is true after pressing Sign out, so the next person starts on a clean page. */
  | { status: "signed-out"; chosen: boolean }
  | { status: "signed-in"; user: User };

interface Session {
  state: SessionState;
  signIn: (values: LoginValues) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (values: ChangePasswordValues) => Promise<void>;
  /** After an admin edits their own name or email. */
  profileChanged: (user: User) => void;
  retry: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider.");
  return session;
}

function stateAfterFailedRestore(error: unknown): SessionState {
  const refused = error instanceof ApiError && (error.status === 401 || error.status === 403);
  return refused ? { status: "signed-out", chosen: false } : { status: "unreachable" };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Only fill in the answer if nothing else (such as a sign-in) has happened meanwhile.
    const settle = (next: SessionState) =>
      setState((current) => (current.status === "loading" ? next : current));
    refreshSession()
      .then((data) => settle({ status: "signed-in", user: data.user }))
      .catch((error: unknown) => settle(stateAfterFailedRestore(error)));
  }, [attempt]);

  useEffect(() => onSignedOut(() => setState({ status: "signed-out", chosen: false })), []);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((count) => count + 1);
  }, []);

  const signIn = useCallback(async (values: LoginValues) => {
    const data = await request<TokenData>("/auth/login", {
      method: "POST",
      body: values,
      auth: false,
    });
    setAccessToken(data.access_token);
    setState({ status: "signed-in", user: data.user });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      // Already signed out on the server is as good as success; anything else is not.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    setAccessToken(null);
    setState({ status: "signed-out", chosen: true });
  }, []);

  const changePassword = useCallback(async (values: ChangePasswordValues) => {
    await request("/auth/password", {
      method: "POST",
      body: {
        current_password: values.current_password,
        new_password: values.new_password,
      },
    });
    setState((current) =>
      current.status === "signed-in"
        ? { status: "signed-in", user: { ...current.user, must_change_password: false } }
        : current,
    );
  }, []);

  const profileChanged = useCallback((user: User) => {
    setState((current) =>
      current.status === "signed-in" ? { status: "signed-in", user } : current,
    );
  }, []);

  const session = useMemo(
    () => ({ state, signIn, signOut, changePassword, profileChanged, retry }),
    [state, signIn, signOut, changePassword, profileChanged, retry],
  );

  return <SessionContext value={session}>{children}</SessionContext>;
}
