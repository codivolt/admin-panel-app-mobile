import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { notifyError, toast } from "../components/Toast";
import { Text } from "../components/Typography";
import { Input } from "../components/Input";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { PrimaryButton } from "../components/PrimaryButton";
import { radius, shadow, spacing, splashGradient, type ThemeColors } from "../theme";

export function LoginScreen() {
  const { login } = useAuth();
  const { colors, isDark, toggle } = useTheme();
  const styles = createStyles(colors);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();

  const onSubmit = async () => {
    if (phone.trim().length < 10) {
      toast.error("شماره موبایل معتبر نیست");
      return;
    }
    if (!password.trim()) {
      toast.error("رمز عبور الزامی است");
      return;
    }
    setBusy(true);
    try {
      await login(phone.trim(), password.trim());
    } catch (e) {
      notifyError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={isDark ? ["#1a0a12", colors.bg] : ["#FFF2F6", colors.bg]}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={splashGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.topSplash, { top: insets.top }]}
      />
      <View style={styles.glow1} />
      <View style={styles.glow2} />

      <Pressable
        style={[styles.themeToggle, { top: insets.top + 12 }]}
        onPress={toggle}
        accessibilityLabel={isDark ? "حالت روشن" : "حالت تاریک"}
      >
        <Ionicons
          name={isDark ? "sunny-outline" : "moon-outline"}
          size={18}
          color={colors.muted}
        />
      </Pressable>

      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.brandBlock}>
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoRing}
          >
            <View style={styles.logoInner}>
              <Image
                source={require("../../assets/rollchi-logo.webp")}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          </LinearGradient>
          <Text display style={styles.brand}>رولچی</Text>
          <Text style={styles.brandSub}>پنل مدیریت</Text>
        </View>

        <View style={styles.card}>
          <LinearGradient
            colors={["rgba(255,45,111,0.10)", "rgba(34,211,238,0.05)", "transparent"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.2, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 0 }}
            style={styles.cardRim}
          />
          <Text display style={styles.cardTitle}>ورود به پنل</Text>
          <Text style={styles.cardSub}>برای ادامه وارد حساب کاربری شوید</Text>

          <Input
            label="شماره موبایل"
            icon="call-outline"
            placeholder="09xxxxxxxxx"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Input
            label="رمز عبور"
            icon="lock-closed-outline"
            placeholder="رمز عبور"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <PrimaryButton label="ورود" onPress={onSubmit} loading={busy} disabled={busy} style={{ marginTop: spacing.sm }} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  themeToggle: {
    position: "absolute",
    left: spacing.lg,
    width: 38,
    height: 38,
    borderRadius: radius.lg,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  inner: { flex: 1, justifyContent: "center", padding: spacing.xl },
  topSplash: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
  },
  glow1: {
    position: "absolute",
    top: -60,
    right: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,45,111,0.12)",
  },
  glow2: {
    position: "absolute",
    bottom: -40,
    left: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(34,211,238,0.08)",
  },
  brandBlock: { alignItems: "center", marginBottom: spacing.xxl },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: 30,
    padding: 2,
    marginBottom: spacing.md,
    ...shadow.tint,
  },
  logoInner: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: {
    width: 80,
    height: 80,
  },
  brand: { fontSize: 40, lineHeight: 46 },
  brandSub: { color: colors.muted, fontSize: 14, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    overflow: "hidden",
    ...shadow.card,
  },
  cardRim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.9,
  },
  cardTitle: { fontSize: 24, lineHeight: 30 },
  cardSub: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: spacing.lg },
});