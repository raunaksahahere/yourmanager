import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { PieChart } from 'react-native-gifted-charts';
import { useFocusEffect } from '@react-navigation/native';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import {
  add,
  delete as deleteExpense,
  getByMonth,
  getCategoryBreakdown,
  getMonthlyTotal,
  type ExpenseCategory,
  type CategoryBreakdownItem,
} from '@/lib/expenses-store';
import type { ExpenseEntry } from '@/lib/database';
import TransactionCard from '@/components/expenses/TransactionCard';
import AddTransactionSheet from '@/components/expenses/AddTransactionSheet';

const AMBER = colors.modules.expenses;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function getMonthLabel(date: Date): string {
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

function normalizeDate(value: Date | number | string | null | undefined): Date {
  if (value instanceof Date) {
    return value;
  }

  return new Date(value ?? Date.now());
}

function formatCurrencyAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function getPrimaryMonthCurrency(entries: ExpenseEntry[]): string {
  const expenseEntry = entries.find((entry) => entry.type === 'expense');
  return expenseEntry?.currency ?? entries[0]?.currency ?? 'INR';
}

export default function ExpensesScreen() {
  const [selectedMonth, setSelectedMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [transactions, setTransactions] = useState<ExpenseEntry[]>([]);
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [breakdown, setBreakdown] = useState<CategoryBreakdownItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddSheetVisible, setIsAddSheetVisible] = useState(false);

  const loadMonthData = useCallback(async (date: Date, refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const [monthlyEntries, totalSpent, categoryBreakdown] = await Promise.all([
        getByMonth(date),
        getMonthlyTotal(date),
        getCategoryBreakdown(date),
      ]);

      setTransactions(monthlyEntries);
      setMonthlyTotal(totalSpent);
      setBreakdown(categoryBreakdown);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMonthData(selectedMonth);
    }, [loadMonthData, selectedMonth])
  );

  const handleRefresh = useCallback(() => {
    void loadMonthData(selectedMonth, true);
  }, [loadMonthData, selectedMonth]);

  const navigateMonth = useCallback((offset: number) => {
    setSelectedMonth((currentMonth) => {
      return new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + offset,
        1
      );
    });
  }, []);

  const handleSaveTransaction = useCallback(
    async (transactionInput: Parameters<typeof add>[0]) => {
      await add(transactionInput);
      await loadMonthData(selectedMonth);
    },
    [loadMonthData, selectedMonth]
  );

  const handleDeleteTransaction = useCallback(
    (transactionId: string, description: string) => {
      Alert.alert(
        'Delete transaction',
        `Remove "${description}" from this month?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              void (async () => {
                await deleteExpense(transactionId);
                await loadMonthData(selectedMonth);
              })();
            },
          },
        ]
      );
    },
    [loadMonthData, selectedMonth]
  );

  const chartData = useMemo(
    () =>
      breakdown.map((item) => ({
        value: item.total,
        color: item.color,
      })),
    [breakdown]
  );

  const monthCurrency = useMemo(() => getPrimaryMonthCurrency(transactions), [transactions]);

  const renderTransaction = useCallback(
    ({ item }: { item: ExpenseEntry }) => (
      <TransactionCard
        description={item.description}
        category={item.category as ExpenseCategory}
        date={normalizeDate(item.date)}
        amount={Number(item.amount)}
        currency={item.currency}
        type={item.type}
        onLongPress={() => handleDeleteTransaction(item.id, item.description)}
      />
    ),
    [handleDeleteTransaction]
  );

  const header = useMemo(
    () => (
      <View style={styles.headerContent}>
        <View style={styles.monthNavigator}>
          <Pressable style={styles.monthButton} onPress={() => navigateMonth(-1)}>
            <MaterialCommunityIcons
              name="chevron-left"
              size={22}
              color={colors.text.primary}
            />
          </Pressable>

          <Text style={styles.monthLabel}>{getMonthLabel(selectedMonth)}</Text>

          <Pressable style={styles.monthButton} onPress={() => navigateMonth(1)}>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.text.primary}
            />
          </Pressable>
        </View>

        <View style={styles.totalCard}>
          <View style={styles.totalCardHeader}>
            <View style={styles.totalIcon}>
              <MaterialCommunityIcons name="wallet" size={20} color={AMBER} />
            </View>
            <Text style={styles.totalCardLabel}>Total spent</Text>
          </View>

          <Text style={styles.totalCardAmount}>
            {formatCurrencyAmount(monthlyTotal, monthCurrency)}
          </Text>
          <Text style={styles.totalCardCaption}>Expenses only for this month</Text>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Category breakdown</Text>
            <Text style={styles.sectionSubtitle}>Spending by category</Text>
          </View>

          {breakdown.length > 0 ? (
            <>
              <View style={styles.chartContainer}>
                <PieChart
                  data={chartData}
                  donut
                  radius={92}
                  innerRadius={56}
                  innerCircleColor={colors.elevated}
                />
                <View style={styles.chartCenter}>
                  <Text style={styles.chartCenterLabel}>Spent</Text>
                  <Text style={styles.chartCenterValue}>
                    {formatCurrencyAmount(monthlyTotal, monthCurrency)}
                  </Text>
                </View>
              </View>

              <View style={styles.legendList}>
                {breakdown.map((item) => (
                  <View key={item.category} style={styles.legendRow}>
                    <View style={styles.legendLabelGroup}>
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: item.color },
                        ]}
                      />
                      <Text style={styles.legendLabel}>{item.label}</Text>
                    </View>

                    <View style={styles.legendValueGroup}>
                      <Text style={styles.legendValue}>
                        {item.percentage.toFixed(0)}%
                      </Text>
                      <Text style={styles.legendAmount}>
                        {formatCurrencyAmount(item.total, monthCurrency)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <View style={styles.emptyChartState}>
              <Text style={styles.emptyChartTitle}>No spending data yet</Text>
              <Text style={styles.emptyChartSubtitle}>
                Add an expense to see the category pie chart here.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          <Text style={styles.sectionSubtitle}>Newest first</Text>
        </View>
      </View>
    ),
    [breakdown, chartData, monthCurrency, monthlyTotal, navigateMonth, selectedMonth]
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <LoadingSpinner
          title="Loading expense tracker"
          subtitle="Pulling your monthly totals and transactions."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <FlatList
          data={transactions}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              accentColor={AMBER}
              iconName="cash-plus"
              title="No transactions this month"
              subtitle="Tap the + button to add your first entry."
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={AMBER}
              colors={[AMBER]}
              progressBackgroundColor={colors.surface}
            />
          }
        />

        <Pressable
          style={styles.fab}
          onPress={() => setIsAddSheetVisible(true)}
        >
          <MaterialCommunityIcons name="plus" size={26} color={colors.background} />
        </Pressable>

        <AddTransactionSheet
          visible={isAddSheetVisible}
          onClose={() => setIsAddSheetVisible(false)}
          onSave={handleSaveTransaction}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
  },
  headerContent: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  monthNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  monthButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  monthLabel: {
    color: colors.text.primary,
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
  },
  totalCard: {
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.xl,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  totalCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  totalIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(AMBER, 0.16),
  },
  totalCardLabel: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  totalCardAmount: {
    marginTop: spacing.lg,
    color: colors.text.primary,
    fontSize: typography.fontSize['4xl'],
    fontWeight: typography.fontWeight.bold,
  },
  totalCardCaption: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  chartCard: {
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.xl,
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },
  sectionSubtitle: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  chartCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 88,
  },
  chartCenterLabel: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
  },
  chartCenterValue: {
    marginTop: spacing.xs,
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
  },
  legendList: {
    gap: spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.full,
  },
  legendLabel: {
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
  },
  legendValueGroup: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  legendValue: {
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  legendAmount: {
    marginTop: spacing['2xs'],
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
  },
  emptyChartState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['4xl'],
  },
  emptyChartTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
  },
  emptyChartSubtitle: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  itemSeparator: {
    height: spacing.md,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 88,
    width: 58,
    height: 58,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AMBER,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 8,
  },
});
