import { colors, fonts } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.dreamLavender,
        tabBarInactiveTintColor: colors.hudMuted,
        tabBarStyle: {
          position: "absolute",
          left: 12,
          right: 12,
          bottom: Platform.OS === "android" ? 10 : 18,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
          borderRadius: 22,
          backgroundColor: colors.nightGlass,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: colors.nightBorder,
          elevation: 8,
          shadowColor: colors.nightDeep,
          shadowOpacity: 0.35,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMedium,
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Home tab",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              color={String(color)}
              size={size}
              accessibilityLabel="Home"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: "Planner",
          tabBarAccessibilityLabel: "Planner tab",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              color={String(color)}
              size={size}
              accessibilityLabel="Planner"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="wellness"
        options={{
          title: "Wellness",
          tabBarAccessibilityLabel: "Wellness tab",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "leaf" : "leaf-outline"}
              color={String(color)}
              size={size}
              accessibilityLabel="Wellness"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="companion"
        options={{
          title: "Companion",
          tabBarAccessibilityLabel: "Companion tab",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "chatbubble-ellipses" : "chatbubble-ellipses-outline"}
              color={String(color)}
              size={size}
              accessibilityLabel="Companion"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarAccessibilityLabel: "Profile tab",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              color={String(color)}
              size={size}
              accessibilityLabel="Profile"
            />
          ),
        }}
      />
    </Tabs>
  );
}
