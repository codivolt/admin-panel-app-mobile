import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { Store } from "../api/types";
import { useTheme } from "../context/ThemeContext";

interface Props {
  stores: Store[];
  onSelect: (store: Store) => Promise<void>;
  selecting?: boolean;
}

export function StorePicker({ stores, onSelect, selecting }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={styles.card}>
        <Text style={[styles.title, { color: colors.fg }]}>
          انتخاب مغازه
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          برای ادامه، مغازه‌ای که می‌خواهید در آن فعالیت کنید را انتخاب کنید.
        </Text>

        {stores.length === 0 ? (
          <Text style={[styles.empty, { color: colors.muted }]}>
            هیچ مغازه‌ای یافت نشد.
          </Text>
        ) : (
          stores.map((store) => (
            <Pressable
              key={store.id}
              onPress={() => onSelect(store)}
              disabled={selecting}
              style={({ pressed }) => [
                styles.item,
                {
                  backgroundColor: pressed ? colors.surface2 : colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.itemText, { color: colors.fg }]}>
                {store.name}
              </Text>
              {store.code ? (
                <Text style={[styles.itemCode, { color: colors.muted }]}>
                  {store.code}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}

        {selecting ? (
          <ActivityIndicator color={colors.primary} style={styles.spinner} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 8,
  },
  empty: {
    textAlign: "center",
    marginTop: 12,
  },
  item: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  itemText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "right",
  },
  itemCode: {
    fontSize: 12,
    textAlign: "right",
    marginTop: 2,
  },
  spinner: {
    marginTop: 8,
  },
});