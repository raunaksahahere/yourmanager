import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { borderRadius, colors, spacing, typography } from '@/constants/theme';
import Card from '@/components/ui/Card';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface EmptyStateProps {
  accentColor?: string;
  iconName: IconName;
  style?: StyleProp<ViewStyle>;
  subtitle: string;
  title: string;
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export default function EmptyState({
  accentColor = colors.primary,
  iconName,
  style,
  subtitle,
  title,
}: EmptyStateProps) {
  return (
    <Card radius="xl" style={[styles.card, style]}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: withOpacity(accentColor, 0.16) },
        ]}
      >
        <MaterialCommunityIcons name={iconName} size={24} color={accentColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing['5xl'],
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: spacing.lg,
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    textAlign: 'center',
  },
});
