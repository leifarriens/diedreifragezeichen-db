// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createAuthHooks } from "./create-auth-hooks";

interface AuthResponse {
  error: null | { message: string };
}

const signInRequest = {
  email: "listener@example.com",
  type: "sign-in" as const,
};
const signIn = {
  email: "listener@example.com",
  name: "listener",
  otp: "123456",
};

afterEach(cleanup);

function setup() {
  const sendVerificationOtp = vi
    .fn<(input: typeof signInRequest) => Promise<AuthResponse>>()
    .mockResolvedValue({ error: null });
  const signInEmailOtp = vi
    .fn<(input: typeof signIn) => Promise<AuthResponse>>()
    .mockResolvedValue({ error: null });
  const deleteUser = vi
    .fn<() => Promise<AuthResponse>>()
    .mockResolvedValue({ error: null });
  const signOut = vi
    .fn<() => Promise<AuthResponse>>()
    .mockResolvedValue({ error: null });
  const hooks = createAuthHooks({
    deleteUser,
    emailOtp: { sendVerificationOtp },
    signIn: { emailOtp: signInEmailOtp },
    signOut,
  });
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return {
    deleteUser,
    hooks,
    queryClient,
    sendVerificationOtp,
    signInEmailOtp,
    signOut,
    wrapper,
  };
}

describe("createAuthHooks", () => {
  it("signs out and clears the query cache when settled", async () => {
    const { hooks, queryClient, signOut, wrapper } = setup();
    const clear = vi.spyOn(queryClient, "clear");
    const hook = renderHook(() => hooks.useSignOut(), { wrapper });

    await act(async () => {
      await hook.result.current.mutateAsync();
    });

    expect(signOut).toHaveBeenCalledExactlyOnceWith();
    expect(clear).toHaveBeenCalledExactlyOnceWith();
  });

  it("surfaces account deletion errors and clears the query cache", async () => {
    const { deleteUser, hooks, queryClient, wrapper } = setup();
    deleteUser.mockResolvedValue({
      error: { message: "Could not delete account" },
    });
    const clear = vi.spyOn(queryClient, "clear");
    const hook = renderHook(() => hooks.useDeleteAccount(), { wrapper });

    await act(async () => {
      await expect(hook.result.current.mutateAsync()).rejects.toThrow(
        "Could not delete account. If your session has expired, sign out and sign back in before trying again.",
      );
    });

    expect(deleteUser).toHaveBeenCalledExactlyOnceWith();
    expect(clear).toHaveBeenCalledExactlyOnceWith();
  });
});
