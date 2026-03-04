# Simple Integration Guide - For Companies

## The Simple Answer

**Yes!** Companies just need to:

1. **Put their OpenAI key in their application's `.env`**
2. **Point their system to your SentinelLayer endpoint**

That's it! No code changes needed.

## Step-by-Step

### What Companies Do:

```bash
# In their application's .env file
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=company-openai-key
```

### What You Do (Hosting SentinelLayer):

```bash
# In YOUR SentinelLayer's .env (on Railway)
OPENAI_API_KEY=your-openai-key
DATABASE_URL=your-postgres-url
ENCRYPTION_KEY=your-encryption-key
```

## How It Works

```
Company App → Your SentinelLayer → OpenAI
              (uses YOUR key)
```

1. Company's app sends request to your SentinelLayer
2. Your SentinelLayer scans and redacts PII
3. Your SentinelLayer uses **YOUR** OpenAI key to call OpenAI
4. Response comes back, de-redacted
5. Company's app receives clean response

## Example

**Before (direct to OpenAI):**
```python
# Company's code
openai.api_base = "https://api.openai.com/v1"
openai.api_key = "company-key"
```

**After (through SentinelLayer):**
```python
# Company's code - just change one line!
openai.api_base = "https://your-sentinel.railway.app/v1/proxy"
openai.api_key = "company-key"  # Still their key
```

**No other code changes needed!**

## Why Railway?

✅ **Easy deployment** - Connect GitHub, auto-deploys  
✅ **PostgreSQL included** - Managed database  
✅ **HTTPS automatic** - SSL certificates  
✅ **Free tier** - Good for testing  
✅ **Scaling** - Auto-scales with traffic  

See `DEPLOYMENT_RAILWAY.md` for deployment steps!

