# SentinelLayer - AI Data Security Middleware & LLM Firewall

SentinelLayer is a production-ready TypeScript-based LLM gateway that sits between enterprise data and external LLM providers. It sanitizes inputs, blocks threats, redacts sensitive information, prevents data leakage, and applies security policies before and after AI requests.

## 🛡️ Features

- **Input Scanning**: Detects PII, PHI, secrets, prompt injection, and toxicity
- **Output Scanning**: Prevents hallucinated PII and unallowed content
- **R2D2-Style Redaction**: Token-based redaction system that ensures LLMs never see real PII
- **Multi-Provider Support**: OpenAI, Anthropic, and local providers
- **Policy Engine**: Configurable security policies and guardrails
- **Audit Logging**: Comprehensive logging without storing raw PII
- **Admin Dashboard API**: Manage policies, view logs, and configure redaction rules

## 🏗️ Architecture

```
User → API Gateway → Input Scanner (LLM-Guard + Presidio) →
Policy Engine → Tokenized Redaction (R2D2) →
Provider Router (OpenAI/Anthropic/Local) →
Output Scanner (LLM-Guard) → De-redaction → Response
```

## 📋 Prerequisites

- Node.js 20+ 
- Docker and Docker Compose
- PostgreSQL (required, Neon recommended)
- OpenAI API key (optional, for OpenAI provider)
- Anthropic API key (optional, for Anthropic provider)

## 📚 Documentation

- **[Production Status](PRODUCTION_STATUS.md)** - Production readiness, performance metrics, and deployment checklist
- **[Quick Start](#-quick-start)** - Installation and configuration (below)
- **[Redis Setup](REDIS_SETUP.md)** - Distributed rate limiting with Redis
- **[Railway Deployment](DEPLOYMENT_RAILWAY.md)** - Deploy to Railway in minutes
- **[Vercel Deployment](VERCEL_DEPLOYMENT.md)** - Frontend deployment guide

## ✅ Verify It Works

```bash
npm install
npm run build
npm test
```

All 23 tests should pass. Then run the server (see below) and call `GET /health`.

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd AI-FIREWALL
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and set:
- `OPENAI_API_KEY` (if using OpenAI)
- `ANTHROPIC_API_KEY` (if using Anthropic)
- `ENCRYPTION_KEY` (32+ character key for encryption)
- `JWT_SECRET` (for authentication)

### 3. Start with Docker Compose

```bash
docker-compose up -d
```

This will start:
- SentinelLayer API (port 3000)
- PostgreSQL database (port 5432)
- Presidio service (port 5000)
- LLM-Guard service (port 5001, optional)

### 4. Or Run Locally

```bash
# Start Presidio service (if not using Docker)
# See Presidio documentation for setup

# Start the API
npm run dev
```

The API will be available at `http://localhost:3000`

## 📡 API Endpoints

### Chat Completions

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "What is the weather today?"}
    ],
    "provider": "openai",
    "model": "gpt-4"
  }'
```

### Moderation

```bash
curl -X POST http://localhost:3000/v1/moderate \
  -H "Content-Type: application/json" \
  -d '{
    "text": "My email is john@example.com",
    "scanners": {
      "pii": true,
      "secrets": true,
      "promptInjection": true
    }
  }'
```

### Health Check

```bash
curl http://localhost:3000/health
```

### View Logs

```bash
curl "http://localhost:3000/v1/logs?limit=10&offset=0"
```

### Admin Endpoints

```bash
# Get policies
curl http://localhost:3000/v1/admin/policies

# Get providers
curl http://localhost:3000/v1/admin/providers

# Cleanup old data
curl -X POST http://localhost:3000/v1/admin/cleanup
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run with Coverage

```bash
npm run test:coverage
```

### Run Specific Test Suite

```bash
npm test -- tests/scanners/secretsScanner.test.ts
```

### Test Examples

The test suite includes examples for:
- PII detection (email, phone, SSN, credit card)
- PHI detection (diagnoses, prescriptions)
- Secret detection (API keys, tokens, private keys)
- Jailbreak attempts
- Unicode attacks
- Base64-encoded attacks
- HTML/XML injection
- Prompt injection via recursion or framing

## 🔧 Configuration

### Policy Configuration

Edit `config/policies.json` to customize:

- **Input Policies**: Max length, blocked patterns, required scans
- **Output Policies**: Max length, hallucinated PII blocking
- **Redaction Rules**: Which PII types to redact
- **Logging**: What to log and retention period

### Provider Configuration

Edit `config/providers.json` to configure:

- Provider endpoints
- Default models
- Timeouts and retry settings

## 🔐 Security Features

### Input Protection

- **PII Detection**: Email, phone, SSN, credit card, IP addresses, names, addresses
- **PHI Detection**: Medical records, diagnoses, prescriptions
- **Secrets Detection**: API keys, tokens, private keys, database URLs
- **Prompt Injection**: Detects jailbreak attempts and injection patterns
- **Toxicity**: Content moderation

### Output Protection

- **Hallucinated PII**: Prevents LLMs from generating fake PII
- **Content Validation**: JSON schema validation (optional)
- **Toxicity Scanning**: Output content moderation

### Redaction System

- **R2D2-Style Token Mapping**: Original PII is replaced with tokens (e.g., `EMAIL_001`, `SSN_001`)
- **Secure Storage**: Token mappings stored in database with expiration
- **De-redaction**: Tokens are replaced with originals before returning to user
- **No PII in Logs**: Only sanitized text and tokens are logged

## 📊 Logging and Audit

All requests are logged with:
- Sanitized input (no raw PII)
- Sanitized output
- Violation triggers
- Timestamp, user ID, request ID
- Provider and model used
- Token usage and response time

Raw PII is never stored in logs.

## 🐳 Docker Deployment

### Build

```bash
docker build -t sentinel-layer .
```

### Run

```bash
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=your_key \
  -e DATABASE_URL=postgresql://... \
  sentinel-layer
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f sentinel-api

# Stop all services
docker-compose down
```

## 🔄 CI/CD

GitHub Actions workflow is included (`.github/workflows/ci.yml`) that:
- Runs tests on push/PR
- Builds Docker image
- Runs linting and type checking

## 📁 Project Structure

```
sentinelLayer/
├── src/
│   ├── app.ts              # Fastify app bootstrap
│   ├── server.ts           # HTTP server
│   ├── config/             # Configuration modules
│   ├── database/           # Database connection
│   ├── middleware/         # Policy engine
│   ├── scanners/           # Security scanners
│   ├── redaction/          # R2D2 redaction system
│   ├── providers/          # LLM provider integrations
│   ├── routes/             # API routes
│   └── logging/            # Audit logging
├── tests/                  # Test suite
├── config/                 # Policy and provider configs
├── services/               # External service wrappers
├── docker-compose.yml      # Docker Compose setup
└── Dockerfile              # Docker image
```

## 🔌 Integrations

### LLM-Guard (ProtectAI)

Used for:
- Prompt injection detection
- Toxicity scanning
- BanCode, BanCompetitors, Regex scanners

### Microsoft Presidio

Used for:
- PII/PHI detection
- Text anonymization

Deployed as Python microservice via Docker.

## 🛠️ Development

### Prerequisites

```bash
npm install
```

### Development Mode

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## 📝 Environment Variables

See `.env.example` for all available environment variables.

Key variables:
- `PORT`: Server port (default: 3000)
- `DATABASE_URL`: PostgreSQL connection string (required)
- `OPENAI_API_KEY`: OpenAI API key
- `ANTHROPIC_API_KEY`: Anthropic API key
- `PRESIDIO_SERVICE_URL`: Presidio service URL
- `LLM_GUARD_SERVICE_URL`: LLM-Guard service URL
- `ENCRYPTION_KEY`: 32+ character encryption key
- `JWT_SECRET`: JWT secret for authentication

## 🚨 Security Best Practices

1. **Never commit `.env` files** - Use `.env.example` as template
2. **Rotate encryption keys** regularly
3. **Use strong encryption keys** (32+ characters)
4. **Enable rate limiting** in production
5. **Monitor audit logs** regularly
6. **Keep dependencies updated**
7. **Use HTTPS** in production
8. **Restrict CORS** origins in production

## 📤 Publish to GitHub

```bash
# From project root (ensure .env is not committed)
git init
git add .
git commit -m "Initial commit: SentinelLayer AI firewall"
git branch -M main
git remote add origin https://github.com/EGJJR/AI-FIREWALL.git
git push -u origin main
```

Create the repository on GitHub first (empty, no README), then run the commands above. Do not commit `.env`—only `.env.example` is tracked.

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit a pull request

## 📧 Support

For issues and questions, please open an issue on GitHub.

## 🙏 Acknowledgments

- [LLM-Guard](https://github.com/protectai/llm-guard) by ProtectAI
- [Microsoft Presidio](https://github.com/microsoft/presidio)
- Inspired by Salesforce's R2D2 redaction system

