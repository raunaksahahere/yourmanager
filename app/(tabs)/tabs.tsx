import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import { db, tabEntries, type TabEntry } from '@/lib/database';
import TabCard from '@/components/tabs/TabCard';
import TabRow from '@/components/tabs/TabRow';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SectionHeader from '@/components/ui/SectionHeader';

const TAB_ACCENT = colors.modules.tabs;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function normalizeDate(value: Date | number | string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function toTimestamp(value: Date | number | string | null | undefined): number {
  return normalizeDate(value)?.getTime() ?? 0;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0] ?? '';
  }
}

function getTabTitle(tab: TabEntry): string {
  const trimmedTitle = tab.title.trim();

  if (trimmedTitle) {
    return trimmedTitle;
  }

  const hostname = getHostname(tab.url);
  return hostname || 'Untitled tab';
}

function getAvatarLetter(tab: TabEntry): string {
  return getTabTitle(tab).charAt(0).toUpperCase() || 'T';
}

function sortTabs(entries: TabEntry[]): TabEntry[] {
  return [...entries].sort((left, right) => {
    if (Boolean(left.isActive) !== Boolean(right.isActive)) {
      return left.isActive ? -1 : 1;
    }

    return toTimestamp(right.syncedAt) - toTimestamp(left.syncedAt);
  });
}

export default function TabsScreen() {
  const [tabs, setTabs] = useState<TabEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTabs = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const syncedTabs = await db.select().from(tabEntries);
      setTabs(sortTabs(syncedTabs));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTabs();
    }, [loadTabs])
  );

  const activeTab = useMemo(
    () => tabs.find((tab) => Boolean(tab.isActive)) ?? tabs[0] ?? null,
    [tabs]
  );

  const tabCountLabel = useMemo(
    () => `${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'}`,
    [tabs.length]
  );

  const handleRefresh = useCallback(() => {
    void loadTabs(true);
  }, [loadTabs]);

  const renderItem = useCallback(
    ({ item }: { item: TabEntry }) => (
      <TabRow
        avatarLetter={getAvatarLetter(item)}
        isActive={Boolean(item.isActive)}
        title={getTabTitle(item)}
        url={item.url}
      />
    ),
    []
  );

  const header = useMemo(
    () => (
      <View style={styles.header}>
        <Card accentColor={colors.info} radius="lg" style={styles.infoBanner} variant="accent">
          <View style={styles.infoIcon}>
            <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
          </View>
          <Text style={styles.infoText}>
            Live tab sync runs on the desktop app. This shows your last synced state.
          </Text>
        </Card>

        {activeTab ? (
          <TabCard title={getTabTitle(activeTab)} url={activeTab.url} />
        ) : null}

        <SectionHeader label={tabCountLabel} style={styles.sectionHeader} />
      </View>
    ),
    [activeTab, tabCountLabel]
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <LoadingSpinner
          title="Loading tabs"
          subtitle="Checking your latest synced browser state."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={tabs}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListEmptyComponent={
          <EmptyState
            accentColor={TAB_ACCENT}
            iconName="tab"
            title="No tabs synced yet"
            subtitle="Open the desktop app and run a sync to bring your latest browsing state here."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={TAB_ACCENT}
            colors={[TAB_ACCENT]}
            progressBackgroundColor={colors.surface}
          />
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
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  header: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
  },
  infoIcon: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(colors.info, 0.18),
    marginRight: spacing.sm,
  },
  infoText: {
    flex: 1,
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
  sectionHeader: {
    marginTop: spacing.lg,
  },
  itemSeparator: {
    height: spacing.md,
  },
});
