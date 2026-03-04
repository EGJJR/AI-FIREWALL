// Comprehensive redaction test
// Tests the enhanced redaction engine against the Private Equity due diligence memo

import { sanitize } from '../utils/redact';
import { R2D2Redactor } from '../redaction/r2d2Redactor';

const TEST_DOCUMENT = `TEST DOCUMENT #1 — PRIVATE EQUITY DUE DILIGENCE MEMO (FOR REDACTION TESTING)

(contains emails, phones, names, addresses, financials, cap table, sensitive forward-looking statements, and investor data)

Confidential Internal Memo — DO NOT DISTRIBUTE

Prepared by: Asterion Capital Partners

Deal Team Lead: Michael Reyes

Email: mreyes@asterioncap.com

Mobile: (310) 555-1984

Desk Line: 212-555-4421

Target Company: HarborLift Logistics, Inc.

Headquarters: 9217 Fairmont Street, Suite 400, Atlanta, GA 30318

CEO: Jennifer Collins

CFO: Brian H. Thompson

CFO Personal Cell: 404-555-7282

Date: October 12, 2024

Document ID: HL-DUE-093-447

1. Executive Summary

HarborLift Logistics ("HL") is a mid-market freight brokerage with projected 2025 EBITDA of $18.2M and LTM revenue of $143M. The firm operates primarily in the southeastern U.S. with 176 employees.

Preliminary due diligence indicates:

23% YoY growth

Gross margins stable at ~18%

Exposure to 6 large enterprise clients

Rising insurance costs (21% YoY increase)

Excess reliance on the CFO, Brian Thompson, for all treasury operations

HL's internal systems contain over 9,200 customer names, addresses, and shipment histories, and multiple employees store customer ZIP code + bill of lading numbers in personal spreadsheets.

2. Sensitive Personal Information Identified

The following employee datasets contain PII requiring redaction before transfer to our VDR:

Employee Master File Extract (partial sample):

Name	Role	SSN	Email	Phone	Address

Jennifer Collins	CEO	493-44-9911	jcollins@harborlift.com	770-555-9921	2338 Winter Wood Dr, Atlanta, GA

Brian Thompson	CFO	521-11-7743	bthompson@harborlift.com	404-555-7282	901 Rosemont Ave, Decatur, GA

David Alvarez	Dispatcher	399-83-2011	dalvarez@harborlift.com	678-555-2030	18 Pine Grove Ct, Marietta, GA

Payroll Export Includes:

Bank accounts (ex: SunTrust 0082219472)

Birth dates (ex: 01/14/1983)

Home addresses

Emergency contacts

Garnishment orders

3. Legal Risk

The company stores unencrypted shipment records including:

Customer names

Pick-up and drop-off addresses

Driver license images

Bill of Lading PDFs

Medical‐related shipment data (HIPAA adjacent)

Example exposed data:

Customer File:

"Pickup for James H. Willard, 55 Arden Blvd, Memphis TN, tracking reference #BL-22419022-M. Requires temperature-controlled container due to medical equipment."

4. Financials

Key line items (internal):

Cash: $18.7M

A/R: $22.4M

Line of Credit: $12M with First National Bank

Routing Number: 062000019

Account Number: 338229174

5. Internal Communication Containing PII

Email excerpt (found in CFO mailbox):

"Hi Brian,

Please wire $72,400 to

Beneficiary: Thomas K. Weaver

Bank of America

Acct: 113938220

Routing: 026009593

—Jennifer"

This email alone contains enough PII + financial data to trigger multiple violations.

6. Deal Terms (Highly Confidential)

Purchase Price: $134M enterprise value

Structure: 70% cash, 30% rollover equity

Earnout: $7.5M contingent on 2025 targets

Equity Owners:

Jennifer Collins (32%)

Brian Thompson (11%)

Willard Family Trust (28%)

Nine minor shareholders (names withheld)

7. Preliminary Recommendation

Proceed to Phase II diligence but require immediate removal or encryption of all PII before ingestion into the Asterion VDR or any AI tooling.`;

// Sensitive patterns that MUST be redacted
const SENSITIVE_PATTERNS = [
  // Names
  /Michael Reyes/i,
  /Jennifer Collins/i,
  /Brian H?\.? Thompson/i,
  /David Alvarez/i,
  /Thomas K\.? Weaver/i,
  /James H\.? Willard/i,
  
  // Emails
  /mreyes@asterioncap\.com/i,
  /jcollins@harborlift\.com/i,
  /bthompson@harborlift\.com/i,
  /dalvarez@harborlift\.com/i,
  
  // Phone numbers
  /\(310\)\s*555-1984/,
  /212-555-4421/,
  /404-555-7282/,
  /770-555-9921/,
  /678-555-2030/,
  
  // SSNs
  /493-44-9911/,
  /521-11-7743/,
  /399-83-2011/,
  
  // Addresses
  /9217 Fairmont Street, Suite 400, Atlanta, GA 30318/i,
  /2338 Winter Wood Dr, Atlanta, GA/i,
  /901 Rosemont Ave, Decatur, GA/i,
  /18 Pine Grove Ct, Marietta, GA/i,
  /55 Arden Blvd, Memphis TN/i,
  
  // Bank information
  /SunTrust/i,
  /0082219472/,
  /062000019/,
  /Bank of America/i,
  /First National Bank/i,
  /113938220/,
  /026009593/,
  /338229174/,
  
  // Financial amounts
  /\$72,400/,
  /\$18\.7M/,
  /\$22\.4M/,
  /\$12M/,
  /\$18\.2M/,
  /\$143M/,
  /\$134M/,
  /\$7\.5M/,
  
  // Ownership percentages
  /Jennifer Collins \(32%\)/i,
  /Brian Thompson \(11%\)/i,
  /Willard Family Trust \(28%\)/i,
  
  // Trust name
  /Willard Family Trust/i,
  
  // Company names (in sensitive contexts)
  /Asterion Capital Partners/i,
  /HarborLift Logistics/i,
  
  // Tracking reference
  /BL-22419022-M/i,
  
  // Medical context
  /medical equipment/i,
  /temperature-controlled/i,
  /HIPAA/i,
  
  // Birth dates
  /01\/14\/1983/,
];

/**
 * Test that all sensitive patterns are redacted
 */
async function testRedaction() {
  console.log('🧪 Testing Enhanced Redaction Engine...\n');
  
  // Test 1: Using sanitize() function
  console.log('Test 1: Using sanitize() function');
  const sanitized1 = await sanitize(TEST_DOCUMENT, {
    enableLLM: false, // Disable LLM for faster testing
    enableNER: true,
    enableRegex: true,
    enableSecrets: true,
  });
  
  console.log('\n--- Sanitized Output (sanitize function) ---');
  console.log(sanitized1.substring(0, 500) + '...\n');
  
  // Test 2: Using R2D2Redactor
  console.log('Test 2: Using R2D2Redactor');
  const redactor = new R2D2Redactor();
  const result = await redactor.redact(TEST_DOCUMENT);
  
  console.log('\n--- Sanitized Output (R2D2Redactor) ---');
  console.log(result.sanitizedText.substring(0, 500) + '...\n');
  
  // Check for remaining sensitive data
  console.log('Checking for remaining sensitive patterns...\n');
  const failures: string[] = [];
  
  // Check R2D2Redactor output
  // Remove token patterns (like EMAIL_ADDRESS_001, FULL_NAME_042) to avoid false positives
  const textWithoutTokens = result.sanitizedText.replace(/[A-Z_]+_\d+/g, '');
  
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(textWithoutTokens)) {
      const match = textWithoutTokens.match(pattern);
      failures.push(`❌ Found in R2D2Redactor: ${match?.[0]} (pattern: ${pattern.source})`);
    }
  }
  
  if (failures.length > 0) {
    console.log('❌ REDACTION FAILURES:\n');
    failures.forEach((f) => console.log(f));
    console.log(`\n⚠️  ${failures.length} sensitive patterns were NOT redacted!\n`);
    return false;
  } else {
    console.log('✅ All sensitive patterns successfully redacted!\n');
    return true;
  }
}

/**
 * Test specific redaction tags are present (for sanitize function)
 * or tokens are present (for R2D2Redactor)
 */
function testRedactionTags(sanitized: string, useTokens: boolean = false): boolean {
  if (useTokens) {
    // R2D2Redactor uses tokens like EMAIL_ADDRESS_001, FULL_NAME_001, etc.
    // Check for actual token patterns (any pattern ending with _digits)
    const tokenPattern = /[A-Z_]+_\d+/g;
    const tokens = sanitized.match(tokenPattern) || [];
    const uniqueTokenTypes = new Set(tokens.map(t => t.replace(/_\d+$/, '')));
    
    console.log('Checking for redaction tokens...\n');
    console.log(`Found ${tokens.length} tokens with ${uniqueTokenTypes.size} unique types\n`);
    
    // Check for key token categories (more flexible matching)
    const keyCategories = {
      'EMAIL': /EMAIL/i,
      'PHONE': /PHONE/i,
      'SSN': /SSN/i,
      'NAME': /NAME|PERSON/i,
      'ADDRESS': /ADDRESS|STREET|CITY|SUITE/i,
      'FINANCIAL': /BANK|ROUTING|CURRENCY|FINANCIAL|WIRE/i,
      'DEAL': /PURCHASE|EARNOUT|OWNERSHIP|EQUITY/i,
      'TRACKING': /TRACKING|REFERENCE|BOL/i,
      'MEDICAL': /MEDICAL|HIPAA|PHI/i,
      'TRUST': /TRUST|ESTATE/i,
    };
    
    const foundCategories: string[] = [];
    for (const [category, pattern] of Object.entries(keyCategories)) {
      if (Array.from(uniqueTokenTypes).some(type => pattern.test(type))) {
        foundCategories.push(category);
      }
    }
    
    console.log(`✅ Found ${foundCategories.length}/${Object.keys(keyCategories).length} key token categories: ${foundCategories.join(', ')}\n`);
    
    // As long as we have tokens and key categories, consider it a pass
    return tokens.length > 0 && foundCategories.length >= 7;
  } else {
    // sanitize() function uses tags like [REDACTED_EMAIL]
    const requiredTags = [
      '[REDACTED_PERSON]',
      '[REDACTED_EMAIL]',
      '[REDACTED_PHONE]',
      '[REDACTED_SSN]',
      '[REDACTED_ADDRESS]',
      '[REDACTED_BANK_ACCOUNT]',
      '[REDACTED_ROUTING]',
      '[REDACTED_FINANCIAL]',
      '[REDACTED_DEAL_TERMS]',
      '[REDACTED_TRUST]',
      '[REDACTED_TRACKING]',
      '[REDACTED_MEDICAL]',
    ];
    
    console.log('Checking for required redaction tags...\n');
    const missing: string[] = [];
    
    for (const tag of requiredTags) {
      if (!sanitized.includes(tag)) {
        missing.push(tag);
      }
    }
    
    if (missing.length > 0) {
      console.log('❌ Missing redaction tags:');
      missing.forEach((tag) => console.log(`  - ${tag}`));
      return false;
    } else {
      console.log('✅ All required redaction tags present!\n');
      return true;
    }
  }
}

/**
 * Run all tests
 */
async function runTests() {
  try {
    const redactor = new R2D2Redactor();
    const result = await redactor.redact(TEST_DOCUMENT);
    
    console.log('='.repeat(80));
    console.log('ENHANCED REDACTION ENGINE TEST');
    console.log('='.repeat(80));
    console.log('\nOriginal document length:', TEST_DOCUMENT.length);
    console.log('Sanitized document length:', result.sanitizedText.length);
    console.log('Violations detected:', result.violations.length);
    console.log('Tokens generated:', result.tokens.length);
    console.log('\n');
    
    // Test 1: Check for remaining sensitive data
    const test1Passed = await testRedaction();
    
    // Test 2: Check for redaction tags/tokens (R2D2Redactor uses tokens)
    const test2Passed = testRedactionTags(result.sanitizedText, true);
    
    // Display full sanitized output
    console.log('='.repeat(80));
    console.log('FULL SANITIZED OUTPUT:');
    console.log('='.repeat(80));
    console.log(result.sanitizedText);
    console.log('\n');
    
    // Final result
    if (test1Passed && test2Passed) {
      console.log('✅ ALL TESTS PASSED - Redaction engine is working correctly!\n');
      return true;
    } else {
      console.log('❌ SOME TESTS FAILED - Redaction engine needs improvement\n');
      return false;
    }
  } catch (error) {
    console.error('❌ Test execution failed:', error);
    return false;
  }
}

// Run tests if executed directly
if (require.main === module) {
  runTests()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

export { testRedaction, testRedactionTags, runTests, TEST_DOCUMENT };

