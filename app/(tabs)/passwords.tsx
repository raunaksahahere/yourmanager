import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  colors,
  spacing,
  typography,
  borderRadius,
} from '@/constants/theme';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import {
  checkVaultExists,
  createVault,
  unlockWithPassword,
  unlockWithBiometric,
  isBiometricAvailable,
  isBiometricEnabled,
  lock,
  isUnlocked,
  getAll,
  search,
  addEntry,
  deleteEntry,
  type CredentialEntry,
} from '@/lib/passwords-store';
import CredentialCard from '@/components/passwords/CredentialCard';
import AddCredentialSheet from '@/components/passwords/AddCredentialSheet';

const CORAL = colors.modules.passwords;

type VaultState = 'loading' | 'create' | 'unlock' | 'unlocked';

function withOpacity(hexColor: string, opacity: number): string {
  const normalizedHex = hexColor.replace('#', '');
  const red = parseInt(normalizedHex.slice(0, 2), 16);
  const green = parseInt(normalizedHex.slice(2, 4), 16);
  const blue = parseInt(normalizedHex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export default function PasswordsScreen() {
  const [vaultState, setVaultState] = useState<VaultState>('loading');
  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddSheetVisible, setIsAddSheetVisible] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const loadCredentials = useCallback(async (query = searchQuery) => {
    try {
      const entries = query.trim()
        ? await search(query)
        : await getAll();
      setCredentials(entries);
    } catch (err) {
      console.error('Failed to load credentials:', err);
    }
  }, [searchQuery]);

  // Check vault status on mount and focus
  const checkVaultStatus = useCallback(async () => {
    try {
      if (isUnlocked()) {
        setVaultState('unlocked');
        await loadCredentials();
        return;
      }

      const exists = await checkVaultExists();
      if (exists) {
        setVaultState('unlock');
        // Check biometric availability
        const [available, enabled] = await Promise.all([
          isBiometricAvailable(),
          isBiometricEnabled(),
        ]);
        setBiometricAvailable(available);
        setBiometricEnabled(enabled);
      } else {
        setVaultState('create');
      }
    } catch {
      setVaultState('create');
    }
  }, [loadCredentials]);

  useFocusEffect(
    useCallback(() => {
      checkVaultStatus();
    }, [checkVaultStatus])
  );

  // Handle app state changes for auto-lock
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && vaultState === 'unlocked') {
        // Check if still unlocked after returning to foreground
        if (!isUnlocked()) {
          setVaultState('unlock');
          setMasterPassword('');
          setCredentials([]);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [vaultState]);

  const handleCreateVault = async () => {
    setError('');

    if (masterPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (masterPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsProcessing(true);
    try {
      await createVault(masterPassword);
      setVaultState('unlocked');
      setMasterPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError('Failed to create vault');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnlock = async () => {
    setError('');

    if (!masterPassword) {
      setError('Please enter your master password');
      return;
    }

    setIsProcessing(true);
    try {
      const success = await unlockWithPassword(masterPassword);
      if (success) {
        setVaultState('unlocked');
        setMasterPassword('');
        await loadCredentials();
      } else {
        setError('Incorrect password');
      }
    } catch (err) {
      setError('Failed to unlock vault');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBiometricUnlock = async () => {
    setError('');
    setIsProcessing(true);
    try {
      const success = await unlockWithBiometric();
      if (success) {
        setVaultState('unlocked');
        await loadCredentials();
      } else {
        setError('Biometric authentication failed');
      }
    } catch (err) {
      setError('Biometric authentication not available');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLock = () => {
    lock();
    setVaultState('unlock');
    setCredentials([]);
    setSearchQuery('');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadCredentials();
    setIsRefreshing(false);
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (vaultState === 'unlocked') {
      await loadCredentials(query);
    }
  };

  const handleAddCredential = async (data: {
    site: string;
    email: string;
    password: string;
    notes?: string;
  }) => {
    await addEntry(data);
    await loadCredentials();
  };

  const handleDeleteCredential = async (id: string) => {
    try {
      await deleteEntry(id);
      await loadCredentials();
    } catch (err) {
      Alert.alert('Error', 'Failed to delete credential');
    }
  };

  // Create Vault State
  if (vaultState === 'loading') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <LoadingSpinner
          title="Loading vault"
          subtitle="Checking your local encrypted credentials."
        />
      </SafeAreaView>
    );
  }

  if (vaultState === 'create') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.authContainer}>
          <View style={styles.iconWrapper}>
            <MaterialCommunityIcons name="shield-lock" size={64} color={CORAL} />
          </View>
          
          <Text style={styles.authTitle}>Create Your Vault</Text>
          <Text style={styles.authSubtitle}>
            Set a master password to secure your credentials
          </Text>

          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Master Password"
                placeholderTextColor={colors.text.tertiary}
                value={masterPassword}
                onChangeText={(text) => {
                  setMasterPassword(text);
                  setError('');
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={22}
                  color={colors.text.secondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                placeholderTextColor={colors.text.tertiary}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setError('');
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <Text style={styles.hint}>Minimum 8 characters</Text>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.primaryButton, isProcessing && styles.buttonDisabled]}
            onPress={handleCreateVault}
            disabled={isProcessing}
            activeOpacity={0.8}
          >
            {isProcessing ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Create Vault</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (vaultState === 'unlock') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.authContainer}>
          <View style={styles.iconWrapper}>
            <MaterialCommunityIcons name="lock" size={64} color={CORAL} />
          </View>
          
          <Text style={styles.authTitle}>Unlock Vault</Text>
          <Text style={styles.authSubtitle}>
            Enter your master password to access credentials
          </Text>

          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Master Password"
                placeholderTextColor={colors.text.tertiary}
                value={masterPassword}
                onChangeText={(text) => {
                  setMasterPassword(text);
                  setError('');
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleUnlock}
                returnKeyType="go"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <MaterialCommunityIcons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={22}
                  color={colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.primaryButton, isProcessing && styles.buttonDisabled]}
            onPress={handleUnlock}
            disabled={isProcessing}
            activeOpacity={0.8}
          >
            {isProcessing ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Unlock</Text>
            )}
          </TouchableOpacity>

          {biometricAvailable && biometricEnabled && (
            <TouchableOpacity
              style={styles.biometricButton}
              onPress={handleBiometricUnlock}
              disabled={isProcessing}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name="fingerprint"
                size={28}
                color={CORAL}
              />
              <Text style={styles.biometricButtonText}>
                Use Biometrics
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // Unlocked State
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Password Vault</Text>
        <TouchableOpacity
          style={styles.lockButton}
          onPress={handleLock}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="lock" size={22} color={CORAL} />
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={colors.text.tertiary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search credentials..."
          placeholderTextColor={colors.text.tertiary}
          value={searchQuery}
          onChangeText={handleSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery ? (
          <TouchableOpacity
            onPress={() => handleSearch('')}
            style={styles.clearButton}
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={18}
              color={colors.text.tertiary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Credentials list */}
      <FlatList
        data={credentials}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CredentialCard
            credential={item}
            onDelete={handleDeleteCredential}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={CORAL}
            colors={[CORAL]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListEmptyComponent={
          <EmptyState
            accentColor={CORAL}
            iconName="key-variant"
            title={searchQuery ? 'No credentials found' : 'No credentials yet'}
            subtitle={
              searchQuery
                ? 'Try a different search term'
                : 'Tap + to add your first credential'
            }
            style={styles.emptyContainer}
          />
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setIsAddSheetVisible(true)}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons name="plus" size={28} color={colors.white} />
      </TouchableOpacity>

      {/* Add Credential Sheet */}
      <AddCredentialSheet
        visible={isAddSheetVisible}
        onClose={() => setIsAddSheetVisible(false)}
        onSave={handleAddCredential}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  authContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  iconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: withOpacity(CORAL, 0.15),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
  },
  authTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  authSubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  inputContainer: {
    width: '100%',
    marginBottom: spacing.lg,
  },
  inputWrapper: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    paddingRight: 50,
    fontSize: typography.fontSize.md,
    color: colors.text.primary,
  },
  eyeButton: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  hint: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
    marginTop: spacing.xs,
    marginLeft: spacing.sm,
  },
  errorText: {
    fontSize: typography.fontSize.sm,
    color: CORAL,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  primaryButton: {
    width: '100%',
    backgroundColor: CORAL,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.white,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  biometricButtonText: {
    fontSize: typography.fontSize.md,
    color: CORAL,
    marginLeft: spacing.sm,
    fontWeight: typography.fontWeight.medium,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  headerTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  lockButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    backgroundColor: withOpacity(CORAL, 0.15),
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.elevated,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.md,
    color: colors.text.primary,
    paddingVertical: spacing.md,
  },
  clearButton: {
    padding: spacing.xs,
  },
  listContent: {
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  emptyContainer: {
    paddingTop: spacing['6xl'],
  },
  fab: {
    position: 'absolute',
    bottom: spacing['2xl'],
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: CORAL,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: CORAL,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
