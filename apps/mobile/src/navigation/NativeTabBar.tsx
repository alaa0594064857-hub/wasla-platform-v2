import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type WaslaTab =
  | "home"
  | "shops"
  | "business"
  | "trade"
  | "messages"
  | "ai";

type Props = {
  activeTab: WaslaTab;
  onSelect: (tab: WaslaTab) => void;
  rtl: boolean;
};

const tabs: Array<{ id: WaslaTab; icon: string; ar: string; en: string }> = [
  { id: "home", icon: "⌂", ar: "الرئيسية", en: "Home" },
  { id: "shops", icon: "▦", ar: "المتاجر", en: "Shops" },
  { id: "business", icon: "▤", ar: "الأعمال", en: "Business" },
  { id: "trade", icon: "⇄", ar: "التجارة", en: "Trade" },
  { id: "messages", icon: "✉", ar: "الرسائل", en: "Messages" },
  { id: "ai", icon: "✧", ar: "وصلة AI", en: "WASLA AI" },
];

export default function NativeTabBar({ activeTab, onSelect, rtl }: Props) {
  return (
    <View accessibilityRole="tablist" style={[styles.bar, rtl && styles.rtl]}>
      {tabs.map((tab) => {
        const selected = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={rtl ? tab.ar : tab.en}
            onPress={() => onSelect(tab.id)}
            style={({ pressed }) => [
              styles.item,
              selected && styles.itemSelected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.icon, selected && styles.iconSelected]}>
              {tab.icon}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.label, selected && styles.labelSelected]}
            >
              {rtl ? tab.ar : tab.en}
            </Text>
            {selected ? <View style={styles.indicator} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E9E3D8",
    paddingTop: 8,
    paddingBottom: 7,
    paddingHorizontal: 4,
  },
  rtl: { flexDirection: "row-reverse" },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRadius: 12,
    paddingHorizontal: 2,
  },
  itemSelected: { backgroundColor: "#F5F0E5" },
  pressed: { opacity: 0.72 },
  icon: { color: "#748091", fontSize: 19, lineHeight: 22, fontWeight: "700" },
  iconSelected: { color: "#B28A48" },
  label: { color: "#687383", fontSize: 9, fontWeight: "700" },
  labelSelected: { color: "#14283F" },
  indicator: {
    position: "absolute",
    top: 0,
    width: 18,
    height: 2,
    borderRadius: 2,
    backgroundColor: "#C9A45D",
  },
});
