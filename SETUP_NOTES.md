# Setup Notes

## Installation Status

✅ **Dependencies installed** - All npm packages installed successfully
✅ **TypeScript compilation** - Project builds without errors
✅ **Environment configured** - `.env` file created from `.env.example`

## Known Issues

### SQLite (better-sqlite3) Build

The `better-sqlite3` package requires native compilation and may fail on Node.js v23.1.0 due to compatibility issues.

**Solutions:**

1. **Use PostgreSQL (Recommended for production):**
   ```bash
   # In .env file:
   DATABASE_TYPE=postgres
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sentinel_layer
   ```

2. **Use Node.js 20 LTS:**
   ```bash
   nvm install 20
   nvm use 20
   npm install
   ```

3. **Build SQLite separately:**
   ```bash
   cd node_modules/better-sqlite3
   npm run build-release
   ```

## Next Steps

1. **Configure API Keys:**
   Edit `.env` and set:
   - `OPENAI_API_KEY` (if using OpenAI)
   - `ANTHROPIC_API_KEY` (if using Anthropic)
   - `ENCRYPTION_KEY` (32+ characters)
   - `JWT_SECRET`

2. **Start Services:**

   **Option A: Docker Compose (Recommended)**
   ```bash
   docker-compose up -d
   ```

   **Option B: Local Development**
   ```bash
   # Start Presidio (if not using Docker)
   docker run -d -p 5000:5000 mcr.microsoft.com/presidio-analyzer:latest
   
   # Start the API
   npm run dev
   ```

3. **Test the API:**
   ```bash
   # Health check
   curl http://localhost:3000/health
   
   # Or use the example script
   ./examples/curl-examples.sh
   ```

4. **Run Tests:**
   ```bash
   # Note: Some tests may fail if SQLite is not built
   # Use PostgreSQL for full test coverage
   npm test
   ```

## Database Setup

### PostgreSQL (Recommended)

```bash
# Using Docker
docker run -d \
  --name sentinel-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sentinel_layer \
  -p 5432:5432 \
  postgres:15-alpine

# Update .env
DATABASE_TYPE=postgres
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sentinel_layer
```

### SQLite (Development Only)

Requires `better-sqlite3` to be built. See "Known Issues" above.

```bash
# Update .env
DATABASE_TYPE=sqlite
DATABASE_PATH=./data/sentinel.db
```

## Verification

Once everything is set up:

1. **Check health:**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Test moderation:**
   ```bash
   curl -X POST http://localhost:3000/v1/moderate \
     -H "Content-Type: application/json" \
     -d '{"text": "My email is test@example.com", "scanners": {"pii": true}}'
   ```

3. **View logs:**
   ```bash
   curl http://localhost:3000/v1/logs?limit=5
   ```

## Troubleshooting

- **Port 3000 already in use:** Change `PORT` in `.env`
- **Presidio unavailable:** Start Presidio service or use Docker Compose
- **Database errors:** Ensure database is running and credentials are correct
- **API key errors:** Set appropriate API keys in `.env`

