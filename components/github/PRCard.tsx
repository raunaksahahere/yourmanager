import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  borderRadius,
  colors,
  spacing,
  typography,
} from '@/constants/theme';
import Card from '@/components/ui/Card';
import type { GitHubPullRequest } from '@/lib/github';

const TEAL = colors.modules.github;

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

interface PRCardProps {
  pullRequest: GitHubPullRequest;
}

export default function PRCard({ pullRequest }: PRCardProps) {
  return (
    <Card radius="lg" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.statusRow}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Open</Text>
        </View>

        <View style={styles.repoBadge}>
          <MaterialCommunityIcons name="source-repository" size={14} color={TEAL} />
          <Text style={styles.repoBadgeText} numberOfLines={1}>
            {pullRequest.repositoryFullName}
          </Text>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {pullRequest.title}
      </Text>

      {pullRequest.labels.length > 0 ? (
        <View style={styles.labelsRow}>
          {pullRequest.labels.map((label) => (
            <View key={label} style={styles.labelChip}>
              <Text style={styles.labelChipText} numberOfLines={1}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.success,
  },
  statusText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  repoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '62%',
    gap: spacing.xs,
  },
  repoBadgeText: {
    color: TEAL,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  title: {
    marginTop: spacing.md,
    color: colors.text.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 24,
  },
  labelsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  labelChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    borderWidth: 0.5,
    borderColor: withOpacity(colors.border, 0.9),
  },
  labelChipText: {
    color: colors.text.secondary,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
});
