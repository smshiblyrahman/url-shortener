import { ApiProperty } from '@nestjs/swagger';
import { Url } from '../entities/url.entity';

export class UrlResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  shortCode: string;

  @ApiProperty()
  shortUrl: string;

  @ApiProperty()
  originalUrl: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  clickCount: number;

  @ApiProperty()
  expiresAt: Date;

  @ApiProperty()
  createdAt: Date;

  static fromEntity(url: Url, appUrl: string): UrlResponseDto {
    const dto = new UrlResponseDto();
    dto.id = url.id;
    dto.shortCode = url.shortCode;
    dto.shortUrl = `${appUrl}/${url.shortCode}`;
    dto.originalUrl = url.originalUrl;
    dto.title = url.title;
    dto.isActive = url.isActive;
    dto.clickCount = url.clickCount;
    dto.expiresAt = url.expiresAt;
    dto.createdAt = url.createdAt;
    return dto;
  }
}
