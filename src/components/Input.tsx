import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TextInput as RNTextInput, View } from "react-native";

import { Text, TextInput } from "./Typography";
import { useTheme } from "../context/ThemeContext";
import { radius, spacing } from "../theme";

interface InputProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  keyboardType?: any;
  secureTextEntry?: boolean;
  multiline?: boolean;
  editable?: boolean;
  maxLength?: number;
  autoCapitalize?: any;
  style?: any;
  inputStyle?: any;
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({
  value,
  onChangeText,
  placeholder,
  icon,
  keyboardType,
  secureTextEntry,
  multiline,
  editable,
  maxLength,
  autoCapitalize,
  style,
  inputStyle,
  label,
  hint,
  error,
}: InputProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={[styles.label, { color: colors.muted }]}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          { borderColor: colors.border, backgroundColor: colors.surface2 },
          multiline && styles.multilineWrap,
          error && { borderColor: colors.danger },
        ]}
      >
        {icon ? <Ionicons name={icon} size={18} color={colors.muted} /> : null}
        <TextInput
          style={[styles.input, { color: colors.fg }, multiline && styles.multilineInput, inputStyle]}
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          editable={editable}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          placeholderTextColor={colors.muted}
        />
      </View>
      {hint ? <Text style={[styles.hint, { color: colors.mutedSoft }]}>{hint}</Text> : null}
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 12, fontWeight: "600", marginBottom: 2 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: undefined,
    backgroundColor: undefined,
    paddingHorizontal: 12,
  },
  multilineWrap: { alignItems: "flex-start", paddingVertical: 8 },
  input: { flex: 1, paddingVertical: 0, fontSize: 13 },
  multilineInput: { minHeight: 74, textAlignVertical: "top" },
  hint: { fontSize: 10.5, lineHeight: 16, marginTop: 2 },
  error: { fontSize: 10.5, lineHeight: 16, marginTop: 2 },
});
