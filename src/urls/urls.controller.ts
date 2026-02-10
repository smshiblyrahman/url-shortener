import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UrlsService } from './urls.service';
import { CreateUrlDto } from './dto/create-url.dto';
import { UpdateUrlDto } from './dto/update-url.dto';
import { UrlResponseDto } from './dto/url-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { ConfigService } from '@nestjs/config';

@ApiTags('URLs')
@Controller('api/urls')
export class UrlsController {
  constructor(
    private urlsService: UrlsService,
    private configService: ConfigService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a shortened URL' })
  @ApiResponse({ status: 201, description: 'URL shortened successfully' })
  async create(@Body() createUrlDto: CreateUrlDto, @CurrentUser() user: User) {
    const url = await this.urlsService.create(createUrlDto, user.id);
    return UrlResponseDto.fromEntity(url, this.configService.get('appUrl'));
  }

  @Post('anonymous')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create a shortened URL without authentication' })
  async createAnonymous(@Body() createUrlDto: CreateUrlDto) {
    const url = await this.urlsService.create(createUrlDto);
    return UrlResponseDto.fromEntity(url, this.configService.get('appUrl'));
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all URLs for current user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @CurrentUser() user: User,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    const result = await this.urlsService.findAllByUser(user.id, +page, +limit);
    const appUrl = this.configService.get('appUrl');
    return {
      ...result,
      urls: result.urls.map((url) => UrlResponseDto.fromEntity(url, appUrl)),
    };
  }

  @Get(':shortCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get URL details by short code' })
  async findOne(@Param('shortCode') shortCode: string, @CurrentUser() user: User) {
    const url = await this.urlsService.findEntityByShortCode(shortCode);
    return UrlResponseDto.fromEntity(url, this.configService.get('appUrl'));
  }

  @Patch(':shortCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a URL' })
  async update(
    @Param('shortCode') shortCode: string,
    @Body() updateUrlDto: UpdateUrlDto,
    @CurrentUser() user: User,
  ) {
    const url = await this.urlsService.update(shortCode, updateUrlDto, user.id);
    return UrlResponseDto.fromEntity(url, this.configService.get('appUrl'));
  }

  @Delete(':shortCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a URL' })
  async remove(@Param('shortCode') shortCode: string, @CurrentUser() user: User) {
    await this.urlsService.delete(shortCode, user.id);
  }
}
