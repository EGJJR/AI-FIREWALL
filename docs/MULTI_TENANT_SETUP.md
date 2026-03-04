# Multi-Tenant Setup - Hosting for Multiple Companies

## Yes! Any Company Can Point to Your Railway Instance

Once you deploy SentinelLayer on Railway, **any company can connect to it** by simply pointing their applications to your URL.

## How It Works

### Your Railway Deployment

```
https://your-sentinel-layer.railway.app
```

### Companies Connect

Each company just changes one environment variable:

```bash
# Company A's .env
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=company-a-key

# Company B's .env  
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=company-b-key

# Company C's .env
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=company-c-key
```

**All companies use the same SentinelLayer URL!**

## Current Setup (Development Mode)

Right now, SentinelLayer is configured for **development mode** which means:

✅ **CORS:** Allows all origins (any company can connect)  
✅ **No authentication required** (open access)  
✅ **Rate limiting:** Per IP address (100 requests/minute default)  

This works great for:
- Testing
- Small deployments
- Trusted companies
- Internal use

## Production Considerations

For production with multiple companies, you may want to add:

### 1. API Key Authentication

Add authentication so only authorized companies can use your service:

```typescript
// In your routes, add API key validation
const apiKey = request.headers['x-api-key'];
if (!isValidApiKey(apiKey)) {
  return reply.status(401).send({ error: 'Unauthorized' });
}
```

### 2. Company Identification

Track which company is making requests:

```typescript
// Extract company ID from API key or header
const companyId = getCompanyFromApiKey(apiKey);
// Log with company ID for billing/analytics
```

### 3. Per-Company Rate Limiting

Limit requests per company, not just per IP:

```typescript
// Rate limit by company ID
await rateLimiter.check(companyId, limit);
```

### 4. Usage Tracking

Track usage per company for billing:

```typescript
// In audit logs
await auditLogger.log({
  companyId: companyId,
  tokensUsed: response.usage?.total_tokens,
  // ... other fields
});
```

## Current Architecture (Works as-is)

```
┌─────────────────┐
│  Company A      │
│  (App 1)        │
└────────┬────────┘
         │
         │ https://your-sentinel.railway.app/v1/proxy
         │
┌────────▼─────────────────────────┐
│  Your SentinelLayer              │
│  (Railway)                       │
│                                  │
│  - Scans for PII                │
│  - Redacts sensitive data        │
│  - Uses YOUR OpenAI key         │
│  - Logs all requests            │
└────────┬─────────────────────────┘
         │
         │ Uses YOUR OpenAI key
         │
┌────────▼────────┐
│  OpenAI API     │
└─────────────────┘

┌─────────────────┐
│  Company B      │
│  (App 2)        │──┐
└─────────────────┘  │
                     │ Same URL!
┌─────────────────┐  │
│  Company C      │──┤
│  (App 3)        │  │
└─────────────────┘  │
                     │
         ┌───────────┘
         │
         ▼
┌─────────────────────────┐
│  Your SentinelLayer     │
│  (Railway)              │
└─────────────────────────┘
```

## What Companies Need

**Just one thing:** Your Railway URL

```
https://your-sentinel-layer.railway.app/v1/proxy
```

They set:
```bash
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=their-key  # For identification
```

## Benefits of Multi-Tenant Setup

### For You (Hosting):
- ✅ **Single deployment** - One instance serves all companies
- ✅ **Centralized management** - One place to update policies
- ✅ **Cost efficient** - Share infrastructure costs
- ✅ **Easy scaling** - Railway auto-scales for all companies

### For Companies:
- ✅ **Zero setup** - Just change one environment variable
- ✅ **No maintenance** - You handle updates
- ✅ **Always up-to-date** - Latest security features
- ✅ **Cost effective** - No infrastructure to manage

## Current Limitations (Development Mode)

1. **No authentication** - Anyone with your URL can use it
2. **Rate limiting by IP** - Not per company
3. **No usage tracking** - Can't bill per company
4. **CORS open** - All origins allowed

## Adding Authentication (Optional)

If you want to restrict access, add API key authentication:

```typescript
// Create a simple API key system
const validApiKeys = new Set([
  'company-a-key-123',
  'company-b-key-456',
  // ...
]);

fastify.addHook('onRequest', async (request, reply) => {
  const apiKey = request.headers['x-api-key'];
  if (!apiKey || !validApiKeys.has(apiKey)) {
    return reply.status(401).send({ error: 'Invalid API key' });
  }
});
```

## Billing Model (If You Charge Companies)

You could track usage per company:

```typescript
// In audit logs, track company
await auditLogger.log({
  companyId: extractCompanyId(request),
  tokensUsed: response.usage?.total_tokens,
  // ... for billing
});
```

## Summary

**Yes!** Once deployed on Railway:

1. ✅ **Any company can point to it**
2. ✅ **No code changes needed** on their end
3. ✅ **Just change one environment variable**
4. ✅ **All companies share the same instance**
5. ✅ **You manage everything centrally**

**Current setup works for:**
- Testing
- Small deployments
- Trusted companies
- Internal use

**For production with many companies, consider:**
- API key authentication
- Per-company rate limiting
- Usage tracking for billing
- Company identification in logs

But the basic setup works right now - companies just point to your URL!

