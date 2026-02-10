# 🚀 Quick Start Guide

Get your URL shortener running in 5 minutes!

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js 18+ installed (`node --version`)
- ✅ npm installed (`npm --version`)
- ✅ Docker Desktop installed and **running** (`docker ps`)

## Step-by-Step Setup

### 1️⃣ Start Docker Services

```bash
cd url-shortener

# Start PostgreSQL and Redis
npm run docker:up
```

**Expected output:**
```
✔ Container url-shortener-db      Started
✔ Container url-shortener-redis   Started
✔ Container url-shortener-redis-ui Started
```

**Troubleshooting:**
- If you see "Cannot connect to Docker daemon", start Docker Desktop first
- Wait 10 seconds for services to be fully ready

### 2️⃣ Start the Application

```bash
npm run start:dev
```

**Expected output:**
```
🚀 Application running on: http://localhost:3000
📚 Swagger docs: http://localhost:3000/api/docs
📊 Dashboard: http://localhost:3000/dashboard
```

### 3️⃣ Open the Dashboard

Open your browser and go to:
```
http://localhost:3000/dashboard
```

### 4️⃣ Create Your First Short URL

**Option A: Use the Dashboard**
1. Click "Sign Up" and create an account
2. Enter a long URL in the form
3. Click "Shorten"
4. Copy your short URL!

**Option B: Use the API**
```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","name":"Your Name","password":"password123"}'

# Login (copy the accessToken from response)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"password123"}'

# Create short URL (replace YOUR_TOKEN)
curl -X POST http://localhost:3000/api/urls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"originalUrl":"https://github.com","title":"GitHub"}'
```

### 5️⃣ Test the Redirect

```bash
# Replace SHORTCODE with your actual short code
curl -v http://localhost:3000/SHORTCODE
```

You should see a 301 redirect to your original URL!

## 🎯 What's Available

| Service | URL | Description |
|---------|-----|-------------|
| Dashboard | http://localhost:3000/dashboard | Web interface |
| API Docs | http://localhost:3000/api/docs | Swagger UI |
| API | http://localhost:3000/api | REST API |
| Redis UI | http://localhost:8081 | Redis Commander |

## 🌱 Seed Sample Data (Optional)

Want to see the app with sample data?

```bash
npm run seed
```

This creates:
- Demo user: `demo@example.com` / `password123`
- 5 sample short URLs

Login with these credentials to see the dashboard in action!

## 🧪 Verify Everything Works

### Check 1: Database Connection
```bash
docker exec -it url-shortener-db psql -U postgres -d url_shortener -c "SELECT COUNT(*) FROM users;"
```

### Check 2: Redis Connection
```bash
docker exec -it url-shortener-redis redis-cli ping
```
Should return: `PONG`

### Check 3: API Health
```bash
curl http://localhost:3000/api/auth/me
```
Should return an error (expected - not authenticated)

## 🛑 Stop the Application

```bash
# Stop the NestJS app
Ctrl + C (in the terminal running npm run start:dev)

# Stop Docker services
npm run docker:down
```

## 🐛 Common Issues

### Issue: "Cannot connect to Docker daemon"
**Solution:** Start Docker Desktop application

### Issue: "Port 3000 already in use"
**Solution:** 
```bash
# Find and kill the process
lsof -ti:3000 | xargs kill -9

# Or change the port in .env
PORT=3001
```

### Issue: "Database connection error"
**Solution:**
```bash
# Restart Docker services
npm run docker:down
npm run docker:up

# Wait 10 seconds, then restart the app
npm run start:dev
```

### Issue: "Redis connection error"
**Solution:**
```bash
# Check Redis is running
docker ps | grep redis

# Restart if needed
docker restart url-shortener-redis
```

## 📚 Next Steps

1. **Explore the Dashboard**: Create URLs, view analytics
2. **Read the API Docs**: http://localhost:3000/api/docs
3. **Check the README**: Full documentation in `README.md`
4. **View the Code**: Explore the well-structured codebase

## 🎉 You're All Set!

Your URL shortener is now running with:
- ✅ PostgreSQL database
- ✅ Redis caching
- ✅ Background job processing
- ✅ Real-time analytics
- ✅ Beautiful dashboard
- ✅ API documentation

Start shortening URLs and tracking analytics! 🚀

---

**Need Help?** Check `README.md` for detailed documentation or `PROJECT_SUMMARY.md` for technical details.
