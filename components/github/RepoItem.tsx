import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import type { GitHubCommit } from '@/lib/github';

const TEAL = colors.modules.github;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export interface RepoListItemData {
  id: string;
  name: string;
  fullName: string;
  description: string | null;
}

interface RepoItemProps {
  repo: RepoListItemData;
  commits: GitHubCommit[];
  isExpanded: boolean;
  isLoading: boolean;
  error?: string | null;
  onToggle: () => void;
}

export default function RepoItem({
  repo,
  commits,
  isExpanded,
  isLoading,
  error,
  onToggle,
}: RepoItemProps) {
  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.header}
        activeOpacity={0.75}
        onPress={onToggle}
      >
        <View style={styles.leadingIcon}>
          <MaterialCommunityIcons name="source-repository" size={20} color={TEAL} />
        </View>

        <View style={styles.repoInfo}>
          <Text style={styles.repoName} numberOfLines={1}>
            {repo.name}
          </Text>
          <Text style={styles.repoDescription} numberOfLines={1}>
            {repo.description?.trim() || repo.fullName}
          </Text>
        </View>

        <View style={styles.chevron}>
          <MaterialCommunityIcons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={22}
            color={colors.text.secondary}
          />
        </View>
      </TouchableOpacity>

      {isExpanded ? (
        <View style={styles.expandedContent}>
          {isLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color={TEAL} />
              <Text style={styles.loadingText}>Loading recent commits...</Text>
            </View>
          ) : error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : commits.length === 0 ? (
            <Text style={styles.emptyText}>No recent commits found.</Text>
          ) : (
            commits.map((commit) => (
              <View key={commit.sha} style={styles.commitRow}>
                <View style={styles.commitIcon}>
                  <MaterialCommunityIcons name="source-commit" size={16} color={TEAL} />
                </View>

                <View style={styles.commitInfo}>
                  <Text style={styles.commitMessage} numberOfLines={1}>
                    {commit.message}
                  </Text>
                  <Text style={styles.commitAuthor} numberOfLines={1}>
                    {commit.authorName}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.elevated,
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  leadingIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withOpacity(TEAL, 0.16),
  },
  repoInfo: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  repoName: {
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
  },
  repoDescription: {
    marginTop: spacing.xs,
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  chevron: {
    width: 28,
    alignItems: 'flex-end',
  },
  expandedContent: {
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  loadingState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  loadingText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
  emptyText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
  },
  commitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  commitIcon: {
    width: 28,
    alignItems: 'flex-start',
    paddingTop: spacing['2xs'],
  },
  commitInfo: {
    flex: 1,
  },
  commitMessage: {
    color: colors.text.primary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  commitAuthor: {
    marginTop: spacing['2xs'],
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
  },
});
