import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ApiKeyAuthGuard } from './api-key-auth.guard';

@Injectable()
export class CombinedAuthGuard implements CanActivate {
  constructor(
    private jwtGuard: JwtAuthGuard,
    private apiKeyGuard: ApiKeyAuthGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Try API key first
    if (request.headers['x-api-key']) {
      try {
        return (await this.apiKeyGuard.canActivate(context)) as boolean;
      } catch {
        return false;
      }
    }

    // Fall back to JWT
    try {
      return (await this.jwtGuard.canActivate(context)) as boolean;
    } catch {
      return false;
    }
  }
}
