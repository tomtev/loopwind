/**
 * API client for Loopwind Platform
 */

import { getToken, loadCredentials, saveCredentials, type Credentials } from './auth.js';

const API_BASE_URL = process.env.LOOPWIND_API_URL || 'https://loopwind-api.loopwind.dev';
const APP_BASE_URL = process.env.LOOPWIND_APP_URL || 'https://app.loopwind.dev';

export { API_BASE_URL, APP_BASE_URL };

interface ApiError {
  error: string;
  details?: unknown;
}

interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete: string;
  expires_in: number;
  interval: number;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface MeResponse {
  user: {
    id: string;
    github_username: string;
    email: string | null;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}

interface PublishResponse {
  id: string;
  name: string;
  version: number;
  token: string;
  render_url: string;
  created: boolean;
}

interface Template {
  id: string;
  name: string;
  version: number;
  created_at: string;
  updated_at: string;
}

interface Organization {
  id: string;
  name: string;
  slug: string;
  role?: string;
}

// Current org override for API requests
let currentOrgId: string | null = null;

export function setCurrentOrg(orgId: string | null) {
  currentOrgId = orgId;
}

/**
 * Make authenticated API request
 */
async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  if (currentOrgId) {
    headers['X-Org-Id'] = currentOrgId;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = (await response.json()) as ApiError;
    throw new Error(error.error || `API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Start device code flow for CLI login
 */
export async function startDeviceFlow(): Promise<DeviceCodeResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/device/code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const error = (await response.json()) as ApiError;
    throw new Error(error.error || 'Failed to start login');
  }

  return response.json() as Promise<DeviceCodeResponse>;
}

/**
 * Poll for device code authorization
 */
export async function pollForToken(
  deviceCode: string,
  interval: number = 5000
): Promise<TokenResponse> {
  while (true) {
    const response = await fetch(`${API_BASE_URL}/auth/device/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_code: deviceCode }),
    });

    const data = (await response.json()) as TokenResponse | { error: string; error_description: string };

    if ('access_token' in data) {
      return data;
    }

    if ('error' in data) {
      if (data.error === 'authorization_pending') {
        // Keep polling
        await new Promise((resolve) => setTimeout(resolve, interval));
        continue;
      }
      throw new Error(data.error_description || data.error);
    }
  }
}

/**
 * Get current user and organization info
 */
export async function getMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/organizations/current');
}

/**
 * Fetch user info and update credentials
 */
export async function fetchAndSaveUserInfo(token: string): Promise<Credentials> {
  const response = await fetch(`${API_BASE_URL}/organizations/current`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to get user info');
  }

  const org = await response.json() as {
    id: string;
    name: string;
    slug: string;
  };

  // Parse token to get user ID (JWT)
  const payload = JSON.parse(atob(token.split('.')[1]));

  const credentials: Credentials = {
    token,
    user: {
      id: payload.sub,
      username: '', // Will be filled from API
    },
    organization: {
      id: org.id,
      name: org.name,
      slug: org.slug,
    },
    expiresAt: new Date(payload.exp * 1000).toISOString(),
  };

  await saveCredentials(credentials);
  return credentials;
}

/**
 * List templates
 */
export async function listTemplates(): Promise<Template[]> {
  const response = await apiRequest<{ templates: Template[] }>('/templates');
  return response.templates;
}

/**
 * Publish template
 */
export async function publishTemplate(
  name: string,
  bundleBase64: string,
  meta?: {
    description?: string;
    schema?: Record<string, unknown>;
    defaults?: Record<string, unknown>;
  }
): Promise<PublishResponse> {
  return apiRequest<PublishResponse>('/templates', {
    method: 'POST',
    body: JSON.stringify({
      name,
      bundle: bundleBase64,
      meta,
    }),
  });
}

/**
 * Delete template
 */
export async function deleteTemplate(name: string): Promise<void> {
  await apiRequest(`/templates/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
}

/**
 * List user's organizations
 */
export async function listOrganizations(): Promise<Organization[]> {
  const response = await apiRequest<{ organizations: Organization[] }>('/organizations');
  return response.organizations;
}

export type { Organization };
