import { createClient } from 'redis'

type RedisClient = ReturnType<typeof createClient>

type GlobalRedisCache = {
  redisClient?: RedisClient
  redisClientPromise?: Promise<RedisClient>
}

const globalForRedis = globalThis as unknown as GlobalRedisCache

export async function getRedis(): Promise<RedisClient> {
  if (globalForRedis.redisClient?.isOpen) return globalForRedis.redisClient

  if (!globalForRedis.redisClientPromise) {
    const url = process.env.REDIS_URL
    if (!url) {
      throw new Error('REDIS_URL is not set')
    }

    const client = createClient({ url, socket: { 
      connectTimeout: 2_000,
      reconnectStrategy: (retries) => {
        if (retries > 2) {
          return 100; // wait 100 ms before next retry
        }
        return new Error("redis unavailable, exceeded maximum connection retries.")
      }
    }
    })
    client.on('error', (err) => console.error('Redis Client Error', err))

    globalForRedis.redisClient = client
    globalForRedis.redisClientPromise = client.connect().then(() => client)
  }

  return globalForRedis.redisClientPromise
}
