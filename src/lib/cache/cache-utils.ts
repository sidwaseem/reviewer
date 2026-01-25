import { createHash } from 'crypto';

/**
 * Cache key structure for all cache operations
 */
export interface CacheKey {
  type: 'parsing' | 'skills' | 'analysis' | 'match';
  cvId: string;
  additionalKey?: string; // jobId, targetRole, etc.
}

/**
 * Result wrapper indicating cache hit/miss
 */
export interface CacheResult<T> {
  hit: boolean;
  data: T | null;
  cacheKey: string;
  cachedAt?: Date;
}

/**
 * Compute SHA-256 hash of file content for deduplication
 */
export async function computeContentHash(file: File | Buffer | ArrayBuffer): Promise<string> {
  let buffer: Buffer;

  if (file instanceof File) {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } else if (file instanceof ArrayBuffer) {
    buffer = Buffer.from(file);
  } else {
    buffer = file;
  }

  return createHash('sha256').update(buffer).digest('hex');
}

/**
 * Generate a composite cache key string
 */
export function generateCacheKey(key: CacheKey): string {
  const parts = [key.type, key.cvId];
  if (key.additionalKey) {
    parts.push(key.additionalKey);
  }
  return parts.join(':');
}

/**
 * Compute hash from text content (for text-based deduplication)
 */
export function computeTextHash(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/**
 * Check if cached data is still valid based on timestamps
 */
export function isCacheValid(cachedAt: Date, cvUpdatedAt: Date, ttlDays: number = 30): boolean {
  // Cache is invalid if CV was updated after cache was created
  if (cvUpdatedAt > cachedAt) {
    return false;
  }

  // Check TTL
  const now = new Date();
  const ttlMs = ttlDays * 24 * 60 * 60 * 1000;
  return (now.getTime() - cachedAt.getTime()) < ttlMs;
}
