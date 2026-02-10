import { Module } from '@nestjs/common';
import { RedirectController } from './redirect.controller';
import { UrlsModule } from '../urls/urls.module';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
  imports: [UrlsModule, AnalyticsModule],
  controllers: [RedirectController],
})
export class RedirectModule {}
