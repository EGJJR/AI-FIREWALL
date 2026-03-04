# Neon PostgreSQL Setup Guide

This guide covers setting up SentinelLayer with Neon PostgreSQL, a serverless PostgreSQL service.

## Why Neon?

- ✅ **Serverless** - No server management
- ✅ **Free tier** - Great for development and testing
- ✅ **Auto-scaling** - Handles traffic spikes automatically
- ✅ **Global distribution** - Low latency worldwide
- ✅ **Easy setup** - Get started in minutes

## Setup Steps

### 1. Create Neon Account

1. Go to [neon.tech](https://neon.tech)
2. Sign up for a free account
3. Create a new project

### 2. Get Connection String

1. In your Neon dashboard, go to your project
2. Click on "Connection Details"
3. Copy the connection string (it looks like):
   ```
   postgresql://user:password@ep-xxx-xxx.region.neon.tech/dbname?sslmode=require
   ```

### 3. Configure Environment Variables

Add to your `.env` file:

```bash
# Database Configuration
DATABASE_TYPE=postgres
DATABASE_URL=postgresql://user:password@ep-xxx-xxx.region.neon.tech/dbname?sslmode=require

# Other required variables
NODE_ENV=development
PORT=3000
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
ENCRYPTION_KEY=your-32-character-encryption-key
JWT_SECRET=your-jwt-secret
REQUIRE_AUTH=false  # Set to true for production
```

### 4. Test Connection

Start your server:

```bash
npm run dev
```

You should see:
```
Database initialized successfully
=== FREE TIER API KEY FOR TESTING ===
...
```

If you see database errors, check:
- Connection string is correct
- SSL mode is set (Neon requires SSL)
- Database credentials are valid

## Neon-Specific Considerations

### Connection Pooling

Neon is serverless, which means:
- Connections may be slower to establish (first connection)
- Use connection pooling (already configured)
- Connection timeout is set to 10 seconds (increased from 2s)

### SSL Requirements

Neon requires SSL connections. The code automatically detects Neon URLs and enables SSL:
```typescript
ssl: isNeon ? { rejectUnauthorized: false } : undefined
```

### Connection String Format

Neon connection strings typically include:
- `?sslmode=require` - Required for SSL
- May include additional parameters like `?sslmode=require&pooler=true`

### Using Neon's Connection Pooler

Neon offers a connection pooler for better performance. If you have a pooler URL:

```bash
# Use the pooler connection string instead
DATABASE_URL=postgresql://user:password@ep-xxx-xxx-pooler.region.neon.tech/dbname?sslmode=require
```

The pooler URL typically has `-pooler` in the hostname.

## Database Initialization

On first startup, SentinelLayer will:
1. Connect to Neon PostgreSQL
2. Create all required tables:
   - `companies`
   - `api_keys`
   - `usage_tracking`
   - `audit_logs`
   - `redaction_tokens`
3. Create indexes for performance
4. Initialize free tier company (if `REQUIRE_AUTH=false`)

## Troubleshooting

### "Connection timeout" errors

**Solution**: Increase `connectionTimeoutMillis` in `src/database/connection.ts` (already set to 10s for Neon)

### "SSL required" errors

**Solution**: Ensure your connection string includes `?sslmode=require`

### "Database initialization failed"

**Possible causes**:
- Invalid connection string
- Network connectivity issues
- Database credentials incorrect
- Database doesn't exist

**Solution**: 
1. Verify connection string in Neon dashboard
2. Test connection with `psql` or a database client
3. Check Neon project status

### "Too many connections"

**Solution**: 
- Use Neon's connection pooler
- Reduce `max` connections in pool (currently 20)
- Check for connection leaks in your code

## Production Deployment

For production with Neon:

1. **Use connection pooler**:
   ```bash
   DATABASE_URL=postgresql://user:password@ep-xxx-xxx-pooler.region.neon.tech/dbname?sslmode=require
   ```

2. **Set proper environment variables**:
   ```bash
   NODE_ENV=production
   REQUIRE_AUTH=true
   DATABASE_TYPE=postgres
   ```

3. **Monitor usage**: Check Neon dashboard for:
   - Connection count
   - Query performance
   - Storage usage
   - Compute usage

4. **Set up backups**: Neon provides automatic backups, but verify your retention policy

## Cost Considerations

Neon's free tier includes:
- 0.5 GB storage
- Limited compute hours
- Connection pooling

For production:
- Monitor your usage
- Upgrade plan if needed
- Consider using connection pooler to reduce connections

## Migration from SQLite (Deprecated)

Note: SQLite support has been removed. This project now requires PostgreSQL.

If you have existing SQLite data to migrate:

1. Export data from SQLite (if needed)
2. Set `DATABASE_TYPE=postgres` and `DATABASE_URL`
3. Restart server - tables will be created automatically
4. Import data if needed (use admin API or direct SQL)

## Verification

After setup, verify everything works:

```bash
# 1. Check health endpoint
curl http://localhost:3000/health

# 2. Create a company
curl -X POST http://localhost:3000/v1/admin/companies \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Company", "tier": "free"}'

# 3. Check database in Neon dashboard
# - Go to Neon dashboard
# - Open SQL Editor
# - Run: SELECT * FROM companies;
```

## Support

- Neon Documentation: https://neon.tech/docs
- Neon Discord: https://discord.gg/neondatabase
- SentinelLayer Issues: GitHub Issues

