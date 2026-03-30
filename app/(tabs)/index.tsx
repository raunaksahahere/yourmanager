import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import Card from '@/components/ui/Card';
import { useAuth } from '@/lib/auth-context';
import {
  db,
  expenseEntries,
  tabEntries,
  vaultMeta,
  type ExpenseEntry,
  type TabEntry,
} from '@/lib/database';
import { getLastCommitMessage, getOpenPRCount } from '@/lib/github';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface CardData {
  id: string;
  title: string;
  value: string;
  subtitle: string;
  iconName: IconName;
  accentColor: string;
  compact?: boolean;
}

type DashboardRow =
  | {
      id: 'summary-row';
      type: 'summary';
      cards: [CardData, CardData];
    }
  | {
      id: 'last-active-tab' | 'latest-commit' | 'vault-status';
      type: 'full';
      card: CardData;
    };

interface DashboardState {
  openPullRequestCount: string;
  openPullRequestSubtitle: string;
  monthlySpendValue: string;
  monthlySpendSubtitle: string;
  lastActiveTabUrl: string;
  latestCommitMessage: string;
  latestCommitSubtitle: string;
  vaultStatus: 'Locked' | 'Unlocked';
  vaultStatusSubtitle: string;
}

const INITIAL_DASHBOARD_STATE: DashboardState = {
  openPullRequestCount: '--',
  openPullRequestSubtitle: 'Connect GitHub to load activity',
  monthlySpendValue: formatCurrency(0, 'INR'),
  monthlySpendSubtitle: 'No expenses recorded this month',
  lastActiveTabUrl: 'No synced tabs yet',
  latestCommitMessage: 'Connect GitHub to load commits',
  latestCommitSubtitle: 'Most recently pushed repository',
  vaultStatus: 'Locked',
  vaultStatusSubtitle: 'Set up your vault to unlock it',
};

function getGreeting(date = new Date()): string {
  const currentHour = date.getHours();

  if (currentHour < 12) {
    return 'Good morning';
  }

  if (currentHour < 18) {
    return 'Good afternoon';
  }

  return 'Good evening';
}

function getPreferredName(displayName: string | null, userEmail: string | null): string {
  if (displayName?.trim()) {
    return displayName.trim();
  }

  if (userEmail?.trim()) {
    return userEmail.split('@')[0];
  }

  return 'there';
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function normalizeDate(
  value: Date | number | string | null | undefined
): Date | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toTimestamp(value: Date | number | string | null | undefined): number {
  return normalizeDate(value)?.getTime() ?? 0;
}

function formatCurrency(amount: number, currency: string): string {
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

function getCurrentMonthSpend(entries: ExpenseEntry[]): {
  total: number;
  currency: string;
  hasEntries: boolean;
} {
  const today = new Date();

  const thisMonthsExpenses = entries.filter((entry) => {
    if (entry.type !== 'expense') {
      return false;
    }

    const entryDate = normalizeDate(entry.date);
    return (
      entryDate !== null &&
      entryDate.getMonth() === today.getMonth() &&
      entryDate.getFullYear() === today.getFullYear()
    );
  });

  return {
    total: thisMonthsExpenses.reduce(
      (runningTotal, entry) => runningTotal + Number(entry.amount ?? 0),
      0
    ),
    currency: thisMonthsExpenses[0]?.currency ?? 'INR',
    hasEntries: thisMonthsExpenses.length > 0,
  };
}

function getLastActiveTabUrl(entries: TabEntry[]): string | null {
  if (entries.length === 0) {
    return null;
  }

  const activelyMarkedTab = [...entries]
    .filter((entry) => Boolean(entry.isActive))
    .sort((left, right) => toTimestamp(right.syncedAt) - toTimestamp(left.syncedAt))[0];

  if (activelyMarkedTab?.url) {
    return activelyMarkedTab.url;
  }

  return [...entries]
    .sort((left, right) => toTimestamp(right.syncedAt) - toTimestamp(left.syncedAt))[0]
    ?.url ?? null;
}

function DashboardCard({
  title,
  value,
  subtitle,
  iconName,
  accentColor,
  compact = false,
}: CardData) {
  return (
    <Card
      radius="lg"
      style={[styles.card, compact ? styles.compactCard : styles.fullCard]}
    >
      <View
        style={[
          styles.cardIconWrapper,
          { backgroundColor: withOpacity(accentColor, 0.16) },
        ]}
      >
        <MaterialCommunityIcons name={iconName} size={20} color={accentColor} />
      </View>

      <Text style={styles.cardTitle}>{title}</Text>
      <Text
        style={[styles.cardValue, compact ? styles.compactCardValue : styles.fullCardValue]}
        numberOfLines={compact ? 1 : 2}
      >
        {value}
      </Text>
      <Text style={styles.cardSubtitle} numberOfLines={2}>
        {subtitle}
      </Text>
    </Card>
  );
}

export default function DashboardScreen() {
  const { displayName, githubToken, userEmail } = useAuth();
  const [dashboardState, setDashboardState] = useState<DashboardState>(
    INITIAL_DASHBOARD_STATE
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setIsRefreshing(true);

    try {
      const openPullRequestCountPromise = githubToken
        ? getOpenPRCount(githubToken).catch((error) => {
            console.error('Failed to load open pull requests:', error);
            return null;
          })
        : Promise.resolve<number | null>(null);

      const latestCommitMessagePromise = githubToken
        ? getLastCommitMessage(githubToken).catch((error) => {
            console.error('Failed to load latest commit message:', error);
            return null;
          })
        : Promise.resolve<string | null>(null);

      const [expenseRows, tabRows, vaultRows, openPullRequestCount, latestCommitMessage] =
        await Promise.all([
          db.select().from(expenseEntries),
          db.select().from(tabEntries),
          db.select().from(vaultMeta),
          openPullRequestCountPromise,
          latestCommitMessagePromise,
        ]);

      const monthlySpend = getCurrentMonthSpend(expenseRows);
      const lastActiveTabUrl = getLastActiveTabUrl(tabRows);
      const vaultIsReady = vaultRows.length > 0;

      setDashboardState({
        openPullRequestCount:
          openPullRequestCount === null ? '--' : String(openPullRequestCount),
        openPullRequestSubtitle: githubToken
          ? 'Live from GitHub'
          : 'Connect GitHub to load activity',
        monthlySpendValue: formatCurrency(monthlySpend.total, monthlySpend.currency),
        monthlySpendSubtitle: monthlySpend.hasEntries
          ? 'Total spent this month'
          : 'No expenses recorded this month',
        lastActiveTabUrl: lastActiveTabUrl ?? 'No synced tabs yet',
        latestCommitMessage:
          latestCommitMessage ??
          (githubToken ? 'No recent commits found' : 'Connect GitHub to load commits'),
        latestCommitSubtitle: githubToken
          ? 'Most recently pushed repository'
          : 'GitHub connection required',
        vaultStatus: vaultIsReady ? 'Unlocked' : 'Locked',
        vaultStatusSubtitle: vaultIsReady
          ? 'Local encryption ready'
          : 'Set up your vault to unlock it',
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [githubToken]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboardData();
    }, [loadDashboardData])
  );

  const preferredName = getPreferredName(displayName, userEmail);
  const greetingLine = `${getGreeting()}, ${preferredName}`;

  const rows = useMemo<DashboardRow[]>(
    () => [
      {
        id: 'summary-row',
        type: 'summary',
        cards: [
          {
            id: 'open-pull-requests',
            title: 'Open PRs',
            value: dashboardState.openPullRequestCount,
            subtitle: dashboardState.openPullRequestSubtitle,
            iconName: 'source-branch',
            accentColor: colors.modules.github,
            compact: true,
          },
          {
            id: 'monthly-spend',
            title: 'Monthly spend',
            value: dashboardState.monthlySpendValue,
            subtitle: dashboardState.monthlySpendSubtitle,
            iconName: 'wallet',
            accentColor: colors.modules.expenses,
            compact: true,
          },
        ],
      },
      {
        id: 'last-active-tab',
        type: 'full',
        card: {
          id: 'last-active-tab-card',
          title: 'Last active tab',
          value: dashboardState.lastActiveTabUrl,
          subtitle: 'Most recently active URL from your latest sync',
          iconName: 'tab',
          accentColor: colors.modules.tabs,
        },
      },
      {
        id: 'latest-commit',
        type: 'full',
        card: {
          id: 'latest-commit-card',
          title: 'Latest commit',
          value: dashboardState.latestCommitMessage,
          subtitle: dashboardState.latestCommitSubtitle,
          iconName: 'source-commit',
          accentColor: colors.modules.github,
        },
      },
      {
        id: 'vault-status',
        type: 'full',
        card: {
          id: 'vault-status-card',
          title: 'Vault status',
          value: dashboardState.vaultStatus,
          subtitle: dashboardState.vaultStatusSubtitle,
          iconName: 'lock',
          accentColor: colors.modules.passwords,
        },
      },
    ],
    [dashboardState]
  );

  const renderRow = useCallback(({ item }: { item: DashboardRow }) => {
    if (item.type === 'summary') {
      return (
        <View style={styles.summaryRow}>
          {item.cards.map((card) => (
            <View key={card.id} style={styles.summaryCardColumn}>
              <DashboardCard {...card} />
            </View>
          ))}
        </View>
      );
    }

    return <DashboardCard {...item.card} />;
  }, []);

  const keyExtractor = useCallback((item: DashboardRow) => item.id, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={renderRow}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        ItemSeparatorComponent={() => <View style={styles.rowSeparator} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={loadDashboardData}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.greeting}>{greetingLine}</Text>
            <Text style={styles.subheading}>Everything that matters, in one glance.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  header: {
    marginBottom: spacing.xl,
  },
  greeting: {
    color: colors.text.primary,
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
  },
  subheading: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
  },
  rowSeparator: {
    height: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  summaryCardColumn: {
    flex: 1,
  },
  card: {
    padding: spacing.lg,
  },
  compactCard: {
    minHeight: 152,
  },
  fullCard: {
    minHeight: 136,
  },
  cardIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  cardTitle: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cardValue: {
    color: colors.text.primary,
    marginTop: spacing.sm,
  },
  compactCardValue: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
  },
  fullCardValue: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    lineHeight: 26,
  },
  cardSubtitle: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
});
