import {
  Controller,
  Get,
  Param,
  Res,
  Req,
  HttpStatus,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { UrlsService } from '../urls/urls.service';
import { AnalyticsService } from '../analytics/analytics.service';

@ApiTags('Redirect')
@Controller()
export class RedirectController {
  private readonly logger = new Logger(RedirectController.name);

  constructor(
    private urlsService: UrlsService,
    private analyticsService: AnalyticsService,
  ) {}

  @Get(':shortCode')
  @Throttle({ default: { limit: 200, ttl: 60000 } })
  @ApiOperation({ summary: 'Redirect to original URL' })
  @ApiParam({ name: 'shortCode', description: 'The short code' })
  async redirect(
    @Param('shortCode') shortCode: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // Skip API and static routes
    if (
      shortCode.startsWith('api') ||
      shortCode.startsWith('dashboard') ||
      shortCode === 'favicon.ico'
    ) {
      throw new NotFoundException();
    }

    try {
      const originalUrl = await this.urlsService.findByShortCode(shortCode);

      // Get URL entity for tracking (we need the ID)
      const urlEntity = await this.urlsService.findEntityByShortCode(shortCode);

      // Track click asynchronously
      const ipAddress =
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        req.ip ||
        '127.0.0.1';

      this.analyticsService
        .trackClick({
          urlId: urlEntity.id,
          shortCode,
          ipAddress,
          userAgent: req.headers['user-agent'] || '',
          referrer: req.headers['referer'] || req.headers['referrer'] || '',
        })
        .catch((err) => this.logger.error('Failed to track click:', err));

      // Increment click count asynchronously
      this.urlsService
        .incrementClickCount(shortCode)
        .catch((err) => this.logger.error('Failed to increment click count:', err));

      // 301 redirect for SEO, 302 for temporary
      return res.redirect(HttpStatus.MOVED_PERMANENTLY, originalUrl);
    } catch (error) {
      this.logger.warn(`Redirect failed for code: ${shortCode}`);
      throw new NotFoundException('Short URL not found');
    }
  }
}
