import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import {
  getOpenPRCount,
  getOpenPRs,
  getRecentCommits,
  type GitHubCommit,
  type GitHubPullRequest,
} from '@/lib/github';
import PRCard from '@/components/github/PRCard';
import RepoItem, { type RepoListItemData } from '@/components/github/RepoItem';

type GitHubTabKey = 'pullRequests' | 'repositories';

interface GitHubViewer {
  login: string;
  avatarUrl: string | null;
}

type GitHubListItem =
  | { id: string; type: 'pull-request'; pullRequest: GitHubPullRequest }
  | { id: string; type: 'repository'; repository: RepoListItemData };

const GITHUB_API_BASE_URL = 'https://api.github.com';
const GITHUB_API_VERSION = '2022-11-28';
const TEAL = colors.modules.github;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

async function githubFetch<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': GITHUB_API_VERSION,
    },
  });

  if (!response.ok) {
    let message = `GitHub request failed with status ${response.status}`;

    try {
      const errorBody = (await response.json()) as { message?: string };
      if (errorBody.message) {
        message = errorBody.message;
      }
    } catch {
      // Keep the fallback message if GitHub does not return a JSON error body.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

async function getViewerProfile(token: string): Promise<GitHubViewer> {
  const viewer = await githubFetch<{
    login: string;
    avatar_url: string | null;
  }>('/user', token);

  return {
    login: viewer.login,
    avatarUrl: viewer.avatar_url,
  };
}

async function getRepositories(token: string, perPage = 100): Promise<RepoListItemData[]> {
  const params = new URLSearchParams({
    sort: 'pushed',
    direction: 'desc',
    affiliation: 'owner,collaborator,organization_member',
    per_page: String(perPage),
  });

  const repositories = await githubFetch<
    Array<{
      id: number;
      name: string;
      full_name: string;
      description: string | null;
    }>
  >(`/user/repos?${params.toString()}`, token);

  return repositories.map((repository) => ({
    id: String(repository.id),
    name: repository.name,
    fullName: repository.full_name,
    description: repository.description,
  }));
}

function GitHubEmptyState({ activeTab }: { activeTab: GitHubTabKey }) {
  const isPullRequests = activeTab === 'pullRequests';

  return (
    <EmptyState
      accentColor={TEAL}
      iconName={isPullRequests ? 'source-pull' : 'source-repository'}
      title={isPullRequests ? 'No open pull requests' : 'No repositories found'}
      subtitle={
        isPullRequests
          ? 'Your authored open PRs will show up here.'
          : 'Repositories you can access will show up here.'
      }
    />
  );
}

export default function GitHubScreen() {
  const { avatarUrl, githubToken } = useAuth();
  const [activeTab, setActiveTab] = useState<GitHubTabKey>('pullRequests');
  const [viewer, setViewer] = useState<GitHubViewer | null>(null);
  const [pullRequestCount, setPullRequestCount] = useState(0);
  const [pullRequests, setPullRequests] = useState<GitHubPullRequest[]>([]);
  const [repositories, setRepositories] = useState<RepoListItemData[]>([]);
  const [expandedRepoIds, setExpandedRepoIds] = useState<Record<string, boolean>>({});
  const [commitsByRepo, setCommitsByRepo] = useState<Record<string, GitHubCommit[]>>({});
  const [loadingRepoIds, setLoadingRepoIds] = useState<Record<string, boolean>>({});
  const [repoErrors, setRepoErrors] = useState<Record<string, string | null>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  const loadGitHubData = useCallback(
    async (refresh = false) => {
      if (!githubToken) {
        setError('GitHub is not connected. Sign in with GitHub to load this dashboard.');
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const [viewerProfile, openPRCount, openPullRequests, repoItems] = await Promise.all([
          getViewerProfile(githubToken),
          getOpenPRCount(githubToken),
          getOpenPRs(githubToken, 100),
          getRepositories(githubToken, 100),
        ]);

        setViewer(viewerProfile);
        setPullRequestCount(openPRCount);
        setPullRequests(openPullRequests);
        setRepositories(repoItems);
        setError(null);
      } catch (fetchError) {
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'Unable to load GitHub data right now.';
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [githubToken]
  );

  useFocusEffect(
    useCallback(() => {
      void loadGitHubData();
    }, [loadGitHubData])
  );

  const handleRetry = useCallback(() => {
    void loadGitHubData();
  }, [loadGitHubData]);

  const handleRefresh = useCallback(() => {
    void loadGitHubData(true);
  }, [loadGitHubData]);

  const handleToggleRepository = useCallback(
    async (repository: RepoListItemData) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      const repositoryId = repository.id;
      const repositoryFullName = repository.fullName;
      const willExpand = !expandedRepoIds[repositoryId];

      setExpandedRepoIds((currentExpandedRepos) => ({
        ...currentExpandedRepos,
        [repositoryId]: willExpand,
      }));

      if (
        !willExpand ||
        !githubToken ||
        commitsByRepo[repositoryFullName] ||
        loadingRepoIds[repositoryId]
      ) {
        return;
      }

      setLoadingRepoIds((currentLoadingRepoIds) => ({
        ...currentLoadingRepoIds,
        [repositoryId]: true,
      }));
      setRepoErrors((currentRepoErrors) => ({
        ...currentRepoErrors,
        [repositoryId]: null,
      }));

      try {
        const commits = await getRecentCommits(githubToken, repositoryFullName, 5);
        setCommitsByRepo((currentCommitsByRepo) => ({
          ...currentCommitsByRepo,
          [repositoryFullName]: commits,
        }));
      } catch (commitError) {
        const message =
          commitError instanceof Error
            ? commitError.message
            : 'Unable to load recent commits.';

        setRepoErrors((currentRepoErrors) => ({
          ...currentRepoErrors,
          [repositoryId]: message,
        }));
      } finally {
        setLoadingRepoIds((currentLoadingRepoIds) => ({
          ...currentLoadingRepoIds,
          [repositoryId]: false,
        }));
      }
    },
    [commitsByRepo, expandedRepoIds, githubToken, loadingRepoIds]
  );

  const listData = useMemo<GitHubListItem[]>(() => {
    if (activeTab === 'pullRequests') {
      return pullRequests.map((pullRequest) => ({
        id: String(pullRequest.id),
        type: 'pull-request',
        pullRequest,
      }));
    }

    return repositories.map((repository) => ({
      id: repository.id,
      type: 'repository',
      repository,
    }));
  }, [activeTab, pullRequests, repositories]);

  const renderItem = useCallback(
    ({ item }: { item: GitHubListItem }) => {
      if (item.type === 'pull-request') {
        return <PRCard pullRequest={item.pullRequest} />;
      }

      const repository = item.repository;
      return (
        <RepoItem
          repo={repository}
          isExpanded={Boolean(expandedRepoIds[repository.id])}
          isLoading={Boolean(loadingRepoIds[repository.id])}
          commits={commitsByRepo[repository.fullName] ?? []}
          error={repoErrors[repository.id] ?? null}
          onToggle={() => {
            void handleToggleRepository(repository);
          }}
        />
      );
    },
    [commitsByRepo, expandedRepoIds, handleToggleRepository, loadingRepoIds, repoErrors]
  );

  const profileImageUri = viewer?.avatarUrl ?? avatarUrl ?? null;

  const renderHeader = useMemo(
    () => (
      <View style={styles.headerBlock}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.screenTitle}>GitHub</Text>
            <Text style={styles.screenSubtitle}>Live activity from your connected account</Text>
          </View>

          <View style={styles.profileCard}>
            {profileImageUri ? (
              <Image
                source={{ uri: profileImageUri }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <MaterialCommunityIcons name="github" size={20} color={TEAL} />
              </View>
            )}

            <View style={styles.profileText}>
              <Text style={styles.profileLabel}>Connected as</Text>
              <Text style={styles.profileUsername}>
                {viewer?.login ? `@${viewer.login}` : '@github'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.segmentedTabs}>
          <Pressable
            style={[
              styles.segmentButton,
              activeTab === 'pullRequests' && styles.segmentButtonActive,
            ]}
            onPress={() => setActiveTab('pullRequests')}
          >
            <Text
              style={[
                styles.segmentButtonText,
                activeTab === 'pullRequests' && styles.segmentButtonTextActive,
              ]}
            >
              Pull requests ({pullRequestCount})
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentButton,
              activeTab === 'repositories' && styles.segmentButtonActive,
            ]}
            onPress={() => setActiveTab('repositories')}
          >
            <Text
              style={[
                styles.segmentButtonText,
                activeTab === 'repositories' && styles.segmentButtonTextActive,
              ]}
            >
              Repositories ({repositories.length})
            </Text>
          </Pressable>
        </View>
      </View>
    ),
    [activeTab, profileImageUri, pullRequestCount, repositories.length, viewer]
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <LoadingSpinner
          title="Loading GitHub dashboard"
          subtitle="Pull requests and repositories are on the way."
        />
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.centerState}>
          <View style={styles.errorIcon}>
            <MaterialCommunityIcons name="alert-circle-outline" size={28} color={TEAL} />
          </View>
          <Text style={styles.centerStateTitle}>Could not load GitHub</Text>
          <Text style={styles.centerStateSubtitle}>{error}</Text>

          <Pressable style={styles.retryButton} onPress={handleRetry}>
            <MaterialCommunityIcons name="refresh" size={18} color={colors.background} />
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListEmptyComponent={<GitHubEmptyState activeTab={activeTab} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={TEAL}
            colors={[TEAL]}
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
  headerBlock: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  headerRow: {
    gap: spacing.lg,
  },
  screenTitle: {
    color: colors.text.primary,
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
  },
  screenSubtitle: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(TEAL, 0.18),
  },
  profileText: {
    justifyContent: 'center',
  },
  profileLabel: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
  },
  profileUsername: {
    marginTop: spacing['2xs'],
    color: colors.text.primary,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  segmentedTabs: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  segmentButtonActive: {
    backgroundColor: withOpacity(TEAL, 0.18),
  },
  segmentButtonText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  segmentButtonTextActive: {
    color: TEAL,
  },
  itemSeparator: {
    height: spacing.md,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['3xl'],
  },
  centerStateTitle: {
    marginTop: spacing.lg,
    color: colors.text.primary,
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
  },
  centerStateSubtitle: {
    marginTop: spacing.sm,
    color: colors.text.secondary,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: TEAL,
    borderRadius: borderRadius.full,
  },
  retryButtonText: {
    color: colors.background,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
  },
  errorIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(TEAL, 0.16),
  },
});
