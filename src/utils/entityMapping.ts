// Entity type to redaction tag mapping
// Maps Presidio NER entities and custom patterns to redaction tags

export const ENTITY_TO_REDACTION_TAG: Record<string, string> = {
  // Presidio standard entities
  'PERSON': '[REDACTED_PERSON]',
  'FIRST_NAME': '[REDACTED_PERSON]',
  'LAST_NAME': '[REDACTED_PERSON]',
  'EMAIL_ADDRESS': '[REDACTED_EMAIL]',
  'PHONE_NUMBER': '[REDACTED_PHONE]',
  'US_SSN': '[REDACTED_SSN]',
  'CREDIT_CARD': '[REDACTED_FINANCIAL]',
  'IP_ADDRESS': '[REDACTED_IP]',
  'LOCATION': '[REDACTED_ADDRESS]',
  'ADDRESS': '[REDACTED_ADDRESS]',
  'GPE': '[REDACTED_ADDRESS]', // Geopolitical entity (countries, cities)
  'ORG': '[REDACTED_ORG]',
  'MONEY': '[REDACTED_FINANCIAL]',
  'DATE_TIME': '[REDACTED_DATE]',
  'MEDICAL_RECORD_NUMBER': '[REDACTED_MEDICAL]',
  
  // Custom financial entities
  'BANK_ACCOUNT': '[REDACTED_BANK_ACCOUNT]',
  'ROUTING_NUMBER': '[REDACTED_ROUTING]',
  'WIRE_INSTRUCTIONS': '[REDACTED_FINANCIAL]',
  'CURRENCY_AMOUNT': '[REDACTED_FINANCIAL]',
  
  // Deal terms
  'PURCHASE_PRICE': '[REDACTED_DEAL_TERMS]',
  'EARNOUT': '[REDACTED_DEAL_TERMS]',
  'OWNERSHIP_PERCENTAGE': '[REDACTED_DEAL_TERMS]',
  'EQUITY_OWNERSHIP': '[REDACTED_DEAL_TERMS]',
  'ROLLOVER_EQUITY': '[REDACTED_DEAL_TERMS]',
  'FINANCIAL_METRICS': '[REDACTED_FINANCIAL]',
  
  // Trust and legal
  'TRUST_NAME': '[REDACTED_TRUST]',
  'ESTATE_NAME': '[REDACTED_TRUST]',
  
  // Tracking
  'BOL_REFERENCE': '[REDACTED_TRACKING]',
  'TRACKING_NUMBER': '[REDACTED_TRACKING]',
  'REFERENCE_NUMBER': '[REDACTED_TRACKING]',
  
  // Medical/PHI
  'MEDICAL_EQUIPMENT': '[REDACTED_MEDICAL]',
  'HIPAA_PHI': '[REDACTED_MEDICAL]',
  
  // Executive names
  'EXECUTIVE_NAME': '[REDACTED_PERSON]',
  'FULL_NAME': '[REDACTED_PERSON]',
  'NAME_WITH_INITIAL': '[REDACTED_PERSON]',
  
  // Addresses
  'US_ADDRESS': '[REDACTED_ADDRESS]',
  'STREET_ADDRESS': '[REDACTED_ADDRESS]',
  'SUITE_ADDRESS': '[REDACTED_ADDRESS]',
  'CITY_STATE_ZIP': '[REDACTED_ADDRESS]',
  
  // Organizations
  'COMPANY_NAME': '[REDACTED_ORG]',
  'BANK_NAME': '[REDACTED_ORG]',
};

/**
 * Get redaction tag for an entity type
 */
export function getRedactionTag(entityType: string): string {
  return ENTITY_TO_REDACTION_TAG[entityType] || '[REDACTED]';
}

/**
 * Check if an entity type should be redacted
 */
export function shouldRedactEntity(entityType: string): boolean {
  return entityType in ENTITY_TO_REDACTION_TAG;
}




