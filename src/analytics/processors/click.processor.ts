import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Click } from '../entities/click.entity';
import { RedisService } from '../../common/redis/redis.service';
import * as UAParser from 'ua-parser-js';
import * as geoip from 'geoip-lite';

export interface ClickEventData {
  urlId: string;
  shortCode: string;
  ipAddress: string;
  userAgent: string;
  referrer: string;
}

@Processor('click-events')
export class ClickProcessor {
  private readonly logger = new Logger(ClickProcessor.name);

  constructor(
    @InjectRepository(Click)
    private clicksRepository: Repository<Click>,
    private redisService: RedisService,
  ) {}

  @Process('track-click')
  async handleTrackClick(job: Job<ClickEventData>) {
    const { urlId, ipAddress, userAgent, referrer } = job.data;

    try {
      // Parse user agent
      const parser = new UAParser.UAParser(userAgent);
      const ua = parser.getResult();

      // Get geo data
      const geo = geoip.lookup(ipAddress);

      // Determine device type
      let deviceType = 'desktop';
      if (ua.device.type === 'mobile') deviceType = 'mobile';
      else if (ua.device.type === 'tablet') deviceType = 'tablet';

      // Create click record
      const click = this.clicksRepository.create({
        urlId,
        ipAddress: this.anonymizeIp(ipAddress),
        userAgent,
        referrer: referrer || null,
        country: geo?.country || 'Unknown',
        city: geo?.city || 'Unknown',
        deviceType,
        browser: ua.browser.name || 'Unknown',
        os: ua.os.name || 'Unknown',
      });

      await this.clicksRepository.save(click);

      // Invalidate analytics cache for this URL
      await this.redisService.invalidateAnalytics(urlId);

      this.logger.debug(`Click tracked for URL: ${urlId}`);
    } catch (error) {
      this.logger.error(`Error tracking click: ${error.message}`, error.stack);
      throw error;
    }
  }

  private anonymizeIp(ip: string): string {
    // Anonymize last octet for IPv4 for privacy
    if (ip.includes('.')) {
      const parts = ip.split('.');
      parts[3] = '0';
      return parts.join('.');
    }
    return ip;
  }
}
