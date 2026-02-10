import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { UrlsService } from '../urls/urls.service';

@ApiTags('Analytics')
@Controller('api/analytics')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AnalyticsController {
  constructor(
    private analyticsService: AnalyticsService,
    private urlsService: UrlsService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  async getDashboard(@CurrentUser() user: User) {
    return this.analyticsService.getDashboardStats(user.id);
  }

  @Get(':shortCode')
  @ApiOperation({ summary: 'Get analytics for a specific URL' })
  @ApiQuery({ name: 'period', required: false, enum: ['24h', '7d', '30d', '90d', 'all'] })
  async getUrlAnalytics(
    @Param('shortCode') shortCode: string,
    @Query('period') period = '7d',
    @CurrentUser() user: User,
  ) {
    const url = await this.urlsService.findEntityByShortCode(shortCode);
    return this.analyticsService.getUrlAnalytics(url.id, period);
  }
}
