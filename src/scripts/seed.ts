import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/users.service';
import { UrlsService } from '../urls/urls.service';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);
  const urlsService = app.get(UrlsService);

  try {
    // Create test user
    const user = await usersService.create(
      'demo@example.com',
      'Demo User',
      'password123',
    );
    console.log('Created user:', user.email, 'API Key:', user.apiKey);

    // Create sample URLs
    const urls = [
      { originalUrl: 'https://github.com', title: 'GitHub' },
      { originalUrl: 'https://stackoverflow.com/questions', title: 'Stack Overflow' },
      { originalUrl: 'https://docs.nestjs.com', title: 'NestJS Docs' },
      { originalUrl: 'https://www.typescriptlang.org', title: 'TypeScript' },
      { originalUrl: 'https://redis.io/documentation', title: 'Redis Docs' },
    ];

    for (const url of urls) {
      const created = await urlsService.create(url, user.id);
      console.log(`Created: /${created.shortCode} -> ${url.originalUrl}`);
    }

    console.log('\n✅ Seed completed!');
    console.log('Login with: demo@example.com / password123');
  } catch (err) {
    console.error('Seed error:', err.message);
  }

  await app.close();
}

seed();
