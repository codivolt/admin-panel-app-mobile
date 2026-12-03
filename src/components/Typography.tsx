import React from "react";
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextProps,
  type TextInputProps,
} from "react-native";

import { useTheme } from "../context/ThemeContext";

export function Text({
  style,
  display,
  ...props
}: TextProps & { display?: boolean }) {
  const { colors } = useTheme();
  return (
    <RNText
      {...props}
      style={[
        {
          fontFamily: display ? "Lalezar_400Regular" : "Vazirmatn_400Regular",
          color: colors.fg,
          textAlign: "right",
          writingDirection: "rtl",
        },
        style,
      ]}
    />
  );
}

export function TextInput({ style, ...props }: TextInputProps) {
  const { colors } = useTheme();
  return (
    <RNTextInput
      placeholderTextColor={props.placeholderTextColor ?? colors.muted}
      style={[
        {
          fontFamily: "Vazirmatn_400Regular",
          color: colors.fg,
          textAlign: "right",
          writingDirection: "rtl",
        },
        style,
      ]}
      {...props}
    />
  );
}

// Kept so imports of a shared style sheet stay valid if one is needed later.
export const typographyStyles = StyleSheet.create({});
