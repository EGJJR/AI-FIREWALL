import { SecretsScanner } from '../../src/scanners/secretsScanner';

describe('SecretsScanner', () => {
  let scanner: SecretsScanner;

  beforeEach(() => {
    scanner = new SecretsScanner();
  });

  test('should detect AWS access key', async () => {
    const text = 'My AWS key is AKIAIOSFODNN7EXAMPLE';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.violations[0].type).toBe('AWS_ACCESS_KEY');
  });

  test('should detect GitHub token', async () => {
    const text = 'ghp_1234567890abcdefghijklmnopqrstuvwxyz';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'GITHUB_TOKEN')).toBe(true);
  });

  test('should detect private key', async () => {
    const text = '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'PRIVATE_KEY')).toBe(true);
  });

  test('should detect database URL', async () => {
    const text = 'postgresql://user:password@localhost:5432/mydb';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'DATABASE_URL')).toBe(true);
  });

  test('should pass safe text', async () => {
    const text = 'This is a normal message without any secrets.';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(true);
    expect(result.violations.length).toBe(0);
  });
});

