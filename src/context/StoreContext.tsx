import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  createStore as apiCreateStore,
  getStores,
  JUST_LOGGED_IN_KEY,
  STORE_KEY,
} from "../api/client";
import type { Store } from "../api/types";
import { useAuth } from "./AuthContext";

interface StoreContextValue {
  stores: Store[];
  selectedStore: Store | null;
  loading: boolean;
  isSuperAdmin: boolean;
  selectStore: (store: Store) => Promise<void>;
  refreshStores: () => Promise<void>;
  createStore: (data: {
    name: string;
    code?: string;
    phone?: string;
    address?: string;
    isActive?: boolean;
  }) => Promise<Store>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { token, user, loading: authLoading } = useAuth();
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = user?.role === "super_admin";

  const chooseStore = useCallback(
    async (list: Store[], savedId?: string | null) => {
      const preferredId = isSuperAdmin ? savedId : user?.storeId ?? savedId;
      // مدیر کل باید پس از هر لاگین مغازهٔ فعال را انتخاب کند.
      // کلید just-logged-in نشان می‌دهد که کاربر همین الان وارد شده است.
      const justLoggedIn = await AsyncStorage.getItem(JUST_LOGGED_IN_KEY);
      if (
        isSuperAdmin &&
        (justLoggedIn === "1" ||
          !savedId ||
          !list.find((s) => s.id === savedId))
      ) {
        await AsyncStorage.removeItem(STORE_KEY);
        await AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
        setSelectedStore(null);
        return;
      }
      const next =
        list.find((store) => store.id === preferredId) ??
        (!isSuperAdmin
          ? list.find((store) => store.id === user?.storeId)
          : undefined) ??
        list[0] ??
        null;

      if (next) {
        await AsyncStorage.setItem(STORE_KEY, next.id);
      } else {
        await AsyncStorage.removeItem(STORE_KEY);
      }
      setSelectedStore(next);
    },
    [isSuperAdmin, user?.storeId],
  );

  const load = useCallback(async () => {
    if (authLoading) {
      setLoading(true);
      return;
    }
    if (!token) {
      setStores([]);
      setSelectedStore(null);
      await AsyncStorage.removeItem(STORE_KEY);
      await AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
      setLoading(false);
      return;
    }
    if (!user) {
      setLoading(true);
      return;
    }

    setLoading(true);
    try {
      const [list, savedId] = await Promise.all([
        getStores(),
        AsyncStorage.getItem(STORE_KEY),
      ]);
      setStores(list);
      await chooseStore(list, savedId);
    } catch {
      setStores([]);
      setSelectedStore(null);
    } finally {
      setLoading(false);
    }
  }, [authLoading, chooseStore, token, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectStore = async (store: Store) => {
    await AsyncStorage.setItem(STORE_KEY, store.id);
    await AsyncStorage.removeItem(JUST_LOGGED_IN_KEY);
    setSelectedStore(store);
  };

  const refreshStores = async () => {
    const list = await getStores();
    const savedId = await AsyncStorage.getItem(STORE_KEY);
    setStores(list);
    await chooseStore(list, savedId);
  };

  const createStore = async (data: {
    name: string;
    code?: string;
    phone?: string;
    address?: string;
    isActive?: boolean;
  }) => {
    const store = await apiCreateStore(data);
    const list = await getStores();
    setStores(list);
    await selectStore(store);
    return store;
  };

  return (
    <StoreContext.Provider
      value={{
        stores,
        selectedStore,
        loading,
        isSuperAdmin,
        selectStore,
        refreshStores,
        createStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
}
