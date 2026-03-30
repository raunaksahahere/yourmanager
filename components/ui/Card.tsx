import React from 'react';
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { borderRadius, colors } from '@/constants/theme';

export interface CardProps extends ViewProps {
  accentColor?: string;
  radius?: keyof typeof borderRadius;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'accent';
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export default function Card({
  accentColor,
  children,
  radius = 'xl',
  style,
  variant = 'default',
  ...rest
}: CardProps) {
  const accentStyles =
    accentColor && variant === 'accent'
      ? {
          backgroundColor: withOpacity(accentColor, 0.12),
          borderColor: withOpacity(accentColor, 0.32),
        }
      : null;

  return (
    <View
      style={[styles.card, { borderRadius: borderRadius[radius] }, accentStyles, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
});
