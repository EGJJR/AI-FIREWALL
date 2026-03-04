# Multi-Tenant Production Features

This document describes the production-ready multi-tenant features implemented in SentinelLayer.

## Features

### 1. API Key Authentication

**Purpose**: Restrict access to authorized companies only.

**How it works**:
- Companies receive API keys (format: `sk_...`)
- API keys are hashed using bcrypt before storage
- Keys can be provided via:
  - `Authorization: Bearer <key>` header
  - `X-API-Key: <key>` header

**Configuration**:
```bash
# Require authentication (default: true)
REQUIRE_AUTH=true
```

**Free Tier**: When `REQUIRE_AUTH=false`, a default "Free Tier Testing" company is automatically created with a free API key for testing.

### 2. Per-Company Rate Limiting

**Purpose**: Control API usage per company, not just per IP address.

**How it works**:
- Each company has configurable rate limits:
  - `rate_limit_max`: Maximum requests per window (default: 100)
  - `rate_limit_window`: Time window in milliseconds (default: 60000 = 1 minute)
- Rate limiting is tracked in-memory with automatic cleanup
- Returns `429 Too Many Requests` when limit exceeded

**Default Limits**:
- Free tier: 100 requests/minute
- Paid tier: Configurable per company

**Rate Limit Response**:
```json
{
  "error": {
    "type": "rate_limit_exceeded",
    "message": "Rate limit exceeded. Maximum 100 requests per 60s",
    "retryAfter": 45
  }
}
```

### 3. Usage Tracking

**Purpose**: Track API usage for billing and analytics.

**What's tracked**:
- Request ID
- Company ID
- Endpoint
- Tokens used
- Cost (USD) - calculated based on model pricing
- Timestamp

**Pricing** (per 1M tokens):
- GPT-4: $30 input / $60 output
- GPT-4 Turbo: $10 input / $30 output
- GPT-3.5 Turbo: $0.50 input / $1.50 output
- Claude 3 Opus: $15 input / $75 output
- Claude 3 Sonnet: $3 input / $15 output
- Claude 3 Haiku: $0.25 input / $1.25 output

**Accessing Usage**:
```bash
# Get usage summary
GET /v1/admin/usage/:companyId

# Get usage with time range
GET /v1/admin/usage/:companyId?days=30
```

### 4. Company Identification in Logs

**Purpose**: Track which company made each request for auditing and support.

**What's logged**:
- All audit logs include `company_id`
- Company ID is included in usage tracking
- Company information is available in admin endpoints

**Querying logs by company**:
```bash
GET /v1/logs?companyId=<company_id>
```

## Database Schema

### Companies Table
```sql
CREATE TABLE companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  rate_limit_max INTEGER DEFAULT 100,
  rate_limit_window INTEGER DEFAULT 60000,
  tier TEXT DEFAULT 'free'
);
```

### API Keys Table
```sql
CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at BIGINT NOT NULL,
  last_used_at BIGINT,
  expires_at BIGINT,
  is_active BOOLEAN DEFAULT true,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);
```

### Usage Tracking Table
```sql
CREATE TABLE usage_tracking (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  cost_usd REAL DEFAULT 0,
  timestamp BIGINT NOT NULL,
  FOREIGN KEY (company_id) REFERENCES companies(id)
);
```

## Admin API Endpoints

### Create Company
```bash
POST /v1/admin/companies
Content-Type: application/json

{
  "name": "Acme Corp",
  "email": "admin@acme.com",
  "tier": "paid"
}
```

### List Companies
```bash
GET /v1/admin/companies
```

### Get Company
```bash
GET /v1/admin/companies/:id
```

### Create API Key
```bash
POST /v1/admin/api-keys
Content-Type: application/json

{
  "companyId": "<company_id>",
  "name": "Production Key",
  "expiresInDays": 365
}
```

**Response** (key only shown once):
```json
{
  "id": "...",
  "companyId": "...",
  "name": "Production Key",
  "key": "sk_abc123...",  // Only returned on creation!
  "createdAt": 1234567890,
  "isActive": true
}
```

### List API Keys
```bash
GET /v1/admin/api-keys
GET /v1/admin/api-keys?companyId=<company_id>
```

### Deactivate API Key
```bash
DELETE /v1/admin/api-keys/:id
```

### Get Usage
```bash
GET /v1/admin/usage/:companyId
GET /v1/admin/usage/:companyId?days=30
```

**Response**:
```json
{
  "summary": {
    "totalTokens": 1500000,
    "totalCost": 45.50,
    "requestCount": 1250
  },
  "records": [...]
}
```

## Free Tier Setup

On startup, SentinelLayer automatically creates:
- A "Free Tier Testing" company
- A default API key for testing

The API key is printed to console on first startup:
```
=== FREE TIER API KEY FOR TESTING ===
Company: Free Tier Testing (abc123...)
API Key: sk_def456...
Rate Limit: 100 requests/minute
Usage: Tracked for billing
=====================================
```

**To disable free tier**:
Set `REQUIRE_AUTH=true` in your `.env` file.

## Company Integration

### Using API Keys

**Option 1: Authorization Header**
```bash
curl -X POST https://your-api.railway.app/v1/chat/completions \
  -H "Authorization: Bearer sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{"messages": [...]}'
```

**Option 2: X-API-Key Header**
```bash
curl -X POST https://your-api.railway.app/v1/chat/completions \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{"messages": [...]}'
```

### OpenAI SDK Integration

```python
import openai

client = openai.OpenAI(
    api_key="sk_your_sentinel_key",  # Your SentinelLayer API key
    base_url="https://your-api.railway.app/v1/proxy"
)

response = client.chat.completions.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Hello"}]
)
```

**Note**: The API key in the OpenAI SDK is your SentinelLayer API key, not OpenAI's key. SentinelLayer handles routing to OpenAI internally.

## Production Checklist

- [ ] Set `REQUIRE_AUTH=true` in production
- [ ] Create companies via admin API
- [ ] Generate API keys for each company
- [ ] Configure rate limits per company
- [ ] Set up monitoring for usage tracking
- [ ] Configure billing based on usage data
- [ ] Set up alerts for rate limit violations
- [ ] Enable audit logging with company identification

## Security Considerations

1. **API Key Storage**: Keys are hashed with bcrypt before storage
2. **Key Expiration**: API keys can have expiration dates
3. **Key Deactivation**: Keys can be deactivated without deletion
4. **Company Isolation**: Each company's data is isolated by company_id
5. **Rate Limiting**: Prevents abuse and DoS attacks

## Migration from Development

If you're migrating from development (no auth) to production (with auth):

1. Set `REQUIRE_AUTH=true`
2. Create companies via admin API
3. Generate API keys for each company
4. Update client applications to include API keys
5. Monitor usage and adjust rate limits as needed

## Troubleshooting

### "authentication_required" error
- Check that `REQUIRE_AUTH` is set correctly
- Verify API key is included in request headers
- Ensure API key format is correct (`sk_...`)

### "rate_limit_exceeded" error
- Check company's rate limit settings
- Consider upgrading to paid tier for higher limits
- Wait for rate limit window to reset

### Usage not tracking
- Verify company_id is set in requests
- Check database connection
- Ensure usage tracking service is initialized

