import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "../context/ThemeContext";
import { radius, shadow, spacing, type ThemeColors } from "../theme";
import { Text } from "./Typography";

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children: React.ReactNode;
  /** Sticky actions rendered below the scrollable body. */
  footer?: React.ReactNode;
  /** Wrap the body in a ScrollView. Disable when children scroll by themselves. */
  scrollable?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const HIDDEN_OFFSET = 90;

export function BottomSheetModal({
  visible,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  scrollable = true,
  contentContainerStyle,
}: BottomSheetModalProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(visible);

  const translateY = useRef(new Animated.Value(HIDDEN_OFFSET)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: HIDDEN_OFFSET,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [visible, mounted, translateY, backdropOpacity]);

  useEffect(() => {
    if (!mounted || !visible) return;
    translateY.setValue(HIDDEN_OFFSET);
    backdropOpacity.setValue(0);
    contentOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        stiffness: 230,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 280,
        delay: 70,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [mounted, visible, translateY, backdropOpacity, contentOpacity]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dy > 6 && gestureState.vy > 0.3,
      onPanResponderMove: (_, gestureState) => {
        translateY.setValue(Math.max(0, gestureState.dy));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 110 || gestureState.vy > 0.9) {
          onCloseRef.current();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            damping: 22,
            stiffness: 260,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <BlurView
            tint={isDark ? "dark" : "light"}
            intensity={26}
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <Pressable
            style={[StyleSheet.absoluteFill, styles.backdropShade]}
            onPress={onClose}
          />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardWrap}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                transform: [{ translateY }],
                paddingBottom: insets.bottom + spacing.md,
              },
            ]}
          >
            <BlurView
              tint={isDark ? "dark" : "light"}
              intensity={40}
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.sheetTint} />
            <LinearGradient
              colors={[colors.primary, colors.accent]}
              start={{ x: 1, y: 0 }}
              end={{ x: 0, y: 0 }}
              style={styles.topRim}
            />

            <View {...panResponder.panHandlers} style={styles.grabZone}>
              <View style={styles.handle} />
            </View>

            <Animated.View style={{ opacity: contentOpacity }}>
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  {icon ? (
                    <LinearGradient
                      colors={[colors.primary, colors.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.headerIcon}
                    >
                      <Ionicons name={icon} size={19} color="#fff" />
                    </LinearGradient>
                  ) : null}
                  <View style={styles.headerText}>
                    <Text style={styles.title}>{title}</Text>
                    {subtitle ? (
                      <Text style={styles.subtitle}>{subtitle}</Text>
                    ) : null}
                  </View>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="بستن"
                >
                  <Ionicons name="close" size={17} color={colors.fgSoft} />
                </Pressable>
              </View>
            </Animated.View>

            <Animated.View style={[styles.body, { opacity: contentOpacity }]}>
              {scrollable ? (
                <ScrollView
                  style={styles.scroll}
                  contentContainerStyle={[styles.content, contentContainerStyle]}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>
              ) : (
                <View style={[styles.content, contentContainerStyle]}>
                  {children}
                </View>
              )}
            </Animated.View>

            {footer ? (
              <Animated.View style={[styles.footer, { opacity: contentOpacity }]}>
                {footer}
              </Animated.View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "flex-end",
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: isDark ? "rgba(4,4,9,0.55)" : "rgba(18,18,30,0.3)",
    },
    backdropShade: {
      backgroundColor: isDark ? "rgba(4,4,9,0.35)" : "rgba(18,18,30,0.12)",
    },
    keyboardWrap: {
      width: "100%",
      justifyContent: "flex-end",
    },
    sheet: {
      width: "100%",
      maxHeight: "88%",
      backgroundColor: isDark ? "rgba(15,15,24,0.86)" : "rgba(255,255,255,0.92)",
      borderTopLeftRadius: radius.xxl,
      borderTopRightRadius: radius.xxl,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: colors.borderStrong,
      overflow: "hidden",
      ...shadow.card,
    },
    sheetTint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: isDark ? "rgba(11,11,18,0.45)" : "rgba(255,255,255,0.35)",
    },
    topRim: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 2,
      opacity: 0.9,
    },
    grabZone: {
      paddingTop: 9,
      paddingBottom: 5,
      alignItems: "center",
    },
    handle: {
      width: 46,
      height: 5,
      borderRadius: 3,
      backgroundColor: isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)",
    },
    header: {
      flexDirection: "row-reverse",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xs,
      paddingBottom: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)",
    },
    headerLeft: {
      flex: 1,
      flexDirection: "row-reverse",
      alignItems: "center",
      gap: 10,
    },
    headerIcon: {
      width: 40,
      height: 40,
      borderRadius: radius.lg,
      alignItems: "center",
      justifyContent: "center",
      ...shadow.tint,
    },
    headerText: {
      flexShrink: 1,
    },
    title: {
      color: colors.fg,
      fontSize: 17,
      fontWeight: "900",
      textAlign: "right",
    },
    subtitle: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "600",
      marginTop: 2,
      textAlign: "right",
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDark ? "rgba(255,255,255,0.06)" : colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    body: {
      flexShrink: 1,
    },
    scroll: {
      flexGrow: 0,
      flexShrink: 1,
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.xs,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      backgroundColor: isDark ? "rgba(11,11,18,0.35)" : "rgba(255,255,255,0.6)",
    },
  });
