import { AppState, AppStateStatus } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { eq, like, or } from 'drizzle-orm';
import {
  db,
  passwordEntries,
  vaultMeta,
  type PasswordEntry,
  type NewPasswordEntry,
} from './database';
import {
  generateSalt,
  deriveKey,
  keyVerificationHash,
  verifyMasterPassword,
  encrypt,
  decrypt,
} from './encryption';

// Secure store keys
const BIOMETRIC_KEY_STORE = 'ym_vault_biometric_key';

// Session state (held in memory only)
let sessionKey: string | null = null;
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

export interface CredentialEntry {
  id: string;
  site: string;
  email: string;
  encryptedPassword: string;
  iv: string;
  notes: string | null;
  category: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DecryptedCredential {
  id: string;
  site: string;
  email: string;
  password: string;
  notes: string | null;
  category: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AddCredentialInput {
  site: string;
  email: string;
  password: string;
  notes?: string;
  category?: string;
}

export interface UpdateCredentialInput {
  id: string;
  site?: string;
  email?: string;
  password?: string;
  notes?: string;
  category?: string;
}

/**
 * Generates a UUID v4
 */
function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Handle app state changes - lock vault when app goes to background
 */
function handleAppStateChange(nextAppState: AppStateStatus): void {
  if (nextAppState === 'background' || nextAppState === 'inactive') {
    lock();
  }
}

/**
 * Start listening for app state changes
 */
function startAppStateListener(): void {
  if (!appStateSubscription) {
    appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
  }
}

/**
 * Stop listening for app state changes
 */
function stopAppStateListener(): void {
  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }
}

/**
 * Check if a vault exists (has been created)
 */
export async function checkVaultExists(): Promise<boolean> {
  try {
    const rows = await db.select().from(vaultMeta).limit(1);
    return rows.length > 0;
  } catch {
    return false;
  }
}

/**
 * Check if vault is currently unlocked
 */
export function isUnlocked(): boolean {
  return sessionKey !== null;
}

/**
 * Check if biometric authentication is available
 */
export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;

    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return isEnrolled;
  } catch {
    return false;
  }
}

/**
 * Check if biometric is enabled for vault
 */
export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const rows = await db.select().from(vaultMeta).limit(1);
    if (rows.length === 0) return false;
    return rows[0].biometricEnabled === true;
  } catch {
    return false;
  }
}

/**
 * Get supported biometric types
 */
export async function getSupportedBiometricTypes(): Promise<LocalAuthentication.AuthenticationType[]> {
  try {
    return await LocalAuthentication.supportedAuthenticationTypesAsync();
  } catch {
    return [];
  }
}

/**
 * Create a new vault with master password
 */
export async function createVault(masterPassword: string): Promise<void> {
  if (masterPassword.length < 8) {
    throw new Error('Master password must be at least 8 characters');
  }

  // Check if vault already exists
  const exists = await checkVaultExists();
  if (exists) {
    throw new Error('Vault already exists');
  }

  // Generate salt and derive key
  const salt = await generateSalt();
  const derivedKey = await deriveKey(masterPassword, salt);
  const verificationHash = await keyVerificationHash(derivedKey);

  // Store vault metadata
  await db.insert(vaultMeta).values({
    id: 'vault_config',
    salt,
    keyVerificationHash: verificationHash,
    biometricEnabled: false,
    createdAt: new Date(),
  });

  // Set session key and start listener
  sessionKey = derivedKey;
  startAppStateListener();
}

/**
 * Unlock vault with master password
 */
export async function unlockWithPassword(masterPassword: string): Promise<boolean> {
  try {
    const rows = await db.select().from(vaultMeta).limit(1);
    if (rows.length === 0) {
      throw new Error('Vault not found');
    }

    const meta = rows[0];
    const isValid = await verifyMasterPassword(
      masterPassword,
      meta.salt,
      meta.keyVerificationHash
    );

    if (!isValid) {
      return false;
    }

    // Derive and store session key
    sessionKey = await deriveKey(masterPassword, meta.salt);
    startAppStateListener();
    return true;
  } catch {
    return false;
  }
}

/**
 * Enable biometric authentication
 * Requires master password to verify and store derived key securely
 */
export async function enableBiometric(masterPassword: string): Promise<boolean> {
  try {
    // Verify biometric is available
    const available = await isBiometricAvailable();
    if (!available) {
      throw new Error('Biometric authentication not available');
    }

    // Verify master password first
    const rows = await db.select().from(vaultMeta).limit(1);
    if (rows.length === 0) {
      throw new Error('Vault not found');
    }

    const meta = rows[0];
    const isValid = await verifyMasterPassword(
      masterPassword,
      meta.salt,
      meta.keyVerificationHash
    );

    if (!isValid) {
      throw new Error('Invalid master password');
    }

    // Derive key and store securely
    const derivedKey = await deriveKey(masterPassword, meta.salt);
    
    // Store in secure store (protected by device biometrics)
    await SecureStore.setItemAsync(BIOMETRIC_KEY_STORE, derivedKey, {
      requireAuthentication: true,
      authenticationPrompt: 'Authenticate to enable biometric unlock',
    });

    // Update vault meta
    await db
      .update(vaultMeta)
      .set({ biometricEnabled: true })
      .where(eq(vaultMeta.id, 'vault_config'));

    return true;
  } catch (error) {
    console.error('Failed to enable biometric:', error);
    return false;
  }
}

/**
 * Disable biometric authentication
 */
export async function disableBiometric(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(BIOMETRIC_KEY_STORE);
    await db
      .update(vaultMeta)
      .set({ biometricEnabled: false })
      .where(eq(vaultMeta.id, 'vault_config'));
  } catch (error) {
    console.error('Failed to disable biometric:', error);
  }
}

/**
 * Unlock vault with biometric authentication
 */
export async function unlockWithBiometric(): Promise<boolean> {
  try {
    // Check if biometric is enabled
    const enabled = await isBiometricEnabled();
    if (!enabled) {
      throw new Error('Biometric not enabled');
    }

    // Authenticate with biometrics
    const authResult = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Your Manager Vault',
      fallbackLabel: 'Use password',
      disableDeviceFallback: false,
    });

    if (!authResult.success) {
      return false;
    }

    // Retrieve the stored key
    const storedKey = await SecureStore.getItemAsync(BIOMETRIC_KEY_STORE, {
      requireAuthentication: true,
      authenticationPrompt: 'Authenticate to unlock vault',
    });

    if (!storedKey) {
      throw new Error('Biometric key not found');
    }

    sessionKey = storedKey;
    startAppStateListener();
    return true;
  } catch (error) {
    console.error('Biometric unlock failed:', error);
    return false;
  }
}

/**
 * Lock the vault (clear session key)
 */
export function lock(): void {
  sessionKey = null;
  stopAppStateListener();
}

/**
 * Get all credential entries (encrypted)
 */
export async function getAll(): Promise<CredentialEntry[]> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  const rows = await db.select().from(passwordEntries);
  return rows.map((row) => ({
    id: row.id,
    site: row.site,
    email: row.email,
    encryptedPassword: row.encryptedPassword,
    iv: row.iv,
    notes: row.notes,
    category: row.category,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

/**
 * Search credentials by site or email
 */
export async function search(query: string): Promise<CredentialEntry[]> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  if (!query.trim()) {
    return getAll();
  }

  const searchTerm = `%${query.toLowerCase()}%`;
  const rows = await db
    .select()
    .from(passwordEntries)
    .where(
      or(
        like(passwordEntries.site, searchTerm),
        like(passwordEntries.email, searchTerm)
      )
    );

  return rows.map((row) => ({
    id: row.id,
    site: row.site,
    email: row.email,
    encryptedPassword: row.encryptedPassword,
    iv: row.iv,
    notes: row.notes,
    category: row.category,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

/**
 * Add a new credential entry
 */
export async function addEntry(input: AddCredentialInput): Promise<CredentialEntry> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  const { site, email, password, notes, category } = input;

  // Encrypt the password
  const { encrypted, iv } = await encrypt(password, sessionKey);

  const id = generateId();
  const now = new Date();

  await db.insert(passwordEntries).values({
    id,
    site,
    email,
    encryptedPassword: encrypted,
    iv,
    notes: notes || null,
    category: category || 'other',
    createdAt: now,
    updatedAt: now,
  });

  return {
    id,
    site,
    email,
    encryptedPassword: encrypted,
    iv,
    notes: notes || null,
    category: category || 'other',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Update an existing credential entry
 */
export async function updateEntry(input: UpdateCredentialInput): Promise<CredentialEntry | null> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  const { id, site, email, password, notes, category } = input;

  // Get existing entry
  const existing = await db
    .select()
    .from(passwordEntries)
    .where(eq(passwordEntries.id, id))
    .limit(1);

  if (existing.length === 0) {
    return null;
  }

  const currentEntry = existing[0];
  const updateData: Partial<NewPasswordEntry> = {
    updatedAt: new Date(),
  };

  if (site !== undefined) updateData.site = site;
  if (email !== undefined) updateData.email = email;
  if (notes !== undefined) updateData.notes = notes;
  if (category !== undefined) updateData.category = category;

  // If password is being updated, re-encrypt
  if (password !== undefined) {
    const { encrypted, iv } = await encrypt(password, sessionKey);
    updateData.encryptedPassword = encrypted;
    updateData.iv = iv;
  }

  await db
    .update(passwordEntries)
    .set(updateData)
    .where(eq(passwordEntries.id, id));

  // Fetch updated entry
  const updated = await db
    .select()
    .from(passwordEntries)
    .where(eq(passwordEntries.id, id))
    .limit(1);

  if (updated.length === 0) return null;

  const row = updated[0];
  return {
    id: row.id,
    site: row.site,
    email: row.email,
    encryptedPassword: row.encryptedPassword,
    iv: row.iv,
    notes: row.notes,
    category: row.category,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Delete a credential entry
 */
export async function deleteEntry(id: string): Promise<boolean> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  const result = await db
    .delete(passwordEntries)
    .where(eq(passwordEntries.id, id));

  return true;
}

/**
 * Decrypt a credential's password
 */
export async function decryptPassword(entry: CredentialEntry): Promise<string> {
  if (!sessionKey) {
    throw new Error('Vault is locked');
  }

  return decrypt(entry.encryptedPassword, sessionKey, entry.iv);
}

/**
 * Get a fully decrypted credential
 */
export async function getDecryptedCredential(
  entry: CredentialEntry
): Promise<DecryptedCredential> {
  const password = await decryptPassword(entry);
  return {
    id: entry.id,
    site: entry.site,
    email: entry.email,
    password,
    notes: entry.notes,
    category: entry.category,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

/**
 * Delete the entire vault (for reset purposes)
 */
export async function deleteVault(): Promise<void> {
  // Clear session
  lock();

  // Delete all credentials
  await db.delete(passwordEntries);

  // Delete vault metadata
  await db.delete(vaultMeta);

  // Remove biometric key if exists
  try {
    await SecureStore.deleteItemAsync(BIOMETRIC_KEY_STORE);
  } catch {
    // Ignore errors
  }
}
