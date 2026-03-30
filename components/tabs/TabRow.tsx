import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import Card from '@/components/ui/Card';

const TAB_ACCENT = colors.modules.tabs;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

interface TabRowProps {
  avatarLetter: string;
  isActive?: boolean;
  title: string;
  url: string;
}

function TabRow({ avatarLetter, isActive = false, title, url }: TabRowProps) {
  return (
    <Card
      accentColor={TAB_ACCENT}
      radius="lg"
      style={styles.card}
      variant={isActive ? 'accent' : 'default'}
    >
      <View
        style={[
          styles.avatar,
          isActive && styles.avatarActive,
        ]}
      >
        <Text
          style={[
            styles.avatarText,
            isActive && styles.avatarTextActive,
          ]}
        >
          {avatarLetter}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, isActive && styles.titleActive]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {isActive ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Active</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.url} numberOfLines={1}>
          {url}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  avatarActive: {
    backgroundColor: withOpacity(TAB_ACCENT, 0.18),
  },
  avatarText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
  },
  avatarTextActive: {
    color: TAB_ACCENT,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
  titleActive: {
    fontWeight: typography.fontWeight.bold,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: withOpacity(TAB_ACCENT, 0.2),
  },
  badgeText: {
    color: TAB_ACCENT,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  url: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
});

export default memo(TabRow);
