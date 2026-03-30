import * as Crypto from 'expo-crypto';

// Constants for PBKDF2 key derivation
const PBKDF2_ITERATIONS = 200000;
const KEY_LENGTH = 32; // 256 bits for AES-256
const SALT_LENGTH = 16; // 128 bits
const IV_LENGTH = 16; // 128 bits for AES-CBC

/**
 * Generates a cryptographically secure random salt
 * @returns Base64 encoded salt string
 */
export async function generateSalt(): Promise<string> {
  const saltBytes = await Crypto.getRandomBytesAsync(SALT_LENGTH);
  return uint8ArrayToBase64(saltBytes);
}

/**
 * Generates a random IV for AES-CBC encryption
 * @returns Base64 encoded IV string
 */
export async function generateIV(): Promise<string> {
  const ivBytes = await Crypto.getRandomBytesAsync(IV_LENGTH);
  return uint8ArrayToBase64(ivBytes);
}

/**
 * Derives an encryption key from master password using PBKDF2
 * @param password - The master password
 * @param salt - Base64 encoded salt
 * @returns Base64 encoded derived key
 */
export async function deriveKey(
  password: string,
  salt: string
): Promise<string> {
  // Convert password and salt to appropriate formats
  const passwordBuffer = stringToUint8Array(password);
  const saltBuffer = base64ToUint8Array(salt);

  // Use PBKDF2 with SHA-256, 200k iterations
  const derivedKey = await pbkdf2(
    passwordBuffer,
    saltBuffer,
    PBKDF2_ITERATIONS,
    KEY_LENGTH
  );

  return uint8ArrayToBase64(derivedKey);
}

/**
 * Creates a verification hash of the derived key
 * Used to verify master password without storing the key
 * @param derivedKey - Base64 encoded derived key
 * @returns SHA-256 hash of the key as hex string
 */
export async function keyVerificationHash(derivedKey: string): Promise<string> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    derivedKey
  );
  return hash;
}

/**
 * Verifies a master password against stored vault metadata
 * @param password - The master password to verify
 * @param salt - Base64 encoded salt from vault meta
 * @param storedHash - The stored verification hash
 * @returns True if password is correct, false otherwise
 */
export async function verifyMasterPassword(
  password: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  try {
    const derivedKey = await deriveKey(password, salt);
    const hash = await keyVerificationHash(derivedKey);
    return hash === storedHash;
  } catch {
    return false;
  }
}

/**
 * Encrypts plaintext using AES-256-CBC
 * @param plaintext - The text to encrypt
 * @param key - Base64 encoded encryption key
 * @returns Object containing encrypted data and IV (both base64 encoded)
 */
export async function encrypt(
  plaintext: string,
  key: string
): Promise<{ encrypted: string; iv: string }> {
  const iv = await generateIV();
  const ivBuffer = base64ToUint8Array(iv);
  const keyBuffer = base64ToUint8Array(key);
  const plaintextBuffer = stringToUint8Array(plaintext);

  // AES-256-CBC encryption
  const encrypted = await aes256CbcEncrypt(plaintextBuffer, keyBuffer, ivBuffer);

  return {
    encrypted: uint8ArrayToBase64(encrypted),
    iv,
  };
}

/**
 * Decrypts ciphertext using AES-256-CBC
 * @param encrypted - Base64 encoded encrypted data
 * @param key - Base64 encoded encryption key
 * @param iv - Base64 encoded initialization vector
 * @returns Decrypted plaintext
 */
export async function decrypt(
  encrypted: string,
  key: string,
  iv: string
): Promise<string> {
  const ivBuffer = base64ToUint8Array(iv);
  const keyBuffer = base64ToUint8Array(key);
  const encryptedBuffer = base64ToUint8Array(encrypted);

  // AES-256-CBC decryption
  const decrypted = await aes256CbcDecrypt(encryptedBuffer, keyBuffer, ivBuffer);

  return uint8ArrayToString(decrypted);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * PBKDF2 implementation using expo-crypto
 */
async function pbkdf2(
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  keyLength: number
): Promise<Uint8Array> {
  const hashLength = 32; // SHA-256 produces 32 bytes
  const numBlocks = Math.ceil(keyLength / hashLength);
  const result = new Uint8Array(keyLength);

  for (let blockNum = 1; blockNum <= numBlocks; blockNum++) {
    // First iteration: HMAC(password, salt || INT(blockNum))
    const blockData = new Uint8Array(salt.length + 4);
    blockData.set(salt, 0);
    blockData[salt.length] = (blockNum >> 24) & 0xff;
    blockData[salt.length + 1] = (blockNum >> 16) & 0xff;
    blockData[salt.length + 2] = (blockNum >> 8) & 0xff;
    blockData[salt.length + 3] = blockNum & 0xff;

    let u = await hmacSha256(password, blockData);
    let xorResult = new Uint8Array(u);

    // Subsequent iterations
    for (let i = 1; i < iterations; i++) {
      u = await hmacSha256(password, u);
      for (let j = 0; j < hashLength; j++) {
        xorResult[j] ^= u[j];
      }
    }

    // Copy to result
    const offset = (blockNum - 1) * hashLength;
    const toCopy = Math.min(hashLength, keyLength - offset);
    result.set(xorResult.subarray(0, toCopy), offset);
  }

  return result;
}

/**
 * HMAC-SHA256 implementation
 */
async function hmacSha256(
  key: Uint8Array,
  message: Uint8Array
): Promise<Uint8Array> {
  const blockSize = 64;
  let keyToUse = key;

  // If key is longer than block size, hash it
  if (key.length > blockSize) {
    const hashHex = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      uint8ArrayToString(key)
    );
    keyToUse = hexToUint8Array(hashHex);
  }

  // Pad key to block size
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(keyToUse, 0);

  // Create inner and outer padded keys
  const innerPad = new Uint8Array(blockSize);
  const outerPad = new Uint8Array(blockSize);

  for (let i = 0; i < blockSize; i++) {
    innerPad[i] = paddedKey[i] ^ 0x36;
    outerPad[i] = paddedKey[i] ^ 0x5c;
  }

  // Inner hash: H(innerPad || message)
  const innerData = new Uint8Array(blockSize + message.length);
  innerData.set(innerPad, 0);
  innerData.set(message, blockSize);

  const innerHashHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    uint8ArrayToHex(innerData),
    { encoding: Crypto.CryptoEncoding.HEX }
  );
  const innerHash = hexToUint8Array(innerHashHex);

  // Outer hash: H(outerPad || innerHash)
  const outerData = new Uint8Array(blockSize + 32);
  outerData.set(outerPad, 0);
  outerData.set(innerHash, blockSize);

  const outerHashHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    uint8ArrayToHex(outerData),
    { encoding: Crypto.CryptoEncoding.HEX }
  );

  return hexToUint8Array(outerHashHex);
}

/**
 * AES-256-CBC encryption
 * Note: This is a software implementation. For production, consider using
 * a native crypto module for better performance.
 */
async function aes256CbcEncrypt(
  plaintext: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array
): Promise<Uint8Array> {
  // PKCS7 padding
  const blockSize = 16;
  const paddingLength = blockSize - (plaintext.length % blockSize);
  const padded = new Uint8Array(plaintext.length + paddingLength);
  padded.set(plaintext, 0);
  padded.fill(paddingLength, plaintext.length);

  const numBlocks = padded.length / blockSize;
  const result = new Uint8Array(padded.length);
  let previousBlock = iv;

  for (let i = 0; i < numBlocks; i++) {
    const block = padded.subarray(i * blockSize, (i + 1) * blockSize);

    // XOR with previous ciphertext block (or IV for first block)
    const xored = new Uint8Array(blockSize);
    for (let j = 0; j < blockSize; j++) {
      xored[j] = block[j] ^ previousBlock[j];
    }

    // AES block encryption
    const encrypted = await aesEncryptBlock(xored, key);
    result.set(encrypted, i * blockSize);
    previousBlock = encrypted;
  }

  return result;
}

/**
 * AES-256-CBC decryption
 */
async function aes256CbcDecrypt(
  ciphertext: Uint8Array,
  key: Uint8Array,
  iv: Uint8Array
): Promise<Uint8Array> {
  const blockSize = 16;
  const numBlocks = ciphertext.length / blockSize;
  const result = new Uint8Array(ciphertext.length);
  let previousBlock = iv;

  for (let i = 0; i < numBlocks; i++) {
    const block = ciphertext.subarray(i * blockSize, (i + 1) * blockSize);

    // AES block decryption
    const decrypted = await aesDecryptBlock(block, key);

    // XOR with previous ciphertext block (or IV for first block)
    for (let j = 0; j < blockSize; j++) {
      result[i * blockSize + j] = decrypted[j] ^ previousBlock[j];
    }

    previousBlock = block;
  }

  // Remove PKCS7 padding
  const paddingLength = result[result.length - 1];
  if (paddingLength > 0 && paddingLength <= blockSize) {
    return result.subarray(0, result.length - paddingLength);
  }

  return result;
}

// AES S-Box
const SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]);

// Inverse S-Box for decryption
const INV_SBOX = new Uint8Array([
  0x52, 0x09, 0x6a, 0xd5, 0x30, 0x36, 0xa5, 0x38, 0xbf, 0x40, 0xa3, 0x9e, 0x81, 0xf3, 0xd7, 0xfb,
  0x7c, 0xe3, 0x39, 0x82, 0x9b, 0x2f, 0xff, 0x87, 0x34, 0x8e, 0x43, 0x44, 0xc4, 0xde, 0xe9, 0xcb,
  0x54, 0x7b, 0x94, 0x32, 0xa6, 0xc2, 0x23, 0x3d, 0xee, 0x4c, 0x95, 0x0b, 0x42, 0xfa, 0xc3, 0x4e,
  0x08, 0x2e, 0xa1, 0x66, 0x28, 0xd9, 0x24, 0xb2, 0x76, 0x5b, 0xa2, 0x49, 0x6d, 0x8b, 0xd1, 0x25,
  0x72, 0xf8, 0xf6, 0x64, 0x86, 0x68, 0x98, 0x16, 0xd4, 0xa4, 0x5c, 0xcc, 0x5d, 0x65, 0xb6, 0x92,
  0x6c, 0x70, 0x48, 0x50, 0xfd, 0xed, 0xb9, 0xda, 0x5e, 0x15, 0x46, 0x57, 0xa7, 0x8d, 0x9d, 0x84,
  0x90, 0xd8, 0xab, 0x00, 0x8c, 0xbc, 0xd3, 0x0a, 0xf7, 0xe4, 0x58, 0x05, 0xb8, 0xb3, 0x45, 0x06,
  0xd0, 0x2c, 0x1e, 0x8f, 0xca, 0x3f, 0x0f, 0x02, 0xc1, 0xaf, 0xbd, 0x03, 0x01, 0x13, 0x8a, 0x6b,
  0x3a, 0x91, 0x11, 0x41, 0x4f, 0x67, 0xdc, 0xea, 0x97, 0xf2, 0xcf, 0xce, 0xf0, 0xb4, 0xe6, 0x73,
  0x96, 0xac, 0x74, 0x22, 0xe7, 0xad, 0x35, 0x85, 0xe2, 0xf9, 0x37, 0xe8, 0x1c, 0x75, 0xdf, 0x6e,
  0x47, 0xf1, 0x1a, 0x71, 0x1d, 0x29, 0xc5, 0x89, 0x6f, 0xb7, 0x62, 0x0e, 0xaa, 0x18, 0xbe, 0x1b,
  0xfc, 0x56, 0x3e, 0x4b, 0xc6, 0xd2, 0x79, 0x20, 0x9a, 0xdb, 0xc0, 0xfe, 0x78, 0xcd, 0x5a, 0xf4,
  0x1f, 0xdd, 0xa8, 0x33, 0x88, 0x07, 0xc7, 0x31, 0xb1, 0x12, 0x10, 0x59, 0x27, 0x80, 0xec, 0x5f,
  0x60, 0x51, 0x7f, 0xa9, 0x19, 0xb5, 0x4a, 0x0d, 0x2d, 0xe5, 0x7a, 0x9f, 0x93, 0xc9, 0x9c, 0xef,
  0xa0, 0xe0, 0x3b, 0x4d, 0xae, 0x2a, 0xf5, 0xb0, 0xc8, 0xeb, 0xbb, 0x3c, 0x83, 0x53, 0x99, 0x61,
  0x17, 0x2b, 0x04, 0x7e, 0xba, 0x77, 0xd6, 0x26, 0xe1, 0x69, 0x14, 0x63, 0x55, 0x21, 0x0c, 0x7d,
]);

// Round constants for key expansion
const RCON = new Uint8Array([
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36,
]);

/**
 * AES key expansion for 256-bit key
 */
function expandKey(key: Uint8Array): Uint8Array[] {
  const Nk = 8; // Key length in 32-bit words (256 / 32)
  const Nr = 14; // Number of rounds for AES-256
  const Nb = 4; // Block size in 32-bit words

  const expandedKey = new Uint8Array((Nr + 1) * Nb * 4);
  expandedKey.set(key, 0);

  let i = Nk;
  let temp = new Uint8Array(4);

  while (i < (Nr + 1) * Nb) {
    temp[0] = expandedKey[(i - 1) * 4];
    temp[1] = expandedKey[(i - 1) * 4 + 1];
    temp[2] = expandedKey[(i - 1) * 4 + 2];
    temp[3] = expandedKey[(i - 1) * 4 + 3];

    if (i % Nk === 0) {
      // RotWord
      const t = temp[0];
      temp[0] = temp[1];
      temp[1] = temp[2];
      temp[2] = temp[3];
      temp[3] = t;

      // SubWord
      temp[0] = SBOX[temp[0]];
      temp[1] = SBOX[temp[1]];
      temp[2] = SBOX[temp[2]];
      temp[3] = SBOX[temp[3]];

      // XOR with Rcon
      temp[0] ^= RCON[i / Nk - 1];
    } else if (Nk > 6 && i % Nk === 4) {
      // SubWord for AES-256
      temp[0] = SBOX[temp[0]];
      temp[1] = SBOX[temp[1]];
      temp[2] = SBOX[temp[2]];
      temp[3] = SBOX[temp[3]];
    }

    expandedKey[i * 4] = expandedKey[(i - Nk) * 4] ^ temp[0];
    expandedKey[i * 4 + 1] = expandedKey[(i - Nk) * 4 + 1] ^ temp[1];
    expandedKey[i * 4 + 2] = expandedKey[(i - Nk) * 4 + 2] ^ temp[2];
    expandedKey[i * 4 + 3] = expandedKey[(i - Nk) * 4 + 3] ^ temp[3];

    i++;
  }

  // Split into round keys
  const roundKeys: Uint8Array[] = [];
  for (let r = 0; r <= Nr; r++) {
    roundKeys.push(expandedKey.subarray(r * 16, (r + 1) * 16));
  }

  return roundKeys;
}

/**
 * Galois Field multiplication
 */
function gmul(a: number, b: number): number {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) {
      p ^= a;
    }
    const hiBitSet = a & 0x80;
    a <<= 1;
    if (hiBitSet) {
      a ^= 0x1b; // AES irreducible polynomial
    }
    b >>= 1;
  }
  return p & 0xff;
}

/**
 * AES single block encryption
 */
async function aesEncryptBlock(
  block: Uint8Array,
  key: Uint8Array
): Promise<Uint8Array> {
  const Nr = 14; // Rounds for AES-256
  const roundKeys = expandKey(key);
  const state = new Uint8Array(block);

  // Initial round key addition
  for (let i = 0; i < 16; i++) {
    state[i] ^= roundKeys[0][i];
  }

  // Main rounds
  for (let round = 1; round < Nr; round++) {
    // SubBytes
    for (let i = 0; i < 16; i++) {
      state[i] = SBOX[state[i]];
    }

    // ShiftRows
    shiftRows(state);

    // MixColumns
    mixColumns(state);

    // AddRoundKey
    for (let i = 0; i < 16; i++) {
      state[i] ^= roundKeys[round][i];
    }
  }

  // Final round (no MixColumns)
  for (let i = 0; i < 16; i++) {
    state[i] = SBOX[state[i]];
  }
  shiftRows(state);
  for (let i = 0; i < 16; i++) {
    state[i] ^= roundKeys[Nr][i];
  }

  return state;
}

/**
 * AES single block decryption
 */
async function aesDecryptBlock(
  block: Uint8Array,
  key: Uint8Array
): Promise<Uint8Array> {
  const Nr = 14; // Rounds for AES-256
  const roundKeys = expandKey(key);
  const state = new Uint8Array(block);

  // Initial round key addition
  for (let i = 0; i < 16; i++) {
    state[i] ^= roundKeys[Nr][i];
  }

  // Main rounds
  for (let round = Nr - 1; round > 0; round--) {
    // InvShiftRows
    invShiftRows(state);

    // InvSubBytes
    for (let i = 0; i < 16; i++) {
      state[i] = INV_SBOX[state[i]];
    }

    // AddRoundKey
    for (let i = 0; i < 16; i++) {
      state[i] ^= roundKeys[round][i];
    }

    // InvMixColumns
    invMixColumns(state);
  }

  // Final round
  invShiftRows(state);
  for (let i = 0; i < 16; i++) {
    state[i] = INV_SBOX[state[i]];
  }
  for (let i = 0; i < 16; i++) {
    state[i] ^= roundKeys[0][i];
  }

  return state;
}

function shiftRows(state: Uint8Array): void {
  // Row 1: shift left by 1
  let temp = state[1];
  state[1] = state[5];
  state[5] = state[9];
  state[9] = state[13];
  state[13] = temp;

  // Row 2: shift left by 2
  temp = state[2];
  state[2] = state[10];
  state[10] = temp;
  temp = state[6];
  state[6] = state[14];
  state[14] = temp;

  // Row 3: shift left by 3
  temp = state[15];
  state[15] = state[11];
  state[11] = state[7];
  state[7] = state[3];
  state[3] = temp;
}

function invShiftRows(state: Uint8Array): void {
  // Row 1: shift right by 1
  let temp = state[13];
  state[13] = state[9];
  state[9] = state[5];
  state[5] = state[1];
  state[1] = temp;

  // Row 2: shift right by 2
  temp = state[2];
  state[2] = state[10];
  state[10] = temp;
  temp = state[6];
  state[6] = state[14];
  state[14] = temp;

  // Row 3: shift right by 3
  temp = state[3];
  state[3] = state[7];
  state[7] = state[11];
  state[11] = state[15];
  state[15] = temp;
}

function mixColumns(state: Uint8Array): void {
  for (let c = 0; c < 4; c++) {
    const a = [state[c * 4], state[c * 4 + 1], state[c * 4 + 2], state[c * 4 + 3]];

    state[c * 4] = gmul(a[0], 2) ^ gmul(a[1], 3) ^ a[2] ^ a[3];
    state[c * 4 + 1] = a[0] ^ gmul(a[1], 2) ^ gmul(a[2], 3) ^ a[3];
    state[c * 4 + 2] = a[0] ^ a[1] ^ gmul(a[2], 2) ^ gmul(a[3], 3);
    state[c * 4 + 3] = gmul(a[0], 3) ^ a[1] ^ a[2] ^ gmul(a[3], 2);
  }
}

function invMixColumns(state: Uint8Array): void {
  for (let c = 0; c < 4; c++) {
    const a = [state[c * 4], state[c * 4 + 1], state[c * 4 + 2], state[c * 4 + 3]];

    state[c * 4] = gmul(a[0], 14) ^ gmul(a[1], 11) ^ gmul(a[2], 13) ^ gmul(a[3], 9);
    state[c * 4 + 1] = gmul(a[0], 9) ^ gmul(a[1], 14) ^ gmul(a[2], 11) ^ gmul(a[3], 13);
    state[c * 4 + 2] = gmul(a[0], 13) ^ gmul(a[1], 9) ^ gmul(a[2], 14) ^ gmul(a[3], 11);
    state[c * 4 + 3] = gmul(a[0], 11) ^ gmul(a[1], 13) ^ gmul(a[2], 9) ^ gmul(a[3], 14);
  }
}

// ============================================
// ENCODING UTILITIES
// ============================================

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function stringToUint8Array(str: string): Uint8Array {
  const bytes: number[] = [];

  for (const symbol of str) {
    const codePoint = symbol.codePointAt(0);

    if (codePoint === undefined) {
      continue;
    }

    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(0xe0 | (codePoint >> 12));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else {
      bytes.push(0xf0 | (codePoint >> 18));
      bytes.push(0x80 | ((codePoint >> 12) & 0x3f));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    }
  }

  return new Uint8Array(bytes);
}

function uint8ArrayToString(arr: Uint8Array): string {
  let result = '';

  for (let i = 0; i < arr.length; ) {
    const byte1 = arr[i];

    if (byte1 <= 0x7f) {
      result += String.fromCodePoint(byte1);
      i += 1;
      continue;
    }

    if ((byte1 & 0xe0) === 0xc0 && i + 1 < arr.length) {
      const codePoint = ((byte1 & 0x1f) << 6) | (arr[i + 1] & 0x3f);
      result += String.fromCodePoint(codePoint);
      i += 2;
      continue;
    }

    if ((byte1 & 0xf0) === 0xe0 && i + 2 < arr.length) {
      const codePoint =
        ((byte1 & 0x0f) << 12) |
        ((arr[i + 1] & 0x3f) << 6) |
        (arr[i + 2] & 0x3f);
      result += String.fromCodePoint(codePoint);
      i += 3;
      continue;
    }

    if ((byte1 & 0xf8) === 0xf0 && i + 3 < arr.length) {
      const codePoint =
        ((byte1 & 0x07) << 18) |
        ((arr[i + 1] & 0x3f) << 12) |
        ((arr[i + 2] & 0x3f) << 6) |
        (arr[i + 3] & 0x3f);
      result += String.fromCodePoint(codePoint);
      i += 4;
      continue;
    }

    result += '\uFFFD';
    i += 1;
  }

  return result;
}

function uint8ArrayToBase64(arr: Uint8Array): string {
  let result = '';

  for (let i = 0; i < arr.length; i += 3) {
    const byte1 = arr[i];
    const byte2 = i + 1 < arr.length ? arr[i + 1] : 0;
    const byte3 = i + 2 < arr.length ? arr[i + 2] : 0;

    const combined = (byte1 << 16) | (byte2 << 8) | byte3;

    result += BASE64_ALPHABET[(combined >> 18) & 0x3f];
    result += BASE64_ALPHABET[(combined >> 12) & 0x3f];
    result += i + 1 < arr.length ? BASE64_ALPHABET[(combined >> 6) & 0x3f] : '=';
    result += i + 2 < arr.length ? BASE64_ALPHABET[combined & 0x3f] : '=';
  }

  return result;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const sanitized = base64.replace(/\s/g, '');

  if (sanitized.length % 4 !== 0) {
    throw new Error('Invalid base64 string length');
  }

  const paddingLength = sanitized.endsWith('==') ? 2 : sanitized.endsWith('=') ? 1 : 0;
  const outputLength = (sanitized.length / 4) * 3 - paddingLength;
  const bytes = new Uint8Array(outputLength);

  let outputIndex = 0;

  for (let i = 0; i < sanitized.length; i += 4) {
    const char1 = sanitized[i];
    const char2 = sanitized[i + 1];
    const char3 = sanitized[i + 2];
    const char4 = sanitized[i + 3];

    const value1 = getBase64Value(char1);
    const value2 = getBase64Value(char2);
    const value3 = char3 === '=' ? 0 : getBase64Value(char3);
    const value4 = char4 === '=' ? 0 : getBase64Value(char4);

    const combined = (value1 << 18) | (value2 << 12) | (value3 << 6) | value4;

    if (outputIndex < outputLength) {
      bytes[outputIndex++] = (combined >> 16) & 0xff;
    }
    if (outputIndex < outputLength) {
      bytes[outputIndex++] = (combined >> 8) & 0xff;
    }
    if (outputIndex < outputLength) {
      bytes[outputIndex++] = combined & 0xff;
    }
  }

  return bytes;
}

function getBase64Value(char: string): number {
  const value = BASE64_ALPHABET.indexOf(char);

  if (value === -1) {
    throw new Error(`Invalid base64 character: ${char}`);
  }

  return value;
}

function uint8ArrayToHex(arr: Uint8Array): string {
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToUint8Array(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    arr[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return arr;
}

// Export utilities for testing
export const utils = {
  stringToUint8Array,
  uint8ArrayToString,
  uint8ArrayToBase64,
  base64ToUint8Array,
  uint8ArrayToHex,
  hexToUint8Array,
};
