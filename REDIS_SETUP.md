# Redis Setup for Distributed Rate Limiting

## Overview

Redis is used for **distributed rate limiting** to enable horizontal scaling across multiple instances. The system automatically falls back to in-memory rate limiting if Redis is unavailable.

## Installation

### Option 1: Docker Compose (Recommended for Development)

Add to your `docker-compose.yml`:

```yaml
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis-data:/data

volumes:
  redis-data:
```

Then run:
```bash
docker-compose up -d redis
```

### Option 2: Local Installation

**macOS:**
```bash
brew install redis
brew services start redis
```

**Linux:**
```bash
sudo apt-get install redis-server
sudo systemctl start redis
```

### Option 3: Cloud Redis (Production)

- **Railway:** Add Redis service
- **AWS:** ElastiCache for Redis
- **GCP:** Memorystore for Redis
- **Azure:** Azure Cache for Redis
- **Redis Cloud:** Managed Redis service

## Configuration

### Environment Variable

Add to your `.env` file:

```bash
# Redis URL (optional - system works without it)
REDIS_URL=redis://localhost:6379

# Or with password:
REDIS_URL=redis://:password@localhost:6379

# Or with SSL (production):
REDIS_URL=rediss://:password@your-redis-host:6380
```

### Without Redis

If `REDIS_URL` is not set, the system automatically uses in-memory rate limiting (single instance only). This is fine for:
- Development
- Single-instance production
- Testing

## How It Works

### With Redis (Distributed)
- ✅ Multiple instances share rate limit state
- ✅ Horizontal scaling enabled
- ✅ Consistent rate limiting across all instances
- ✅ Atomic operations (INCR + EXPIRE)

### Without Redis (In-Memory)
- ⚠️ Single instance only
- ⚠️ Rate limits reset on restart
- ⚠️ Not suitable for multi-instance deployments

## Testing

### Check Redis Connection

```bash
# Test Redis connection
redis-cli ping
# Should return: PONG
```

### Verify in Application

Start the server and check logs:
```
✅ Redis: Connected (distributed rate limiting enabled)
```

Or if Redis is unavailable:
```
⚠️  Redis: Not available (using in-memory rate limiting - single instance only)
```

## Production Recommendations

1. **Use Managed Redis** (Railway, AWS ElastiCache, etc.)
2. **Enable Persistence** (AOF or RDB)
3. **Set up Monitoring** (Redis metrics)
4. **Configure Backups** (automated)
5. **Use SSL/TLS** (rediss://) for production

## Performance

- **Latency:** <1ms per rate limit check
- **Throughput:** 100,000+ ops/sec
- **Memory:** ~1KB per active company rate limit

## Troubleshooting

### Redis Connection Failed
- Check `REDIS_URL` is correct
- Verify Redis is running: `redis-cli ping`
- Check firewall/network access
- System will automatically fallback to in-memory

### Rate Limits Not Working Across Instances
- Ensure `REDIS_URL` is set on all instances
- Verify Redis is accessible from all instances
- Check Redis logs for errors

### High Memory Usage
- Set up Redis eviction policy
- Monitor key expiration
- Consider Redis cluster for large scale




