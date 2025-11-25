import NodeCache from 'node-cache';
import { createHash } from 'crypto';
import { cacheConfig } from '../config';
import { logCacheHit, logCacheMiss, logDebug } from './logger';

// Create cache instances for different data types
const quoteCache = new NodeCache({
  stdTTL: cacheConfig.ttl.quotes,
  checkperiod: 60,
  useClones: true,
});

const scheduleCache = new NodeCache({
  stdTTL: cacheConfig.ttl.schedules,
  checkperiod: 300,
  useClones: true,
});

const referenceCache = new NodeCache({
  stdTTL: cacheConfig.ttl.reference,
  checkperiod: 600,
  useClones: true,
});

// Cache key generation
export const generateCacheKey = (
  prefix: string,
  params: Record<string, any>
): string => {
  const sortedParams = Object.keys(params)
    .sort()
    .reduce((acc, key) => {
      acc[key] = params[key];
      return acc;
    }, {} as Record<string, any>);
  
  const paramString = JSON.stringify(sortedParams);
  const hash = createHash('sha256').update(paramString).digest('hex');
  return `${prefix}:${hash.substring(0, 16)}`;
};

// Generic cache operations
export const getCacheValue = async <T>(
  key: string,
  cacheType: 'quote' | 'schedule' | 'reference' = 'quote'
): Promise<T | undefined> => {
  if (!cacheConfig.enabled) {
    return undefined;
  }

  const cache = getCacheInstance(cacheType);
  const value = cache.get<T>(key);
  
  if (value !== undefined) {
    logCacheHit(key, { cacheType });
    return value;
  }
  
  logCacheMiss(key, { cacheType });
  return undefined;
};

export const setCacheValue = async <T>(
  key: string,
  value: T,
  cacheType: 'quote' | 'schedule' | 'reference' = 'quote',
  ttl?: number
): Promise<boolean> => {
  if (!cacheConfig.enabled) {
    return false;
  }

  const cache = getCacheInstance(cacheType);
  const success = ttl ? cache.set(key, value, ttl) : cache.set(key, value);
  
  if (success) {
    logDebug('Cache Set', { key, cacheType, ttl });
  }
  
  return success;
};

export const deleteCacheValue = async (
  key: string,
  cacheType: 'quote' | 'schedule' | 'reference' = 'quote'
): Promise<number> => {
  const cache = getCacheInstance(cacheType);
  const deleted = cache.del(key);
  
  if (deleted > 0) {
    logDebug('Cache Delete', { key, cacheType, deleted });
  }
  
  return deleted;
};

export const flushCache = async (
  cacheType?: 'quote' | 'schedule' | 'reference'
): Promise<void> => {
  if (cacheType) {
    const cache = getCacheInstance(cacheType);
    cache.flushAll();
    logDebug('Cache Flush', { cacheType });
  } else {
    quoteCache.flushAll();
    scheduleCache.flushAll();
    referenceCache.flushAll();
    logDebug('Cache Flush', { cacheType: 'all' });
  }
};

// Cache statistics
export const getCacheStats = (
  cacheType: 'quote' | 'schedule' | 'reference'
): NodeCache.Stats => {
  const cache = getCacheInstance(cacheType);
  return cache.getStats();
};

export const getAllCacheStats = (): Record<string, NodeCache.Stats> => {
  return {
    quote: quoteCache.getStats(),
    schedule: scheduleCache.getStats(),
    reference: referenceCache.getStats(),
  };
};

// Helper function to get cache instance
const getCacheInstance = (
  cacheType: 'quote' | 'schedule' | 'reference'
): NodeCache => {
  switch (cacheType) {
    case 'schedule':
      return scheduleCache;
    case 'reference':
      return referenceCache;
    case 'quote':
    default:
      return quoteCache;
  }
};

// Quote-specific cache operations
export const getQuoteFromCache = async (
  origin: string,
  destination: string,
  containerType: string,
  carrier: string,
  departureDate?: string
): Promise<any> => {
  const key = generateCacheKey('quote', {
    origin,
    destination,
    containerType,
    carrier,
    departureDate,
  });
  
  return getCacheValue(key, 'quote');
};

export const setQuoteInCache = async (
  origin: string,
  destination: string,
  containerType: string,
  carrier: string,
  quote: any,
  departureDate?: string
): Promise<boolean> => {
  const key = generateCacheKey('quote', {
    origin,
    destination,
    containerType,
    carrier,
    departureDate,
  });
  
  return setCacheValue(key, quote, 'quote');
};

// Schedule-specific cache operations
export const getScheduleFromCache = async (
  origin: string,
  destination: string,
  carrier: string,
  week?: number
): Promise<any> => {
  const key = generateCacheKey('schedule', {
    origin,
    destination,
    carrier,
    week,
  });
  
  return getCacheValue(key, 'schedule');
};

export const setScheduleInCache = async (
  origin: string,
  destination: string,
  carrier: string,
  schedule: any,
  week?: number
): Promise<boolean> => {
  const key = generateCacheKey('schedule', {
    origin,
    destination,
    carrier,
    week,
  });
  
  return setCacheValue(key, schedule, 'schedule');
};

// Reference data cache operations
export const getReferenceDataFromCache = async (
  dataType: string,
  identifier: string
): Promise<any> => {
  const key = generateCacheKey('reference', {
    dataType,
    identifier,
  });
  
  return getCacheValue(key, 'reference');
};

export const setReferenceDataInCache = async (
  dataType: string,
  identifier: string,
  data: any
): Promise<boolean> => {
  const key = generateCacheKey('reference', {
    dataType,
    identifier,
  });
  
  return setCacheValue(key, data, 'reference');
};

// Cache warming function
export const warmCache = async (
  warmupData: Array<{
    type: 'quote' | 'schedule' | 'reference';
    key: string;
    value: any;
    ttl?: number;
  }>
): Promise<void> => {
  logDebug('Cache Warming Started', { count: warmupData.length });
  
  const promises = warmupData.map(({ type, key, value, ttl }) =>
    setCacheValue(key, value, type, ttl)
  );
  
  await Promise.all(promises);
  
  logDebug('Cache Warming Completed', { count: warmupData.length });
};

// Cache invalidation patterns
export const invalidatePattern = async (
  pattern: string,
  cacheType?: 'quote' | 'schedule' | 'reference'
): Promise<number> => {
  let totalDeleted = 0;
  
  const caches = cacheType
    ? [getCacheInstance(cacheType)]
    : [quoteCache, scheduleCache, referenceCache];
  
  for (const cache of caches) {
    const keys = cache.keys();
    const toDelete = keys.filter(key => key.includes(pattern));
    
    for (const key of toDelete) {
      cache.del(key);
      totalDeleted++;
    }
  }
  
  logDebug('Cache Pattern Invalidation', { pattern, deleted: totalDeleted });
  return totalDeleted;
};

// Export cache utilities
export default {
  generateCacheKey,
  getCacheValue,
  setCacheValue,
  deleteCacheValue,
  flushCache,
  getCacheStats,
  getAllCacheStats,
  getQuoteFromCache,
  setQuoteInCache,
  getScheduleFromCache,
  setScheduleInCache,
  getReferenceDataFromCache,
  setReferenceDataInCache,
  warmCache,
  invalidatePattern,
};