# How Companies Integrate with SentinelLayer

## Overview

This document explains exactly how companies can integrate SentinelLayer into their existing systems. There are two main scenarios depending on who hosts SentinelLayer.

## Two Integration Scenarios

### Scenario 1: Company Deploys SentinelLayer Themselves

**When:** Company wants full control and hosts SentinelLayer on their infrastructure.

**What They Need to Do:**

1. **Deploy SentinelLayer** (Docker, server, cloud, etc.)
   ```bash
   # Using Docker Compose
   docker-compose up -d
   
   # Or on a server
   npm install
   npm run build
   npm start
   ```

2. **Configure SentinelLayer's `.env` file** with their OpenAI API key:
   ```bash
   OPENAI_API_KEY=company-openai-key-here
   ANTHROPIC_API_KEY=company-anthropic-key-here  # if using
   DATABASE_TYPE=postgres
   DATABASE_URL=postgresql://...
   ENCRYPTION_KEY=their-32-char-key
   ```

3. **Point their applications to SentinelLayer:**
   ```bash
   # In their application's .env file
   OPENAI_API_BASE=http://their-sentinel-layer:3000/v1/proxy
   OPENAI_API_KEY=company-openai-key  # Still needed for identification
   ```

**Result:** Company has full control, all data stays on their infrastructure.

---

### Scenario 2: Company Uses Your Hosted SentinelLayer Instance

**When:** You (or a service provider) host SentinelLayer, companies just connect to it.

**What They Need to Do:**

1. **Just point their applications to your SentinelLayer:**
   ```bash
   # In their application's .env file
   OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
   OPENAI_API_KEY=company-openai-key  # Their key for identification
   ```

2. **That's it!** No deployment needed on their end.

**Result:** Zero setup for the company, they just change one environment variable.

---

## How It Works: The Flow

```
┌─────────────────────────┐
│ Company's Application   │
│ (LangChain, AutoGPT,    │
│  Custom App, etc.)      │
└───────────┬─────────────┘
            │
            │ Request with company's OpenAI key
            │ (for identification/rate limiting)
            ↓
┌─────────────────────────┐
│ SentinelLayer API       │
│ (Your hosted instance)  │
│                         │
│ 1. Receives request     │
│ 2. Scans for PII        │
│ 3. Redacts sensitive    │
│    data                 │
│ 4. Uses YOUR OpenAI key │
│    (from YOUR .env)     │
│    to call OpenAI       │
└───────────┬─────────────┘
            │
            │ Uses YOUR OpenAI key
            │ (from SentinelLayer's .env)
            ↓
┌─────────────────────────┐
│ OpenAI API              │
│ (Never sees real PII)   │
└───────────┬─────────────┘
            │
            │ Response (with tokens)
            ↓
┌─────────────────────────┐
│ SentinelLayer API       │
│                         │
│ 5. Scans output         │
│ 6. De-redacts tokens    │
│    back to original     │
└───────────┬─────────────┘
            │
            │ Sanitized response
            ↓
┌─────────────────────────┐
│ Company's Application   │
│ (Gets clean response)   │
└─────────────────────────┘
```

## Important Points to Understand

### 1. Two Different `.env` Files

**SentinelLayer's `.env` (on your server):**
```bash
# This is YOUR configuration
OPENAI_API_KEY=your-openai-key-here  # Used to actually call OpenAI
ANTHROPIC_API_KEY=your-anthropic-key
DATABASE_URL=your-database
ENCRYPTION_KEY=your-encryption-key
```

**Company's Application `.env` (on their servers):**
```bash
# This is THEIR configuration
OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
OPENAI_API_KEY=company-openai-key  # For identification/rate limiting
```

### 2. API Key Usage

- **Company's API key in request:** Used for identification, rate limiting, and logging
- **Your API key in SentinelLayer's .env:** Used to make the actual OpenAI API calls
- **Why both?** The company's key helps with audit trails and per-company rate limiting. Your key is what actually calls OpenAI.

### 3. The Proxy Endpoint

The `/v1/proxy/chat/completions` endpoint:
- Accepts requests in OpenAI's exact format
- Uses the company's API key from the request for identification
- Uses YOUR OpenAI key (from SentinelLayer's .env) to make actual API calls
- Automatically redacts PII before sending to OpenAI
- Automatically de-redacts in the response

## Integration Methods

### Method 1: Environment Variable (Easiest - No Code Changes)

```bash
# Company just sets this in their environment
export OPENAI_API_BASE=https://your-sentinel-layer.railway.app/v1/proxy
export OPENAI_API_KEY=company-key

# All existing OpenAI SDK calls now go through SentinelLayer
# No code changes needed!
```

### Method 2: Code Integration

```python
# Python
import openai

openai.api_base = "https://your-sentinel-layer.railway.app/v1/proxy"
openai.api_key = "company-key"

# All calls now protected
response = openai.ChatCompletion.create(...)
```

```javascript
// Node.js
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'https://your-sentinel-layer.railway.app/v1/proxy',
  apiKey: 'company-key'
});
```

### Method 3: Direct API Calls

```python
# For non-OpenAI use cases
import requests

# Analyze content
result = requests.post(
    "https://your-sentinel-layer.railway.app/v1/analyze",
    json={
        "text": "Email content...",
        "contentType": "email",
        "scanOptions": {"pii": True, "redact": True}
    }
).json()
```

## What Gets Protected

✅ **Email addresses** - Automatically redacted  
✅ **Phone numbers** - Automatically redacted  
✅ **SSNs** - Automatically redacted  
✅ **Credit cards** - Automatically redacted  
✅ **Bank accounts** - Automatically redacted  
✅ **API keys & secrets** - Automatically redacted  
✅ **Names & addresses** - Automatically redacted  
✅ **Medical records (PHI)** - Automatically redacted  
✅ **Prompt injection attempts** - Blocked  

## Use Cases

### 1. Existing LLM Applications
**Just change the base URL - no code changes needed!**

### 2. Email Processing
Scan emails before AI analysis

### 3. Document Indexing
Sanitize documents before adding to vector databases

### 4. Log Analysis
Find PII in application logs

### 5. Database Auditing
Scan records before migration or AI processing

### 6. Batch Processing
Process multiple items efficiently

## Security & Privacy

- ✅ **PII never reaches OpenAI** - It's redacted with tokens first
- ✅ **Audit logs** - All requests logged (sanitized, no raw PII)
- ✅ **Compliance ready** - HIPAA, GDPR considerations
- ✅ **Token-based redaction** - R2D2-style secure mapping
- ✅ **Output scanning** - Prevents hallucinated PII

## Pricing Model (For Hosted Service)

If you're hosting SentinelLayer for companies:

1. **Per-request pricing** - Charge per API call
2. **Subscription model** - Monthly/yearly plans
3. **Usage-based** - Based on tokens processed
4. **Enterprise** - Custom pricing for large deployments

## Support & Documentation

- **API Documentation:** `docs/INTEGRATION_GUIDE.md`
- **Quick Start:** `QUICK_START_COMPANIES.md`
- **Examples:** `examples/integration-examples.md`
- **Health Check:** `GET /health`
- **Logs:** `GET /v1/logs`

## Summary

**For Companies:**
1. Point their applications to your SentinelLayer URL
2. Keep their OpenAI key in their app's `.env` (for identification)
3. Your SentinelLayer uses YOUR OpenAI key (from YOUR `.env`) to make calls
4. All PII automatically protected - zero code changes needed!

**For You (Hosting SentinelLayer):**
1. Deploy SentinelLayer (Railway, AWS, etc.)
2. Configure YOUR `.env` with YOUR OpenAI key
3. Give companies your SentinelLayer URL
4. They connect and start using it!

