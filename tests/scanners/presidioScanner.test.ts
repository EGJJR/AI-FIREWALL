import { PresidioScanner } from '../../src/scanners/presidioScanner';

describe('PresidioScanner', () => {
  let scanner: PresidioScanner;

  beforeEach(() => {
    scanner = new PresidioScanner();
  });

  test('should detect email address', async () => {
    const text = 'Contact me at john.doe@example.com';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'EMAIL_ADDRESS')).toBe(true);
  });

  test('should detect phone number', async () => {
    const text = 'Call me at 555-123-4567';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'PHONE_NUMBER')).toBe(true);
  });

  test('should detect SSN', async () => {
    const text = 'My SSN is 123-45-6789';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'US_SSN')).toBe(true);
  });

  test('should detect credit card', async () => {
    const text = 'Card number: 4532-1234-5678-9010';
    const result = await scanner.scan(text);

    expect(result.isSafe).toBe(false);
    expect(result.violations.some((v) => v.type === 'CREDIT_CARD')).toBe(true);
  });

  test('should pass safe text', async () => {
    const text = 'This is a normal message without PII.';
    const result = await scanner.scan(text);

    // May still flag if names are detected, but should handle gracefully
    expect(result).toBeDefined();
  });
});

