/**
 * ID Generation utilities
 */

import { nanoid, customAlphabet } from 'nanoid';

// Standard ID for database records (21 chars)
export const generateId = (): string => nanoid();

// Short token for render URLs (8 chars, URL-safe)
const tokenAlphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
const generateToken = customAlphabet(tokenAlphabet, 8);

export const generateRenderToken = (): string => generateToken();

// User code for device auth (6 chars, uppercase, easy to type)
const userCodeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I, O, 0, 1
const generateUserCode = customAlphabet(userCodeAlphabet, 6);

export const generateDeviceUserCode = (): string => {
  const code = generateUserCode();
  // Format as XXX-XXX for readability
  return `${code.slice(0, 3)}-${code.slice(3)}`;
};

// Device code for CLI polling (longer, secure)
export const generateDeviceCode = (): string => nanoid(32);

// API key (prefix + random)
export const generateApiKey = (): string => {
  return `lw_${nanoid(32)}`;
};

// Slug from name
export const slugify = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
};
