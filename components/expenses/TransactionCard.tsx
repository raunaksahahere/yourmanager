import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import Card from '@/components/ui/Card';
import {
  EXPENSE_CATEGORY_META,
  type ExpenseCategory,
  type ExpenseType,
} from '@/lib/expenses-store';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface TransactionCardProps {
  description: string;
  category: ExpenseCategory;
  date: Date;
  amount: number;
  currency: string;
  type: ExpenseType;
  onLongPress?: () => void;
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function formatAmount(amount: number, currency: string, type: ExpenseType): string {
  const absoluteAmount = Math.abs(amount);

  try {
    const formattedAmount = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' ? 0 : 2,
    }).format(absoluteAmount);

    return `${type === 'expense' ? '-' : '+'}${formattedAmount}`;
  } catch {
    return `${type === 'expense' ? '-' : '+'}${currency} ${absoluteAmount.toFixed(2)}`;
  }
}

function formatDate(date: Date): string {
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getDate()} ${shortMonths[date.getMonth()]} ${date.getFullYear()}`;
}

export default function TransactionCard({
  description,
  category,
  date,
  amount,
  currency,
  type,
  onLongPress,
}: TransactionCardProps) {
  const categoryMeta = EXPENSE_CATEGORY_META[category];
  const amountColor = type === 'expense' ? colors.expense : colors.income;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onLongPress={onLongPress}
      delayLongPress={220}
    >
      <Card radius="lg" style={styles.card}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: withOpacity(categoryMeta.color, 0.16) },
          ]}
        >
          <MaterialCommunityIcons
            name={categoryMeta.icon as IconName}
            size={20}
            color={categoryMeta.color}
          />
        </View>

        <View style={styles.content}>
          <Text style={styles.description} numberOfLines={1}>
            {description}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {categoryMeta.label} · {formatDate(date)}
          </Text>
        </View>

        <Text style={[styles.amount, { color: amountColor }]} numberOfLines={1}>
          {formatAmount(amount, currency, type)}
        </Text>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  description: {
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  subtitle: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  amount: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'right',
  },
});
