export interface ThemeColors {
  primary: string;
  primary600: string;
  secondary: string;
  secondary600: string;
  accent: string;
  accent600: string;

  bg: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  fg: string;
  fgSoft: string;
  muted: string;
  mutedSoft: string;
  cardFrom: string;
  cardTo: string;
  sidebarFrom: string;
  sidebarTo: string;
  overlay: string;
  heroFrom: string;
  heroMid: string;
  heroTo: string;
  heroChipBg: string;
  heroChipBorder: string;

  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  violet: string;

  primarySoft: string;
  secondarySoft: string;
  accentSoft: string;
}

export const darkColors: ThemeColors = {
  // Brand
  primary: "#FF2D6F",
  primary600: "#D61454",
  secondary: "#22D3EE",
  secondary600: "#0891B2",
  accent: "#FFD43B",
  accent600: "#F59E0B",

  // Dark surfaces
  bg: "#06060A",
  surface: "#0C0C13",
  surface2: "#14141D",
  border: "#23232E",
  borderStrong: "#353540",
  fg: "#FAFAFF",
  fgSoft: "#D5D5E0",
  muted: "#9696A5",
  mutedSoft: "#6E6E7D",
  cardFrom: "#101018",
  cardTo: "#08080D",
  sidebarFrom: "#0B0B12",
  sidebarTo: "#06060A",
  overlay: "rgba(0,0,0,0.65)",
  heroFrom: "#1B0A11",
  heroMid: "#101018",
  heroTo: "#08080D",
  heroChipBg: "rgba(255,255,255,0.04)",
  heroChipBorder: "rgba(255,255,255,0.06)",

  // Status
  success: "#34D399",
  successBg: "rgba(16,185,129,0.12)",
  warning: "#FBBF24",
  warningBg: "rgba(245,158,11,0.12)",
  danger: "#F87171",
  dangerBg: "rgba(239,68,68,0.12)",
  info: "#22D3EE",
  violet: "#8B5CF6",

  primarySoft: "rgba(255,45,111,0.12)",
  secondarySoft: "rgba(34,211,238,0.12)",
  accentSoft: "rgba(255,212,59,0.12)",
};

export const lightColors: ThemeColors = {
  // Brand
  primary: "#FF2D6F",
  primary600: "#D61454",
  secondary: "#0891B2",
  secondary600: "#0E7490",
  accent: "#E9A00B",
  accent600: "#B45309",

  // Light surfaces
  bg: "#F4F5FA",
  surface: "#FFFFFF",
  surface2: "#EEF0F7",
  border: "#E1E4EE",
  borderStrong: "#C9CEDC",
  fg: "#14141C",
  fgSoft: "#3C3C4A",
  muted: "#6C6C7C",
  mutedSoft: "#9A9AAB",
  cardFrom: "#FFFFFF",
  cardTo: "#F7F8FC",
  sidebarFrom: "#FFFFFF",
  sidebarTo: "#F4F5FA",
  overlay: "rgba(12,12,22,0.45)",
  heroFrom: "#FFFFFF",
  heroMid: "#FFF3F7",
  heroTo: "#F6F7FB",
  heroChipBg: "rgba(255,45,111,0.05)",
  heroChipBorder: "rgba(255,45,111,0.14)",

  // Status
  success: "#059669",
  successBg: "rgba(5,150,105,0.12)",
  warning: "#D97706",
  warningBg: "rgba(217,119,6,0.12)",
  danger: "#DC2626",
  dangerBg: "rgba(220,38,38,0.10)",
  info: "#0E7490",
  violet: "#7C3AED",

  primarySoft: "rgba(255,45,111,0.10)",
  secondarySoft: "rgba(8,145,178,0.10)",
  accentSoft: "rgba(233,160,11,0.14)",
};

/** Default palette, kept for code paths that do not read the theme context. */
export const colors = darkColors;

export const splashGradient = [
  "#ff2d6f",
  "#ff8a3d",
  "#ffd43b",
  "#a3e635",
  "#22d3ee",
  "#a78bfa",
  "#ff2d6f",
] as const;

export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  full: 9999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  tint: {
    shadowColor: "#FF2D6F",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
};
