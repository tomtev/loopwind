/**
 * CLI Authentication - credential storage and management
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const LOOPWIND_DIR = join(homedir(), '.loopwind');
const CREDENTIALS_FILE = join(LOOPWIND_DIR, 'credentials.json');

export interface Credentials {
  token: string;
  user: {
    id: string;
    username: string;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  expiresAt?: string;
}

/**
 * Ensure ~/.loopwind directory exists
 */
async function ensureDir(): Promise<void> {
  if (!existsSync(LOOPWIND_DIR)) {
    await mkdir(LOOPWIND_DIR, { recursive: true });
  }
}

/**
 * Save credentials to disk
 */
export async function saveCredentials(credentials: Credentials): Promise<void> {
  await ensureDir();
  await writeFile(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2), 'utf-8');
}

/**
 * Load credentials from disk
 */
export async function loadCredentials(): Promise<Credentials | null> {
  try {
    if (!existsSync(CREDENTIALS_FILE)) {
      return null;
    }
    const data = await readFile(CREDENTIALS_FILE, 'utf-8');
    return JSON.parse(data) as Credentials;
  } catch {
    return null;
  }
}

/**
 * Clear credentials (logout)
 */
export async function clearCredentials(): Promise<void> {
  try {
    const { unlink } = await import('fs/promises');
    await unlink(CREDENTIALS_FILE);
  } catch {
    // File doesn't exist, that's fine
  }
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  const credentials = await loadCredentials();
  if (!credentials) return false;

  // Check expiration if set
  if (credentials.expiresAt) {
    const expiry = new Date(credentials.expiresAt);
    if (expiry < new Date()) {
      await clearCredentials();
      return false;
    }
  }

  return true;
}

/**
 * Get current token, throw if not authenticated
 */
export async function getToken(): Promise<string> {
  const credentials = await loadCredentials();
  if (!credentials) {
    throw new Error('Not authenticated. Run: loopwind login');
  }
  return credentials.token;
}

/**
 * Get current organization ID
 */
export async function getOrgId(): Promise<string> {
  const credentials = await loadCredentials();
  if (!credentials) {
    throw new Error('Not authenticated. Run: loopwind login');
  }
  return credentials.organization.id;
}
