import { createAuthHooks } from "@ddfdb/client";

import { authClient } from "../auth-client";

export const { useDeleteAccount, useLoginFlow, useSignIn, useSignOut } =
  createAuthHooks(authClient);

export function useAuth() {
  const { data: session, isPending } = authClient.useSession();

  return {
    isAuthenticated: !!session,
    isPending,
    session,
  };
}
