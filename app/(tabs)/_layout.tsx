import { colors, fonts } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, View, type ColorValue } from "react-native";

function TabIcon({
  name,
  focused,
  color,
  size,
  label,
}: {
  name: keyof typeof Ionicons.glyphMap;
  focused: boolean;
  color: ColorValue;
  size: number;
  label: string;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        minWidth: 52,
        paddingTop: 2,
      }}
    >
      <View
        style={
          focused
            ? {
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 14,
                backgroundColor: "rgba(184, 166, 217, 0.2)",
                borderWidth: 1,
                borderColor: "rgba(232, 197, 106, 0.35)",
                shadowColor: colors.gold,
                shadowOpacity: 0.35,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 0 },
              }
            : undefined
        }
      >
        <Ionicons
          name={name}
          color={(typeof color === "string" ? color : undefined) ?? colors.hudMuted}
          size={size}
          accessibilityLabel={label}
        />
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.hudText,
        tabBarInactiveTintColor: "rgba(200, 188, 230, 0.62)",
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: Platform.OS === "ios" ? 84 : 70,
          paddingBottom: Platform.OS === "ios" ? 22 : 10,
          paddingTop: 10,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          backgroundColor: "rgba(16, 10, 32, 0.88)",
          borderTopWidth: 1,
          borderTopColor: "rgba(184, 166, 217, 0.22)",
          elevation: 16,
          shadowColor: "#000",
          shadowOpacity: 0.45,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: -4 },
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMedium,
          fontSize: 11,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarAccessibilityLabel: "Home tab",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon
              name={focused ? "home" : "home-outline"}
              focused={focused}
              color={color}
              size={size}
              label="Home"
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
            <TabIcon
              name={focused ? "calendar" : "calendar-outline"}
              focused={focused}
              color={color}
              size={size}
              label="Planner"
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
            <TabIcon
              name={focused ? "leaf" : "leaf-outline"}
              focused={focused}
              color={color}
              size={size}
              label="Wellness"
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
            <TabIcon
              name={focused ? "chatbubble-ellipses" : "chatbubble-ellipses-outline"}
              focused={focused}
              color={color}
              size={size}
              label="Companion"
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
            <TabIcon
              name={focused ? "person" : "person-outline"}
              focused={focused}
              color={color}
              size={size}
              label="Profile"
            />
          ),
        }}
      />
    </Tabs>
  );
}
