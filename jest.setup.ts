// Jest setup file to configure test environment
// Set test environment variables before tests run

process.env.NODE_ENV = 'test';
process.env.DATABASE_TYPE = 'postgres';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/sentinel_layer_test';
process.env.REQUIRE_AUTH = 'false';
process.env.PRESIDIO_SERVICE_URL = process.env.PRESIDIO_SERVICE_URL || 'http://localhost:5000';
process.env.LLM_GUARD_SERVICE_URL = process.env.LLM_GUARD_SERVICE_URL || 'http://localhost:5001';
process.env.ENCRYPTION_KEY = 'test-encryption-key-32-characters-long';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.OPENAI_API_KEY = 'test-openai-key';
process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';

