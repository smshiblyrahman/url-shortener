import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { Click } from './entities/click.entity';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { ClickProcessor } from './processors/click.processor';
import { UrlsModule } from '../urls/urls.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Click]),
    BullModule.registerQueue({
      name: 'click-events',
    }),
    UrlsModule,
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, ClickProcessor],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
