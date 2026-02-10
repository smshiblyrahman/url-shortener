import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Click } from './entities/click.entity';
import { RedisService } from '../common/redis/redis.service';
import { ClickEventData } from './processors/click.processor';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Click)
    private clicksRepository: Repository<Click>,
    @InjectQueue('click-events')
    private clickQueue: Queue,
    private redisService: RedisService,
  ) {}

  async trackClick(data: ClickEventData): Promise<void> {
    await this.clickQueue.add('track-click', data, {
      removeOnComplete: true,
      removeOnFail: false,
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });
  }

  async getUrlAnalytics(urlId: string, period: string = '7d') {
    const cacheKey = this.redisService.getAnalyticsCacheKey(urlId, period);
    const cached = await this.redisService.get(cacheKey);
    if (cached) return cached;

    const startDate = this.getStartDate(period);

    const [
      totalClicks,
      clicksByDate,
      clicksByCountry,
      clicksByDevice,
      clicksByBrowser,
      clicksByOs,
      clicksByReferrer,
      recentClicks,
    ] = await Promise.all([
      this.getTotalClicks(urlId, startDate),
      this.getClicksByDate(urlId, startDate),
      this.getClicksByCountry(urlId, startDate),
      this.getClicksByDevice(urlId, startDate),
      this.getClicksByBrowser(urlId, startDate),
      this.getClicksByOs(urlId, startDate),
      this.getClicksByReferrer(urlId, startDate),
      this.getRecentClicks(urlId, 20),
    ]);

    const analytics = {
      totalClicks,
      clicksByDate,
      clicksByCountry,
      clicksByDevice,
      clicksByBrowser,
      clicksByOs,
      clicksByReferrer,
      recentClicks,
      period,
    };

    // Cache for 5 minutes
    await this.redisService.set(cacheKey, analytics, 300000);

    return analytics;
  }

  async getDashboardStats(userId: string) {
    const cacheKey = this.redisService.getDashboardCacheKey(userId);
    const cached = await this.redisService.get(cacheKey);
    if (cached) return cached;

    const qb = this.clicksRepository
      .createQueryBuilder('click')
      .innerJoin('click.url', 'url')
      .where('url.user_id = :userId', { userId });

    const totalClicks = await qb.getCount();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const clicksToday = await qb
      .clone()
      .andWhere('click.clicked_at >= :today', { today })
      .getCount();

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const clicksThisWeek = await qb
      .clone()
      .andWhere('click.clicked_at >= :weekAgo', { weekAgo })
      .getCount();

    const topUrls = await this.clicksRepository
      .createQueryBuilder('click')
      .select('url.short_code', 'shortCode')
      .addSelect('url.original_url', 'originalUrl')
      .addSelect('url.title', 'title')
      .addSelect('COUNT(click.id)', 'clicks')
      .innerJoin('click.url', 'url')
      .where('url.user_id = :userId', { userId })
      .groupBy('url.id')
      .addGroupBy('url.short_code')
      .addGroupBy('url.original_url')
      .addGroupBy('url.title')
      .orderBy('clicks', 'DESC')
      .limit(10)
      .getRawMany();

    const clicksTrend = await this.clicksRepository
      .createQueryBuilder('click')
      .select("DATE_TRUNC('day', click.clicked_at)", 'date')
      .addSelect('COUNT(*)', 'clicks')
      .innerJoin('click.url', 'url')
      .where('url.user_id = :userId', { userId })
      .andWhere('click.clicked_at >= :weekAgo', { weekAgo })
      .groupBy("DATE_TRUNC('day', click.clicked_at)")
      .orderBy('date', 'ASC')
      .getRawMany();

    const topCountries = await this.clicksRepository
      .createQueryBuilder('click')
      .select('click.country', 'country')
      .addSelect('COUNT(*)', 'clicks')
      .innerJoin('click.url', 'url')
      .where('url.user_id = :userId', { userId })
      .groupBy('click.country')
      .orderBy('clicks', 'DESC')
      .limit(10)
      .getRawMany();

    const deviceBreakdown = await this.clicksRepository
      .createQueryBuilder('click')
      .select('click.device_type', 'deviceType')
      .addSelect('COUNT(*)', 'clicks')
      .innerJoin('click.url', 'url')
      .where('url.user_id = :userId', { userId })
      .groupBy('click.device_type')
      .getRawMany();

    const stats = {
      totalClicks,
      clicksToday,
      clicksThisWeek,
      topUrls,
      clicksTrend,
      topCountries,
      deviceBreakdown,
    };

    // Cache for 2 minutes
    await this.redisService.set(cacheKey, stats, 120000);

    return stats;
  }

  private async getTotalClicks(urlId: string, startDate: Date): Promise<number> {
    return this.clicksRepository.count({
      where: {
        urlId,
        clickedAt: MoreThanOrEqual(startDate),
      },
    });
  }

  private async getClicksByDate(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select("DATE_TRUNC('day', click.clicked_at)", 'date')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .groupBy("DATE_TRUNC('day', click.clicked_at)")
      .orderBy('date', 'ASC')
      .getRawMany();
  }

  private async getClicksByCountry(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select('click.country', 'country')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .groupBy('click.country')
      .orderBy('clicks', 'DESC')
      .limit(20)
      .getRawMany();
  }

  private async getClicksByDevice(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select('click.device_type', 'deviceType')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .groupBy('click.device_type')
      .getRawMany();
  }

  private async getClicksByBrowser(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select('click.browser', 'browser')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .groupBy('click.browser')
      .orderBy('clicks', 'DESC')
      .limit(10)
      .getRawMany();
  }

  private async getClicksByOs(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select('click.os', 'os')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .groupBy('click.os')
      .orderBy('clicks', 'DESC')
      .limit(10)
      .getRawMany();
  }

  private async getClicksByReferrer(urlId: string, startDate: Date) {
    return this.clicksRepository
      .createQueryBuilder('click')
      .select('click.referrer', 'referrer')
      .addSelect('COUNT(*)', 'clicks')
      .where('click.url_id = :urlId', { urlId })
      .andWhere('click.clicked_at >= :startDate', { startDate })
      .andWhere('click.referrer IS NOT NULL')
      .groupBy('click.referrer')
      .orderBy('clicks', 'DESC')
      .limit(20)
      .getRawMany();
  }

  private async getRecentClicks(urlId: string, limit: number) {
    return this.clicksRepository.find({
      where: { urlId },
      order: { clickedAt: 'DESC' },
      take: limit,
      select: [
        'id',
        'country',
        'city',
        'deviceType',
        'browser',
        'os',
        'referrer',
        'clickedAt',
      ],
    });
  }

  private getStartDate(period: string): Date {
    const now = new Date();
    switch (period) {
      case '24h':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      case '90d':
        return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      case 'all':
        return new Date(0);
      default:
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
  }
}
