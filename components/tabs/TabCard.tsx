import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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

interface TabCardProps {
  title: string;
  url: string;
}

function TabCard({ title, url }: TabCardProps) {
  return (
    <Card accentColor={TAB_ACCENT} radius="xl" style={styles.card} variant="accent">
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="tab" size={20} color={TAB_ACCENT} />
        </View>
        <Text style={styles.label}>Active tab</Text>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <Text style={styles.url} numberOfLines={1}>
        {url}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(TAB_ACCENT, 0.18),
  },
  label: {
    color: TAB_ACCENT,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  title: {
    marginTop: spacing.lg,
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 28,
  },
  url: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
});

export default memo(TabCard);
