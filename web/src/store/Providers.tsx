"use client";

import { Provider } from "react-redux";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import toast, { Toaster } from "react-hot-toast";
import { makeStore, type AppStore } from "./store";
import { hydrate } from "./slices/authSlice";
import { hydrateUI } from "./slices/uiSlice";
import { hydrateConfig } from "./slices/configSlice";

const AUTH_KEY = "smis.session";
const UI_KEY = "smis.ui";
const CONFIG_KEY = "smis.config";

function Persistence({ store }: { store: AppStore }) {
  useEffect(() => {
    try {
      const s = localStorage.getItem(AUTH_KEY);
      store.dispatch(hydrate(s ? JSON.parse(s) : null));
      const u = localStorage.getItem(UI_KEY);
      if (u) store.dispatch(hydrateUI(JSON.parse(u)));
      const c = localStorage.getItem(CONFIG_KEY);
      if (c) store.dispatch(hydrateConfig(JSON.parse(c)));
    } catch {
      store.dispatch(hydrate(null));
    }
    let prev = store.getState();
    return store.subscribe(() => {
      const next = store.getState();
      if (next.auth !== prev.auth && next.auth.hydrated) {
        if (next.auth.user) {
          localStorage.setItem(AUTH_KEY, JSON.stringify(next.auth.user));
          document.cookie = `smis_role=${next.auth.user.activeRole}; path=/; max-age=${60 * 60 * 12}; samesite=lax`;
        } else {
          localStorage.removeItem(AUTH_KEY);
          document.cookie = "smis_role=; path=/; max-age=0";
        }
      }
      if (next.ui !== prev.ui) {
        localStorage.setItem(UI_KEY, JSON.stringify(next.ui));
        // Theme and language apply inside the portals only; the public site is always light, English.
        if (isPortalPath(location.pathname)) {
          document.documentElement.classList.toggle("dark", next.ui.theme === "dark");
          document.documentElement.lang = next.ui.language;
          document.documentElement.dir = next.ui.language === "ur" ? "rtl" : "ltr";
        }
      }
      if (next.config !== prev.config) localStorage.setItem(CONFIG_KEY, JSON.stringify(next.config));
      prev = next;
    });
  }, [store]);
  return null;
}

export default function Providers({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) storeRef.current = makeStore();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // One toast per failing screen; the stale cached data (if any) stays on screen.
        queryCache: new QueryCache({
          onError: (_e, q) => toast.error("Couldn't load the latest data. Showing what we have — retry in a moment.", { id: `q-${String(q.queryKey[0])}` }),
        }),
        defaultOptions: {
          queries: { staleTime: 60_000, gcTime: 10 * 60_000, refetchOnWindowFocus: false, retry: 1 },
        },
      }),
  );
  return (
    <Provider store={storeRef.current}>
      <QueryClientProvider client={queryClient}>
        <Persistence store={storeRef.current} />
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3200,
            className: "!rounded-xl !border !border-line !bg-surface !text-foreground !shadow-lift !text-sm",
            success: { iconTheme: { primary: "#3E7A63", secondary: "#fff" } },
            error: { iconTheme: { primary: "#C0352B", secondary: "#fff" } },
          }}
        />
      </QueryClientProvider>
    </Provider>
  );
}

export const isPortalPath = (p: string) => /^\/(admin|teacher|parent|student|platform)(\/|$)/.test(p);
