import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Url } from './entities/url.entity';
import { CreateUrlDto } from './dto/create-url.dto';
import { UpdateUrlDto } from './dto/update-url.dto';
import { RedisService } from '../common/redis/redis.service';
import { nanoid } from 'nanoid';

@Injectable()
export class UrlsService {
  private shortCodeLength: number;
  private appUrl: string;

  constructor(
    @InjectRepository(Url)
    private urlsRepository: Repository<Url>,
    private redisService: RedisService,
    private configService: ConfigService,
  ) {
    this.shortCodeLength = this.configService.get('shortCode.length');
    this.appUrl = this.configService.get('appUrl');
  }

  async create(createUrlDto: CreateUrlDto, userId?: string): Promise<Url> {
    let shortCode: string;

    if (createUrlDto.customAlias) {
      // Check if custom alias is available
      const existing = await this.urlsRepository.findOne({
        where: { shortCode: createUrlDto.customAlias },
      });
      if (existing) {
        throw new ConflictException('This custom alias is already taken');
      }
      shortCode = createUrlDto.customAlias;
    } else {
      shortCode = await this.generateUniqueShortCode();
    }

    const url = this.urlsRepository.create({
      shortCode,
      originalUrl: createUrlDto.originalUrl,
      title: createUrlDto.title,
      userId,
      expiresAt: createUrlDto.expiresAt ? new Date(createUrlDto.expiresAt) : null,
    });

    const savedUrl = await this.urlsRepository.save(url);

    // Cache the URL mapping
    await this.redisService.cacheUrl(shortCode, savedUrl.originalUrl);

    return savedUrl;
  }

  async findByShortCode(shortCode: string): Promise<string> {
    // Check Redis cache first
    const cachedUrl = await this.redisService.getCachedUrl(shortCode);
    if (cachedUrl) {
      return cachedUrl;
    }

    // Fallback to database
    const url = await this.urlsRepository.findOne({ where: { shortCode } });
    if (!url) {
      throw new NotFoundException('Short URL not found');
    }

    if (!url.isActive) {
      throw new BadRequestException('This URL has been deactivated');
    }

    if (url.expiresAt && new Date() > url.expiresAt) {
      throw new BadRequestException('This URL has expired');
    }

    // Re-cache the URL
    await this.redisService.cacheUrl(shortCode, url.originalUrl);

    return url.originalUrl;
  }

  async findEntityByShortCode(shortCode: string): Promise<Url> {
    const url = await this.urlsRepository.findOne({ where: { shortCode } });
    if (!url) {
      throw new NotFoundException('Short URL not found');
    }
    return url;
  }

  async findAllByUser(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<{ urls: Url[]; total: number; page: number; totalPages: number }> {
    const [urls, total] = await this.urlsRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      urls,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async update(shortCode: string, updateUrlDto: UpdateUrlDto, userId: string): Promise<Url> {
    const url = await this.urlsRepository.findOne({ where: { shortCode } });

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    if (url.userId !== userId) {
      throw new ForbiddenException('You can only update your own URLs');
    }

    Object.assign(url, {
      ...updateUrlDto,
      expiresAt: updateUrlDto.expiresAt ? new Date(updateUrlDto.expiresAt) : url.expiresAt,
    });

    const updatedUrl = await this.urlsRepository.save(url);

    // Invalidate cache
    await this.redisService.invalidateUrl(shortCode);
    if (updatedUrl.isActive) {
      await this.redisService.cacheUrl(shortCode, updatedUrl.originalUrl);
    }

    return updatedUrl;
  }

  async delete(shortCode: string, userId: string): Promise<void> {
    const url = await this.urlsRepository.findOne({ where: { shortCode } });

    if (!url) {
      throw new NotFoundException('URL not found');
    }

    if (url.userId !== userId) {
      throw new ForbiddenException('You can only delete your own URLs');
    }

    await this.urlsRepository.remove(url);
    await this.redisService.invalidateUrl(shortCode);
    await this.redisService.invalidateAnalytics(url.id);
  }

  async incrementClickCount(shortCode: string): Promise<void> {
    await this.urlsRepository.increment({ shortCode }, 'clickCount', 1);
  }

  private async generateUniqueShortCode(): Promise<string> {
    let shortCode: string;
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
      shortCode = nanoid(this.shortCodeLength);
      const existing = await this.urlsRepository.findOne({ where: { shortCode } });
      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      throw new ConflictException('Could not generate a unique short code. Please try again.');
    }

    return shortCode;
  }
}
