import React from 'react';
import { Tabs as ExpoTabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface TabIconProps {
  focused: boolean;
  color: string;
  iconName: IconName;
  accentColor: string;
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function TabBarIcon({ focused, color, iconName, accentColor }: TabIconProps) {
  return (
    <View
      style={[
        styles.iconPill,
        focused && { backgroundColor: withOpacity(accentColor, 0.18) },
      ]}
    >
      <MaterialCommunityIcons
        name={iconName}
        size={22}
        color={focused ? accentColor : color}
      />
    </View>
  );
}

export default function TabLayout() {
  return (
    <ExpoTabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabBarItem,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarHideOnKeyboard: true,
      }}
    >
      <ExpoTabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarActiveTintColor: colors.modules.dashboard,
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              iconName="home-variant"
              accentColor={colors.modules.dashboard}
            />
          ),
        }}
      />
      <ExpoTabs.Screen
        name="passwords"
        options={{
          title: 'Passwords',
          tabBarActiveTintColor: colors.modules.passwords,
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              iconName="lock"
              accentColor={colors.modules.passwords}
            />
          ),
        }}
      />
      <ExpoTabs.Screen
        name="github"
        options={{
          title: 'GitHub',
          tabBarActiveTintColor: colors.modules.github,
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              iconName="code-tags"
              accentColor={colors.modules.github}
            />
          ),
        }}
      />
      <ExpoTabs.Screen
        name="expenses"
        options={{
          title: 'Expenses',
          tabBarActiveTintColor: colors.modules.expenses,
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              iconName="wallet"
              accentColor={colors.modules.expenses}
            />
          ),
        }}
      />
      <ExpoTabs.Screen
        name="tabs"
        options={{
          title: 'Tabs',
          tabBarActiveTintColor: colors.modules.tabs,
          tabBarIcon: ({ focused, color }) => (
            <TabBarIcon
              focused={focused}
              color={color}
              iconName="tab"
              accentColor={colors.modules.tabs}
            />
          ),
        }}
      />
    </ExpoTabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 74,
    backgroundColor: colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    elevation: 0,
  },
  tabBarItem: {
    paddingVertical: spacing.xs,
  },
  tabBarLabel: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  iconPill: {
    minWidth: 48,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
