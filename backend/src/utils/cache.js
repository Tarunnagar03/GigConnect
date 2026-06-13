import { createClient } from 'redis';

let redisClient = null;
let isRedisConnected = false;

// Simple in-memory fallback cache
const memoryCache = new Map();
const memoryExpiry = new Map();

// Helper to clean expired memory cache items
const cleanMemoryCache = () => {
  const now = Date.now();
  for (const [key, expiry] of memoryExpiry.entries()) {
    if (now > expiry) {
      memoryCache.delete(key);
      memoryExpiry.delete(key);
    }
  }
};

// Start cleaning memory cache every 60 seconds
setInterval(cleanMemoryCache, 60000);

const initRedis = async () => {
  const redisUrl = process.env.REDIS_URL || (process.env.REDIS_HOST ? `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}` : null);
  
  if (!redisUrl) {
    console.log('💡 No REDIS_URL or REDIS_HOST environment variables found. Using in-memory fallback cache.');
    return;
  }

  try {
    redisClient = createClient({ url: redisUrl });
    
    redisClient.on('connect', () => {
      console.log('📡 Redis client attempting connection...');
    });

    redisClient.on('ready', () => {
      isRedisConnected = true;
      console.log('🚀 Redis cache connected and ready!');
    });

    redisClient.on('error', (err) => {
      console.warn('⚠️ Redis connection error, falling back to memory cache:', err.message);
      isRedisConnected = false;
    });

    redisClient.on('end', () => {
      isRedisConnected = false;
      console.log('🔌 Redis connection closed.');
    });

    await redisClient.connect();
  } catch (err) {
    console.warn('⚠️ Failed to initialize Redis client, using memory cache fallback:', err.message);
    isRedisConnected = false;
  }
};

// Initialize immediately
initRedis();

/**
 * Get item from cache
 * @param {string} key 
 */
export const getCache = async (key) => {
  if (isRedisConnected && redisClient) {
    try {
      const val = await redisClient.get(key);
      return val ? JSON.parse(val) : null;
    } catch (err) {
      console.error('Redis get error:', err);
    }
  }

  // Fallback to memory cache
  const expiry = memoryExpiry.get(key);
  if (expiry && Date.now() > expiry) {
    memoryCache.delete(key);
    memoryExpiry.delete(key);
    return null;
  }
  const val = memoryCache.get(key);
  return val ? JSON.parse(val) : null;
};

/**
 * Set item in cache
 * @param {string} key 
 * @param {any} value 
 * @param {number} ttlSeconds (Default 5 minutes / 300s)
 */
export const setCache = async (key, value, ttlSeconds = 300) => {
  const stringVal = JSON.stringify(value);

  if (isRedisConnected && redisClient) {
    try {
      await redisClient.set(key, stringVal, {
        EX: ttlSeconds,
      });
      return true;
    } catch (err) {
      console.error('Redis set error:', err);
    }
  }

  // Fallback to memory cache
  memoryCache.set(key, stringVal);
  memoryExpiry.set(key, Date.now() + ttlSeconds * 1000);
  return true;
};

/**
 * Clear cache by exact key or starting prefix pattern
 * @param {string} prefix 
 */
export const clearCacheByPrefix = async (prefix) => {
  console.log(`🧹 Clearing cache for prefix: "${prefix}"`);

  // Clear memory cache keys matching prefix
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
      memoryExpiry.delete(key);
    }
  }

  if (isRedisConnected && redisClient) {
    try {
      // Find keys matching pattern (using scan to avoid blocking server)
      let cursor = 0;
      do {
        const reply = await redisClient.scan(cursor, {
          MATCH: `${prefix}*`,
          COUNT: 100,
        });
        cursor = reply.cursor;
        const keys = reply.keys;
        if (keys && keys.length > 0) {
          await redisClient.del(keys);
        }
      } while (cursor !== 0);
    } catch (err) {
      console.error('Redis clear cache by prefix error:', err);
    }
  }
};
