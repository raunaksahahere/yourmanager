import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import {
  colors,
  spacing,
  typography,
  borderRadius,
} from '@/constants/theme';
import Card from '@/components/ui/Card';
import type { CredentialEntry } from '@/lib/passwords-store';
import { decryptPassword } from '@/lib/passwords-store';

const CORAL = colors.modules.passwords;

interface CredentialCardProps {
  credential: CredentialEntry;
  onDelete: (id: string) => void;
  onPress?: (credential: CredentialEntry) => void;
}

function getInitial(site: string): string {
  return site.charAt(0).toUpperCase();
}

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export default function CredentialCard({
  credential,
  onDelete,
  onPress,
}: CredentialCardProps) {
  const [isCopying, setIsCopying] = useState(false);

  const handleCopyPassword = async () => {
    setIsCopying(true);
    try {
      const password = await decryptPassword(credential);
      await Clipboard.setStringAsync(password);
      Alert.alert('Copied', 'Password copied to clipboard');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy password');
    } finally {
      setIsCopying(false);
    }
  };

  const handleCopyEmail = async () => {
    await Clipboard.setStringAsync(credential.email);
    Alert.alert('Copied', 'Email copied to clipboard');
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Credential',
      `Are you sure you want to delete the credential for ${credential.site}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(credential.id),
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      onPress={() => onPress?.(credential)}
      activeOpacity={0.7}
    >
      <Card radius="lg" style={styles.card}>
        <View style={styles.content}>
        {/* Avatar with initial */}
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitial(credential.site)}</Text>
          </View>

        {/* Site and email info */}
          <View style={styles.info}>
            <Text style={styles.siteName} numberOfLines={1}>
              {credential.site}
            </Text>
            <TouchableOpacity onPress={handleCopyEmail} activeOpacity={0.7}>
              <Text style={styles.email} numberOfLines={1}>
                {credential.email}
              </Text>
            </TouchableOpacity>
          </View>

        {/* Action buttons */}
          <View style={styles.actions}>
          {/* Copy password button */}
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCopyPassword}
              disabled={isCopying}
              activeOpacity={0.7}
            >
              {isCopying ? (
                <ActivityIndicator size="small" color={CORAL} />
              ) : (
                <MaterialCommunityIcons
                  name="content-copy"
                  size={20}
                  color={CORAL}
                />
              )}
            </TouchableOpacity>

          {/* Delete button */}
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleDelete}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="trash-can-outline"
                size={20}
                color={colors.text.secondary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.xs,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    backgroundColor: withOpacity(CORAL, 0.18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: CORAL,
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  siteName: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  email: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: withOpacity(colors.border, 0.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
