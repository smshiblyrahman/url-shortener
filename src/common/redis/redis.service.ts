import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class RedisService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  async get<T>(key: string): Promise<T | undefined> {
    return this.cacheManager.get<T>(key);
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    await this.cacheManager.set(key, value, ttl);
  }

  async del(key: string): Promise<void> {
    await this.cacheManager.del(key);
  }

  async reset(): Promise<void> {
    await this.cacheManager.reset();
  }

  // URL-specific cache methods
  getUrlCacheKey(shortCode: string): string {
    return `url:${shortCode}`;
  }

  getAnalyticsCacheKey(urlId: string, period: string): string {
    return `analytics:${urlId}:${period}`;
  }

  getDashboardCacheKey(userId: string): string {
    return `dashboard:${userId}`;
  }

  async cacheUrl(shortCode: string, originalUrl: string, ttl = 3600000): Promise<void> {
    await this.set(this.getUrlCacheKey(shortCode), originalUrl, ttl);
  }

  async getCachedUrl(shortCode: string): Promise<string | undefined> {
    return this.get<string>(this.getUrlCacheKey(shortCode));
  }

  async invalidateUrl(shortCode: string): Promise<void> {
    await this.del(this.getUrlCacheKey(shortCode));
  }

  async invalidateAnalytics(urlId: string): Promise<void> {
    const periods = ['24h', '7d', '30d', 'all'];
    for (const period of periods) {
      await this.del(this.getAnalyticsCacheKey(urlId, period));
    }
  }

  async invalidateDashboard(userId: string): Promise<void> {
    await this.del(this.getDashboardCacheKey(userId));
  }
}
