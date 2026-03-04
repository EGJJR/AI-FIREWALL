# Deploying SentinelLayer on Railway

## Why Railway?

Railway is an excellent choice for hosting SentinelLayer because:
- ✅ **Easy deployment** - Connect GitHub repo, auto-deploys
- ✅ **PostgreSQL included** - Managed database service
- ✅ **Environment variables** - Easy configuration
- ✅ **Automatic HTTPS** - SSL certificates included
- ✅ **Scaling** - Auto-scales based on traffic
- ✅ **Free tier** - Good for testing/small deployments
- ✅ **Custom domains** - Add your own domain

## Deployment Steps

### Step 1: Prepare Your Repository

1. **Push to GitHub** (if not already)
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/sentinel-layer.git
   git push -u origin main
   ```

2. **Ensure these files exist:**
   - `package.json` ✅
   - `Dockerfile` ✅ (optional, Railway can build without it)
   - `railway.json` ✅ (created)
   - `railway.toml` ✅ (created)

### Step 2: Create Railway Project

1. Go to [railway.app](https://railway.app)
2. Sign up / Log in
3. Click "New Project"
4. Select "Deploy from GitHub repo"
5. Choose your repository

### Step 3: Add PostgreSQL Database

1. In your Railway project, click "+ New"
2. Select "Database" → "PostgreSQL"
3. Railway will create a PostgreSQL instance
4. Copy the connection string (you'll need it)

### Step 4: Configure Environment Variables

In Railway project → Variables tab, add:

```bash
# Server
PORT=3000
NODE_ENV=production
LOG_LEVEL=info

# Database (use Railway's PostgreSQL)
DATABASE_TYPE=postgres
DATABASE_URL=${{Postgres.DATABASE_URL}}
# Railway automatically provides this if you named your service "Postgres"

# LLM Providers
OPENAI_API_KEY=your-openai-key-here
ANTHROPIC_API_KEY=your-anthropic-key-here

# Security
ENCRYPTION_KEY=your-32-character-encryption-key-here
JWT_SECRET=your-jwt-secret-here

# Services (optional)
PRESIDIO_SERVICE_URL=http://presidio:5000
LLM_GUARD_SERVICE_URL=http://llm-guard:5001

# Rate Limiting
RATE_LIMIT_MAX=1000
RATE_LIMIT_TIME_WINDOW=60000

# Policy
POLICY_FILE_PATH=./config/policies.json

# CORS (for production, specify allowed origins)
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

### Step 5: Deploy

1. Railway will automatically detect your Node.js app
2. It will run `npm install` and `npm run build`
3. Then start with `npm start`
4. Check the "Deployments" tab for logs

### Step 6: Get Your URL

1. Railway provides a URL like: `https://sentinel-layer-production.up.railway.app`
2. You can add a custom domain in "Settings" → "Domains"

## Post-Deployment

### Test Your Deployment

```bash
# Health check
curl https://your-railway-url.railway.app/health

# Test moderation
curl -X POST https://your-railway-url.railway.app/v1/moderate \
  -H "Content-Type: application/json" \
  -d '{"text":"test"}'
```

### Update Company Documentation

Give companies this URL:
```
https://your-railway-url.railway.app/v1/proxy
```

They set:
```bash
OPENAI_API_BASE=https://your-railway-url.railway.app/v1/proxy
```

## Railway-Specific Configuration

### Using Railway's PostgreSQL

Railway automatically provides `DATABASE_URL` if you:
1. Create a PostgreSQL service named "Postgres"
2. Reference it as `${{Postgres.DATABASE_URL}}`

Or manually:
```bash
DATABASE_URL=postgresql://postgres:password@containers-us-west-xxx.railway.app:5432/railway
```

### Health Checks

Railway automatically checks `/health` endpoint. Make sure it's working:
```bash
curl https://your-app.railway.app/health
```

### Scaling

Railway auto-scales, but you can configure:
- **Min instances:** 1
- **Max instances:** Based on your plan
- **CPU/Memory:** Adjust in settings

### Monitoring

Railway provides:
- **Logs:** Real-time in dashboard
- **Metrics:** CPU, memory, network
- **Deployments:** History and rollbacks

## Environment-Specific Settings

### Development
```bash
NODE_ENV=development
LOG_LEVEL=debug
CORS=*  # Allow all origins
```

### Production
```bash
NODE_ENV=production
LOG_LEVEL=info
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

## Cost Estimation

**Railway Pricing:**
- **Free tier:** $5 credit/month (good for testing)
- **Hobby:** $20/month (small deployments)
- **Pro:** $100/month (production workloads)
- **Enterprise:** Custom pricing

**Considerations:**
- PostgreSQL: Included in Railway plans
- Compute: Based on usage
- Bandwidth: Usually included

## Alternative: Railway + External Services

You can also:
1. **Host SentinelLayer on Railway**
2. **Use external PostgreSQL** (AWS RDS, Supabase, etc.)
3. **Use external Presidio** (if needed)

Just update `DATABASE_URL` and service URLs accordingly.

## Troubleshooting

### Build Fails
- Check Railway logs
- Ensure `package.json` has correct scripts
- Verify Node.js version (20+)

### Database Connection Issues
- Verify `DATABASE_URL` is set correctly
- Check PostgreSQL service is running
- Ensure network access is allowed

### API Not Responding
- Check health endpoint: `/health`
- Review Railway logs
- Verify port is set to 3000 (or Railway's PORT)

## Security Checklist for Production

- [ ] Set strong `ENCRYPTION_KEY` (32+ characters)
- [ ] Set strong `JWT_SECRET`
- [ ] Configure `ALLOWED_ORIGINS` (restrict CORS)
- [ ] Use Railway's managed PostgreSQL
- [ ] Enable Railway's automatic HTTPS
- [ ] Set up monitoring/alerts
- [ ] Review rate limiting settings
- [ ] Enable audit logging
- [ ] Set up log retention policy

## Next Steps After Deployment

1. **Test all endpoints**
2. **Set up monitoring** (Railway dashboard)
3. **Configure custom domain** (optional)
4. **Update company documentation** with your URL
5. **Set up backups** for PostgreSQL
6. **Configure alerts** for errors

## Example Railway Setup

```
Railway Project: sentinel-layer
├── Service: sentinel-api (Node.js)
│   ├── Environment: production
│   ├── Port: 3000
│   └── Variables: (see above)
└── Service: Postgres (PostgreSQL)
    ├── Database: railway
    └── Connection: Auto-provided
```

## Support

- Railway Docs: https://docs.railway.app
- Railway Discord: https://discord.gg/railway
- Your API Health: `https://your-app.railway.app/health`

