import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";

import {
  clearToken,
  getMe,
  getToken,
  login as apiLogin,
  setToken,
  setUnauthorizedHandler,
} from "../api/client";
import type { AuthResponse, User } from "../api/types";
import { JUST_LOGGED_IN_KEY, STORE_KEY } from "../api/client";

interface AuthContextValue {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearToken();
      void AsyncStorage.removeItem(STORE_KEY);
      void AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
      setTokenState(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    (async () => {
      const stored = await getToken();
      setTokenState(stored);
      if (stored) {
        try {
          setUser(await getMe());
        } catch {}
      }
      setLoading(false);
    })();
  }, []);

  // Keep the auth state in sync on web. Browser back/forward can restore a
  // frozen (bfcache) login page even though a valid token still exists, and
  // another tab may have logged in or out. Re-read the token whenever the
  // page becomes visible again so the login form can never be shown while a
  // token is present.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    let alive = true;

    const sync = async () => {
      const stored = await getToken();
      if (!alive) return;
      if (stored) {
        setTokenState(stored);
        if (window.location.pathname === "/login") {
          window.history.replaceState(window.history.state, "", "/dashboard");
        }
      } else {
        setTokenState(null);
        setUser(null);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "rollchi_admin_token") void sync();
    };
    const onPageShow = () => void sync();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void sync();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const login = async (phone: string, password: string) => {
    await AsyncStorage.removeItem(STORE_KEY);
    await AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
    const result: AuthResponse = await apiLogin(phone, password);
    await setToken(result.access_token);
    if (Platform.OS === "web" && typeof window !== "undefined") {
      // Replace the login history entry so the browser Back button can never
      // bring an authenticated user back to the login page.
      window.history.replaceState(window.history.state, "", "/dashboard");
    }
    setTokenState(result.access_token);
    await AsyncStorage.setItem(JUST_LOGGED_IN_KEY, "1");
    setUser(result.user ?? null);
    try {
      setUser(await getMe());
    } catch {}
  };

  const logout = async () => {
    await clearToken();
    await AsyncStorage.removeItem(STORE_KEY);
    await AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.history.replaceState(window.history.state, "", "/login");
    }
    setTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}