import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

type Ctx = { token: string | null; setToken: (t: string | null) => void };
const SessionCtx = createContext<Ctx>({ token: null, setToken: () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, set] = useState<string | null>(() => localStorage.getItem("token"));
  const setToken = (t: string | null) => {
    // Any account change invalidates the cached profile.
    localStorage.removeItem("me");
    if (t) localStorage.setItem("token", t);
    else localStorage.removeItem("token");
    set(t);
  };
  return <SessionCtx.Provider value={{ token, setToken }}>{children}</SessionCtx.Provider>;
}

type Me = NonNullable<ReturnType<typeof useQuery<typeof api.auth.me>>>;
const cachedMe = (): Me | undefined => {
  try { return JSON.parse(localStorage.getItem("me") ?? "null") ?? undefined; } catch { return undefined; }
};

export function useSession() {
  const { token, setToken } = useContext(SessionCtx);
  const live = useQuery(api.auth.me, { token: token ?? undefined });
  // Render instantly from the last known profile while the server round-trip is in flight.
  const me = live === undefined && token ? cachedMe() : live;

  useEffect(() => {
    if (live) localStorage.setItem("me", JSON.stringify(live));
    else if (live === null) localStorage.removeItem("me");
  }, [live]);

  const logoutM = useMutation(api.auth.logout);
  const logout = async () => {
    const t = token;
    setToken(null);
    if (t) await logoutM({ token: t });
  };
  return { token, setToken, me, logout };
}

/** Token for authenticated calls; screens using this are only mounted when logged in. */
export function useToken() {
  return useContext(SessionCtx).token!;
}
