import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { darkColors, lightColors, type ThemeColors } from "../theme";

export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "rollchi_admin_theme";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  /** True while a mode change is being applied (the heavy re-render). */
  isSwitching: boolean;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

/** How long the indicator stays up after the new theme is applied. */
const SWITCH_INDICATOR_MS = 450;

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [isSwitching, setIsSwitching] = useState(false);
  const modeRef = useRef<ThemeMode>("dark");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark") {
        modeRef.current = stored;
        setModeState(stored);
      }
    })();
  }, []);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  const setMode = useCallback((next: ThemeMode) => {
    if (next === modeRef.current) return;
    modeRef.current = next;

    // Show the indicator first, then let a frame pass so it is painted
    // before the whole tree re-renders with the new colors.
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setIsSwitching(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setModeState(next);
        void AsyncStorage.setItem(STORAGE_KEY, next);
        hideTimer.current = setTimeout(
          () => setIsSwitching(false),
          SWITCH_INDICATOR_MS,
        );
      });
    });
  }, []);

  const toggle = useCallback(() => {
    setMode(modeRef.current === "dark" ? "light" : "dark");
  }, [setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? darkColors : lightColors,
      isSwitching,
      setMode,
      toggle,
    }),
    [mode, isSwitching, setMode, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
