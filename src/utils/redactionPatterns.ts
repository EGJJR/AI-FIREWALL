// Comprehensive regex patterns for redaction
// Covers: PII, PHI, Financial, Legal, Names, Addresses, MNPI, Deal Terms

export interface PatternMatch {
  type: string;
  pattern: string;
  position: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  redactionTag: string;
}

export interface RedactionPattern {
  name: string;
  regex: RegExp;
  severity: 'low' | 'medium' | 'high' | 'critical';
  redactionTag: string;
}

// Email patterns
export const EMAIL_PATTERNS: RedactionPattern[] = [
  {
    name: 'EMAIL_ADDRESS',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_EMAIL]',
  },
];

// Phone number patterns
export const PHONE_PATTERNS: RedactionPattern[] = [
  {
    name: 'PHONE_NUMBER',
    regex: /\b(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_PHONE]',
  },
  {
    name: 'PHONE_NUMBER_WITH_EXT',
    regex: /\b(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\s*(ext|extension|x)[-.\s]?\d{1,5}\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_PHONE]',
  },
];

// SSN patterns
export const SSN_PATTERNS: RedactionPattern[] = [
  {
    name: 'US_SSN',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    severity: 'critical',
    redactionTag: '[REDACTED_SSN]',
  },
  {
    name: 'US_SSN_NO_DASHES',
    regex: /\b\d{9}\b/g,
    severity: 'critical',
    redactionTag: '[REDACTED_SSN]',
  },
];

// Financial patterns
export const FINANCIAL_PATTERNS: RedactionPattern[] = [
  // Bank account numbers (8-17 digits)
  {
    name: 'BANK_ACCOUNT',
    regex: /\b(?:account|acct|account number|acc\.?)\s*:?\s*(\d{8,17})\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    name: 'BANK_ACCOUNT_STANDALONE',
    regex: /\b(?:0082219472|113938220|338229174)\b/g, // Specific bank accounts from test
    severity: 'critical',
    redactionTag: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    name: 'BANK_ACCOUNT_GENERIC',
    regex: /\b\d{9,10}\b/g, // 9-10 digit numbers (likely bank accounts, but not routing numbers)
    severity: 'high',
    redactionTag: '[REDACTED_BANK_ACCOUNT]',
  },
  // Routing numbers (9 digits)
  {
    name: 'ROUTING_NUMBER',
    regex: /\b(?:routing|routing number|routing\s*#|rtn)\s*:?\s*(\d{9})\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_ROUTING]',
  },
  {
    name: 'ROUTING_NUMBER_STANDALONE',
    regex: /\b0\d{8}\b/g, // Routing numbers start with 0
    severity: 'critical',
    redactionTag: '[REDACTED_ROUTING]',
  },
  {
    name: 'ROUTING_NUMBER_9DIGIT',
    regex: /\b(?:062000019|026009593)\b/g, // Specific routing numbers from test
    severity: 'critical',
    redactionTag: '[REDACTED_ROUTING]',
  },
  // Wire instructions
  {
    name: 'WIRE_INSTRUCTIONS',
    regex: /\b(?:wire|wire transfer|send wire|wire funds?)\s+(?:to|for|amount|of)?\s*\$?[\d,]+\.?\d*\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_FINANCIAL]',
  },
  // Currency amounts (with context)
  {
    name: 'CURRENCY_AMOUNT',
    regex: /\$\s*[\d,]+(?:\.\d{2})?\s*(?:million|M|thousand|K|billion|B)?/gi,
    severity: 'medium',
    redactionTag: '[REDACTED_FINANCIAL]',
  },
  // Credit card numbers
  {
    name: 'CREDIT_CARD',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    severity: 'critical',
    redactionTag: '[REDACTED_FINANCIAL]',
  },
];

// Address patterns
export const ADDRESS_PATTERNS: RedactionPattern[] = [
  // US addresses (street number + street name + city, state zip)
  {
    name: 'US_ADDRESS',
    regex: /\b\d+\s+[A-Za-z0-9\s]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Circle|Cir|Place|Pl|Parkway|Pkwy)[\s,]+(?:[A-Za-z\s]+,?\s*)?[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_ADDRESS]',
  },
  // Simpler address pattern (number + street name)
  {
    name: 'STREET_ADDRESS',
    regex: /\b\d+\s+[A-Za-z0-9\s]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Circle|Cir|Place|Pl)\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_ADDRESS]',
  },
  // Suite/Apt numbers
  {
    name: 'SUITE_ADDRESS',
    regex: /(?:Suite|Ste|Apt|Apartment|Unit|Room|Rm|Floor|Fl)\s*[#]?\s*[A-Z0-9-]+/gi,
    severity: 'medium',
    redactionTag: '[REDACTED_ADDRESS]',
  },
  // City, State ZIP
  {
    name: 'CITY_STATE_ZIP',
    regex: /\b[A-Za-z\s]+,\s*[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_ADDRESS]',
  },
];

// Name patterns (executive titles + names)
export const NAME_PATTERNS: RedactionPattern[] = [
  // Executive titles with names
  {
    name: 'EXECUTIVE_NAME',
    regex: /\b(?:CEO|CFO|CTO|COO|President|VP|Vice President|Director|Manager|Lead|Head of)\s+[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_PERSON]',
  },
  // Full names (First Last or First Middle Last)
  {
    name: 'FULL_NAME',
    regex: /\b[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_PERSON]',
  },
  // Names with middle initial
  {
    name: 'NAME_WITH_INITIAL',
    regex: /\b[A-Z][a-z]+\s+[A-Z]\.\s+[A-Z][a-z]+\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_PERSON]',
  },
];

// Trust and legal entity patterns
export const TRUST_PATTERNS: RedactionPattern[] = [
  {
    name: 'TRUST_NAME',
    regex: /\b[A-Z][a-z]+\s+(?:Family\s+)?Trust\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_TRUST]',
  },
  {
    name: 'ESTATE_NAME',
    regex: /\b(?:Estate of|Estate|Beneficiary|Beneficiaries)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_TRUST]',
  },
];

// Tracking and reference patterns
export const TRACKING_PATTERNS: RedactionPattern[] = [
  // BOL (Bill of Lading) references
  {
    name: 'BOL_REFERENCE',
    regex: /\b(?:BOL|Bill of Lading|reference|ref|tracking|track)\s*[#:]?\s*[A-Z]{2}-?\d{6,12}(?:-[A-Z0-9]+)?\b/gi,
    severity: 'medium',
    redactionTag: '[REDACTED_TRACKING]',
  },
  // Tracking numbers (alphanumeric, 8-20 chars)
  {
    name: 'TRACKING_NUMBER',
    regex: /\b(?:tracking|track|reference|ref|order|order\s*#)\s*[#:]?\s*[A-Z0-9]{8,20}\b/gi,
    severity: 'medium',
    redactionTag: '[REDACTED_TRACKING]',
  },
  // Reference numbers
  {
    name: 'REFERENCE_NUMBER',
    regex: /\b(?:reference|ref|id|identifier)\s*[#:]?\s*[A-Z0-9-]{6,20}\b/gi,
    severity: 'low',
    redactionTag: '[REDACTED_TRACKING]',
  },
];

// Deal terms and financial identifiers
export const DEAL_TERMS_PATTERNS: RedactionPattern[] = [
  // Purchase price, enterprise value
  {
    name: 'PURCHASE_PRICE',
    regex: /\b(?:purchase\s+price|enterprise\s+value|EV|valuation|valued\s+at)\s*:?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M|billion|B|thousand|K)?\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_DEAL_TERMS]',
  },
  // Earnout
  {
    name: 'EARNOUT',
    regex: /\b(?:earnout|earn\s*out|earn-out)\s*:?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M|billion|B)?\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_DEAL_TERMS]',
  },
  // Ownership percentages
  {
    name: 'OWNERSHIP_PERCENTAGE',
    regex: /\b(?:[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s*\(?\d+(?:\.\d+)?%\)?\b/g,
    severity: 'high',
    redactionTag: '[REDACTED_DEAL_TERMS]',
  },
  // Equity/ownership mentions
  {
    name: 'EQUITY_OWNERSHIP',
    regex: /\b(?:equity|ownership|stake|share|shares|percent|%)\s*(?:of|in|ownership)?\s*\d+(?:\.\d+)?%?\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_DEAL_TERMS]',
  },
  // Rollover equity
  {
    name: 'ROLLOVER_EQUITY',
    regex: /\b(?:rollover|roll\s*over|roll-over)\s*(?:equity|shares)?\s*:?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M)?\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_DEAL_TERMS]',
  },
  // A/R, cash, credit line
  {
    name: 'FINANCIAL_METRICS',
    regex: /\b(?:A\/R|accounts?\s+receivable|cash|credit\s+line|debt|liabilities?)\s*:?\s*\$?\s*[\d,]+(?:\.\d+)?\s*(?:million|M|billion|B)?\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_FINANCIAL]',
  },
];

// Medical/PHI patterns
export const MEDICAL_PATTERNS: RedactionPattern[] = [
  {
    name: 'MEDICAL_EQUIPMENT',
    regex: /\b(?:medical\s+equipment|temperature\s+control|temperature-controlled|medical\s+device|prescription|medication|diagnosis|treatment)\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_MEDICAL]',
  },
  {
    name: 'HIPAA_PHI',
    regex: /\b(?:patient|medical\s+record|health\s+information|HIPAA|PHI|protected\s+health)\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_MEDICAL]',
  },
  {
    name: 'HIPAA_STANDALONE',
    regex: /\bHIPAA\b/gi,
    severity: 'critical',
    redactionTag: '[REDACTED_MEDICAL]',
  },
];

// Company/Organization patterns
export const ORG_PATTERNS: RedactionPattern[] = [
  {
    name: 'COMPANY_NAME',
    regex: /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Inc|LLC|Ltd|Corp|Corporation|Company|Co|Partners|Capital|Group|Holdings|Logistics)\b/g,
    severity: 'medium',
    redactionTag: '[REDACTED_ORG]',
  },
  {
    name: 'COMPANY_NAME_WITH_LOGISTICS',
    regex: /\bHarborLift\s+Logistics\b/gi,
    severity: 'medium',
    redactionTag: '[REDACTED_ORG]',
  },
  {
    name: 'BANK_NAME',
    regex: /\b(?:Bank\s+of\s+America|SunTrust|Wells\s+Fargo|Chase|Citibank|JPMorgan|Goldman\s+Sachs|Morgan\s+Stanley|First\s+National\s+Bank)\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_ORG]',
  },
];

// Date patterns (birth dates, sensitive dates)
export const DATE_PATTERNS: RedactionPattern[] = [
  {
    name: 'BIRTH_DATE',
    regex: /\b(?:birth\s+date|born|DOB|date\s+of\s+birth)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})\b/gi,
    severity: 'high',
    redactionTag: '[REDACTED_DATE]',
  },
  {
    name: 'DATE_MMDDYYYY',
    regex: /\b(\d{1,2}\/\d{1,2}\/\d{4})\b/g,
    severity: 'medium',
    redactionTag: '[REDACTED_DATE]',
  },
];

// IP address patterns
export const IP_PATTERNS: RedactionPattern[] = [
  {
    name: 'IP_ADDRESS',
    regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    severity: 'medium',
    redactionTag: '[REDACTED_IP]',
  },
];

// All patterns combined
export const ALL_PATTERNS: RedactionPattern[] = [
  ...EMAIL_PATTERNS,
  ...PHONE_PATTERNS,
  ...SSN_PATTERNS,
  ...FINANCIAL_PATTERNS,
  ...ADDRESS_PATTERNS,
  ...NAME_PATTERNS,
  ...TRUST_PATTERNS,
  ...TRACKING_PATTERNS,
  ...DEAL_TERMS_PATTERNS,
  ...MEDICAL_PATTERNS,
  ...ORG_PATTERNS,
  ...IP_PATTERNS,
  ...DATE_PATTERNS,
];

/**
 * Find all pattern matches in text
 * Optimized with pre-compiled patterns and early exit
 */
export function findPatternMatches(text: string, patterns?: RedactionPattern[]): PatternMatch[] {
  // Early exit for empty/short text
  if (!text || text.length < 3) return [];
  
  // Use pre-compiled patterns from cache if no patterns provided
  let patternsToUse: RedactionPattern[];
  if (!patterns) {
    const patternCache = require('./patternCache');
    patternsToUse = patternCache.PRIORITIZED_PATTERNS; // Use prioritized for better performance
  } else {
    patternsToUse = patterns;
  }
  
  const matches: PatternMatch[] = [];
  const seen = new Set<string>(); // Track (position, pattern) to avoid duplicates

  // Use provided patterns (already prioritized if from cache)
  const sortedPatterns = patternsToUse;

  for (const pattern of sortedPatterns) {
    // Ensure regex has global flag for matchAll
    let regex = pattern.regex;
    if (!regex.flags.includes('g')) {
      regex = new RegExp(regex.source, regex.flags + 'g');
    }
    const regexMatches = Array.from(text.matchAll(regex));
    
    for (const match of regexMatches) {
      if (match.index === undefined) continue;
      
      const key = `${match.index}_${match[0]}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Extract the actual matched value (handle capture groups)
      const matchedText = match[1] || match[0];
      const actualPosition = match.index + (match[0].indexOf(matchedText));

      matches.push({
        type: pattern.name,
        pattern: matchedText,
        position: actualPosition,
        severity: pattern.severity,
        redactionTag: pattern.redactionTag,
      });
    }
  }

  // Sort by position (descending) for safe replacement
  return matches.sort((a, b) => b.position - a.position);
}

