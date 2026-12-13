import { Lalezar_400Regular } from "@expo-google-fonts/lalezar";
import { useFonts } from "expo-font";

import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import type { LinkingOptions, Theme } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  I18nManager,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Drawer } from "react-native-drawer-layout";

import { ThemeSwitchOverlay } from "./src/components/ThemeSwitchOverlay";
import { ToastHost } from "./src/components/Toast";
import { SidebarContent } from "./src/components/SidebarDrawer";
import { BottomTabBar } from "./src/components/BottomTabBar";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { StoreProvider, useStore } from "./src/context/StoreContext";
import { SidebarProvider, useSidebar } from "./src/context/SidebarContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { RootNavigator } from "./src/navigation/RootNavigator";
import type { RootStackParamList } from "./src/navigation/types";
import { LoginScreen } from "./src/screens/LoginScreen";
import { StorePicker } from "./src/components/StorePicker";

I18nManager.allowRTL(true);
I18nManager.forceRTL(false);

const navRef = createNavigationContainerRef<RootStackParamList>();

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    Platform.OS === "web" && typeof window !== "undefined"
      ? window.location.origin
      : "rollchi-admin://",
  ],
  config: {
    initialRouteName: "Dashboard",
    screens: {
      Dashboard: "dashboard",
      Stores: "stores",
      Categories: "categories",
      Brands: "brands",
      Warehouses: "warehouses",
      WarehouseCreate: "warehouses/new",
      WarehouseEdit: "warehouses/:id/edit",
      WarehouseDetail: "warehouses/:id",
      Orders: "orders",
      Discounts: "discounts",
      Delivery: "delivery",
      Payments: "payments",
      Products: "products",
      Users: "users",
      Articles: "articles",
      Notifications: "notifications",
      AuditLogs: "audit-logs",
      FeaturedProducts: "featured-products",
      Referral: "referral",
      More: "more",
      CategoryCreate: "categories/new",
      CategoryEdit: "categories/:id/edit",
      CategoryAttributes: "categories/:categoryId/attributes",
      BrandCreate: "brands/new",
      BrandEdit: "brands/:id/edit",
      OrderDetails: "orders/:id",
      DiscountCreate: "discounts/new",
      DiscountEdit: "discounts/:id/edit",
      DeliveryCreate: "delivery/new",
      DeliveryEdit: "delivery/:id/edit",
      PaymentCreate: "payments/new",
      PaymentEdit: "payments/:id/edit",
      ArticleCreate: "articles/new",
      ArticleEdit: "articles/:id/edit",
    },
  },
};

function AppWithDrawer() {
  const sidebar = useSidebar();
  const { colors } = useTheme();
  return (
    <Drawer
      open={sidebar.isOpen}
      onOpen={sidebar.open}
      onClose={sidebar.close}
      drawerPosition="right"
      drawerType="front"
      drawerStyle={styles.drawer}
      style={Platform.OS === "web" ? styles.drawerRoot : undefined}
      renderDrawerContent={() => <SidebarContent />}
    >
      <View style={{ flex: 1 }}>
        <RootNavigator />
        <BottomTabBar />
      </View>
    </Drawer>
  );
}

function Root() {
  const { token, loading } = useAuth();
  const { loading: storeLoading, isSuperAdmin, selectedStore, stores, selectStore } =
    useStore();
  const { colors, isDark } = useTheme();
  const [selectingStore, setSelectingStore] = React.useState(false);

  const navTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.bg,
        card: colors.surface,
        text: colors.fg,
        border: colors.border,
        notification: colors.primary,
      },
    };
  }, [colors, isDark]);

  // On web, never leave an authenticated session parked on the login URL.
  // This covers browser back/forward restoring `/login` from history.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined" || !token) return;
    if (window.location.pathname === "/login" || window.location.pathname === "/") {
      window.history.replaceState(window.history.state, "", "/dashboard");
    }
  }, [token]);

  if (loading || storeLoading) {
    return <View style={[styles.splash, { backgroundColor: colors.bg }]} />;
  }

  if (!token) return <LoginScreen />;

  if (isSuperAdmin && !selectedStore) {
    return (
      <StorePicker
        stores={stores}
        selecting={selectingStore}
        onSelect={async (store) => {
          setSelectingStore(true);
          try {
            await selectStore(store);
          } finally {
            setSelectingStore(false);
          }
        }}
      />
    );
  }

  return (
    <NavigationContainer ref={navRef} linking={linking} theme={navTheme}>
      <SidebarProvider>
        <AppWithDrawer />
      </SidebarProvider>
    </NavigationContainer>
  );
}

function Shell({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { colors, isDark } = useTheme();

  if (!fontsLoaded) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.app}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Root />
      <ToastHost />
      <ThemeSwitchOverlay />
    </View>
  );
}

export default function App() {
  // On web the off-canvas drawer and page content must be clipped to the
  // viewport, otherwise the drawer's translated layer extends the document
  // and the whole page gets horizontal/vertical scrollbars.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;

    const { documentElement: html, body } = document;
    html.setAttribute("lang", "fa");
    html.style.height = "100%";
    html.style.overflow = "hidden";
    body.style.height = "100%";
    body.style.margin = "0";
    body.style.overflow = "hidden";

    const root =
      document.getElementById("root") ??
      (body.firstElementChild as HTMLElement | null);
    if (root) {
      root.style.height = "100%";
      root.style.overflow = "hidden";
    }
  }, []);

  const [fontsLoaded] = useFonts({
    Lalezar_400Regular,
    Vazirmatn_300Light: require("./assets/fonts/Vazirmatn-FD-Light.ttf"),
    Vazirmatn_400Regular: require("./assets/fonts/Vazirmatn-FD-Regular.ttf"),
    Vazirmatn_500Medium: require("./assets/fonts/Vazirmatn-FD-Medium.ttf"),
    Vazirmatn_600SemiBold: require("./assets/fonts/Vazirmatn-FD-SemiBold.ttf"),
    Vazirmatn_700Bold: require("./assets/fonts/Vazirmatn-FD-Bold.ttf"),
    Vazirmatn_800ExtraBold: require("./assets/fonts/Vazirmatn-FD-ExtraBold.ttf"),
    Vazirmatn_900Black: require("./assets/fonts/Vazirmatn-FD-Black.ttf"),
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <StoreProvider>
            <Shell fontsLoaded={fontsLoaded} />
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
  },
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  // Clip the drawer's off-canvas layer so it can't create page scroll.
  drawerRoot: {
    flex: 1,
    overflow: "hidden",
  },
  drawer: {
    width: 300,
  },
});
