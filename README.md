# 🔗 URL Shortener with Analytics

A high-performance URL shortener built with NestJS, featuring real-time analytics, Redis caching, and a beautiful dashboard.

## 🌟 Features

- **URL Shortening**: Create short URLs with custom aliases
- **Real-time Analytics**: Track clicks, geographic data, devices, browsers, and referrers
- **Authentication**: JWT + API Key dual authentication system
- **Caching**: Redis-powered caching for lightning-fast redirects
- **Background Processing**: Bull queue for async click tracking
- **Rate Limiting**: Protect your API with configurable rate limits
- **Beautiful Dashboard**: Modern React-like dashboard with charts
- **API Documentation**: Auto-generated Swagger docs

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Dashboard    │  │  API Clients │  │  Short URL Redirect  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼─────────────────┼──────────────────────┼──────────────┘
          │                 │                      │
┌─────────▼─────────────────▼──────────────────────▼──────────────┐
│                     API Gateway / NestJS                         │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐                │
│  │   Auth      │  │Rate Limiter│  │  Analytics │                │
│  │   Module    │  │(Throttler) │  │  Module    │                │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘                │
└────────┼───────────────┼────────────────┼───────────────────────┘
         │               │                │
┌────────▼───────────────▼────────────────▼───────────────────────┐
│                     Data Layer                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Redis       │  │  PostgreSQL  │  │  Bull Queue          │  │
│  │  - URL Cache  │  │  - URLs      │  │  - Analytics Events  │  │
│  │  - Rate Limit │  │  - Clicks    │  │  - Geo Processing    │  │
│  │  - Sessions   │  │  - Users     │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (for PostgreSQL and Redis)

### Installation

1. **Clone and navigate to the project:**
   ```bash
   cd url-shortener
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start Docker services:**
   ```bash
   # Make sure Docker Desktop is running first!
   npm run docker:up
   ```

4. **Configure environment:**
   The `.env` file is already created with default values. Modify if needed:
   ```env
   PORT=3000
   APP_URL=http://localhost:3000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=postgres123
   DB_NAME=url_shortener
   REDIS_HOST=localhost
   REDIS_PORT=6379
   JWT_SECRET=your-super-secret-jwt-key-change-in-production-2024
   ```

5. **Start the application:**
   ```bash
   npm run start:dev
   ```

6. **Seed sample data (optional):**
   ```bash
   npm run seed
   ```
   This creates a demo user: `demo@example.com` / `password123`

## 📚 API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user profile
- `POST /api/auth/regenerate-api-key` - Regenerate API key

### URLs

- `POST /api/urls` - Create a shortened URL (authenticated)
- `POST /api/urls/anonymous` - Create a shortened URL (no auth)
- `GET /api/urls` - Get all URLs for current user
- `GET /api/urls/:shortCode` - Get URL details
- `PATCH /api/urls/:shortCode` - Update URL
- `DELETE /api/urls/:shortCode` - Delete URL

### Analytics

- `GET /api/analytics/dashboard` - Get dashboard statistics
- `GET /api/analytics/:shortCode?period=7d` - Get URL analytics

### Redirect

- `GET /:shortCode` - Redirect to original URL

## 🎨 Dashboard

Access the dashboard at: `http://localhost:3000/dashboard`

Features:
- User authentication (register/login)
- Create short URLs with custom aliases
- Real-time statistics and charts
- URL management (view, edit, delete)
- Detailed analytics per URL
- Click tracking with geo data

## 📖 API Documentation

Interactive Swagger documentation: `http://localhost:3000/api/docs`

## 🧪 Testing

### Manual Testing with cURL

```bash
# Register a user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","name":"Test User","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'

# Create short URL (use token from login)
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"originalUrl":"https://github.com","title":"GitHub"}'

# Test redirect
curl -v http://localhost:3000/SHORT_CODE

# Get analytics
curl http://localhost:3000/api/analytics/SHORT_CODE?period=7d \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `APP_URL` | Application URL | `http://localhost:3000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USERNAME` | Database username | `postgres` |
| `DB_PASSWORD` | Database password | `postgres123` |
| `DB_NAME` | Database name | `url_shortener` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_TTL` | Cache TTL (seconds) | `86400` |
| `JWT_SECRET` | JWT secret key | (change in production) |
| `JWT_EXPIRATION` | JWT expiration | `7d` |
| `THROTTLE_TTL` | Rate limit window (ms) | `60000` |
| `THROTTLE_LIMIT` | Rate limit max requests | `100` |
| `SHORT_CODE_LENGTH` | Short code length | `7` |

### Rate Limits

- Authenticated URL creation: 30 requests/minute
- Anonymous URL creation: 10 requests/minute
- Redirects: 200 requests/minute

## 🗄️ Database Schema

### Users Table
- `id` (UUID, PK)
- `email` (VARCHAR, unique)
- `password` (VARCHAR, hashed)
- `name` (VARCHAR)
- `api_key` (VARCHAR, unique)
- `created_at`, `updated_at`

### URLs Table
- `id` (UUID, PK)
- `short_code` (VARCHAR, unique)
- `original_url` (TEXT)
- `title` (VARCHAR)
- `is_active` (BOOLEAN)
- `expires_at` (TIMESTAMP)
- `click_count` (INTEGER)
- `user_id` (UUID, FK)
- `created_at`, `updated_at`

### Clicks Table
- `id` (UUID, PK)
- `url_id` (UUID, FK)
- `ip_address` (VARCHAR, anonymized)
- `user_agent` (TEXT)
- `referrer` (VARCHAR)
- `country`, `city` (VARCHAR)
- `device_type`, `browser`, `os` (VARCHAR)
- `clicked_at` (TIMESTAMP)

## 🔐 Security Features

- **Password Hashing**: bcrypt with 12 rounds
- **JWT Authentication**: Secure token-based auth
- **API Key Authentication**: Alternative auth method
- **Rate Limiting**: Prevent abuse
- **IP Anonymization**: Privacy-compliant analytics
- **Helmet**: Security headers
- **CORS**: Configurable cross-origin requests
- **Input Validation**: class-validator DTOs

## 🎯 Key Design Decisions

| Concern | Decision | Why |
|---------|----------|-----|
| **Caching** | Cache-aside with Redis | URL lookups are read-heavy |
| **Click tracking** | Bull queue (async) | Never block redirect response |
| **Rate limiting** | Per-endpoint throttling | Different limits per use case |
| **Short code** | nanoid (7 chars) | 62^7 ≈ 3.5 trillion combinations |
| **IP anonymization** | Zero last octet | Privacy compliance |
| **Cache invalidation** | Explicit on update/delete | Consistency over staleness |
| **Auth** | JWT + API key dual | JWT for dashboard, API key for programmatic |

## 📊 Performance

- **Redirect latency**: < 10ms (cached)
- **Cache hit rate**: > 95% for popular URLs
- **Async click tracking**: Non-blocking
- **Database queries**: Optimized with indexes
- **Analytics**: Cached for 5 minutes

## 🛠️ Development

### Project Structure

```
url-shortener/
├── src/
│   ├── analytics/          # Analytics module
│   │   ├── entities/       # Click entity
│   │   ├── processors/     # Bull queue processors
│   │   ├── analytics.service.ts
│   │   └── analytics.controller.ts
│   ├── auth/               # Authentication module
│   │   ├── dto/            # DTOs
│   │   ├── strategies/     # Passport strategies
│   │   ├── guards/         # Auth guards
│   │   └── decorators/     # Custom decorators
│   ├── common/             # Shared utilities
│   │   ├── redis/          # Redis service
│   │   ├── interceptors/   # Response transformer
│   │   └── filters/        # Exception filters
│   ├── config/             # Configuration
│   ├── database/           # Database module
│   ├── redirect/           # Redirect handler
│   ├── urls/               # URL shortening
│   │   ├── entities/       # URL entity
│   │   ├── dto/            # DTOs
│   │   ├── urls.service.ts
│   │   └── urls.controller.ts
│   ├── users/              # User management
│   ├── scripts/            # Utility scripts
│   ├── app.module.ts
│   └── main.ts
├── public/
│   └── dashboard/          # Frontend dashboard
│       ├── index.html
│       └── app.js
├── docker-compose.yml
├── .env
└── package.json
```

### Available Scripts

```bash
npm run start:dev      # Start in watch mode
npm run start:prod     # Start production build
npm run build          # Build for production
npm run seed           # Seed sample data
npm run docker:up      # Start Docker services
npm run docker:down    # Stop Docker services
npm run docker:logs    # View Docker logs
npm run lint           # Lint code
npm run format         # Format code
```

## 🐛 Troubleshooting

### Docker issues
```bash
# Check if Docker is running
docker ps

# Restart Docker services
npm run docker:down && npm run docker:up

# View logs
npm run docker:logs
```

### Database connection issues
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Connect to database
docker exec -it url-shortener-db psql -U postgres -d url_shortener
```

### Redis connection issues
```bash
# Check Redis is running
docker ps | grep redis

# Test Redis connection
docker exec -it url-shortener-redis redis-cli ping
```

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using NestJS, TypeScript, PostgreSQL, and Redis
