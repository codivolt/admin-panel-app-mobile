import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";

import { Text } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing } from "../theme";

interface ImagePickerFieldProps {
  imageUri?: string | null;
  onPress?: () => void;
  label?: string;
  hint?: string;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: any;
  placeholderColors?: [string, string];
}

export function ImagePickerField({
  imageUri,
  onPress,
  label = "افزودن تصویر",
  hint,
  loading = false,
  icon = "image-outline",
  style,
  placeholderColors = ["rgba(255,45,111,0.16)", "rgba(34,211,238,0.08)"],
}: ImagePickerFieldProps) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={[styles.container, style]}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
      ) : (
        <LinearGradient
          colors={placeholderColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.placeholder}
        >
          <View style={styles.placeholderIcon}>
            <Ionicons name={icon} size={26} color={colors.primary} />
          </View>
          <Text style={styles.placeholderTitle}>{label}</Text>
          {hint ? <Text style={styles.placeholderHint}>{hint}</Text> : null}
        </LinearGradient>
      )}
      {loading ? (
        <View style={styles.overlay}>
          <ActivityIndicator color="#fff" />
          <Text style={styles.overlayText}>در حال آپلود…</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.xl,
    overflow: "hidden",
    ...shadow.card,
  },
  image: { width: "100%", height: "100%" },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: spacing.md,
  },
  placeholderIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderTitle: { fontSize: 13, fontWeight: "800" },
  placeholderHint: { fontSize: 11, opacity: 0.8 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  overlayText: { color: "#fff", fontSize: 12, fontWeight: "700" },
});
