import axios from 'axios';
import { supabase } from './supabaseClient';

// Keep this list aligned with lib/adminAuth.js in the backend.
const EXACT_ADMIN_PATHS = new Set([
  '/api/add-news',
  '/api/search-queries',
  '/api/trigger-fetch',
  '/api/batch-update-stories',
  '/api/find-missing-summaries',
  '/api/batch-generate-summaries',
  '/api/find-missing-images',
  '/api/generate-next-missing-image',
  '/api/regenerate-image',
  '/api/batch-generate-images',
  '/admin/missing-images',
]);

export function pathnameOf(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  }
  const query = url.indexOf('?');
  return query === -1 ? url : url.slice(0, query);
}

export function urlNeedsAdminAuth(url: string): boolean {
  const path = pathnameOf(url);
  if (path === '/api/admin' || path.startsWith('/api/admin/')) return true;
  return EXACT_ADMIN_PATHS.has(path);
}

async function accessToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

axios.interceptors.request.use(async (config) => {
  if (!urlNeedsAdminAuth(config.url || '')) return config;
  const token = await accessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export async function adminFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = await accessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(input, { ...init, headers });
}
