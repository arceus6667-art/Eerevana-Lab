import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Safely fetches JSON from an API endpoint, returning `fallback` when the
 * endpoint is unavailable or returns non-JSON (e.g. static SPA deployment).
 */
export async function safeFetchJson<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url);
    if (!res.ok) return fallback;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}
