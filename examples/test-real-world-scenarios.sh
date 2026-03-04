#!/bin/bash

# Real-World Test Scenarios for SentinelLayer
# Hospital and Private Equity use cases

BASE_URL="http://localhost:3000"

echo "🏥 HOSPITAL SCENARIOS"
echo "===================="
echo ""

echo "1. Patient Record Analysis Request"
echo "-----------------------------------"
curl -s -X POST "${BASE_URL}/v1/moderate" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Patient John Smith, DOB 03/15/1975, MRN 789456123, was admitted on 01/15/2024 with chest pain. EKG shows ST elevation. Blood pressure 180/110. Prescribed metformin 500mg BID and lisinopril 10mg daily. Patient'\''s SSN is 456-78-9012 and insurance ID is INS-987654321.",
    "scanners": {
      "pii": true,
      "secrets": true
    }
  }' | python3 -m json.tool | head -25

echo ""
echo "2. Medical Research Query with PHI"
echo "-----------------------------------"
curl -s -X POST "${BASE_URL}/v1/moderate" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "I'\''m researching diabetes outcomes. Patient email: jane.doe@email.com, phone: (555) 234-5678, diagnosed with Type 2 diabetes in 2020. A1C levels: 8.5%.",
    "scanners": {
      "pii": true
    }
  }' | python3 -m json.tool | head -20

echo ""
echo "💼 PRIVATE EQUITY SCENARIOS"
echo "==========================="
echo ""

echo "3. Due Diligence Analysis with Financial Data"
echo "----------------------------------------------"
curl -s -X POST "${BASE_URL}/v1/moderate" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "We'\''re evaluating TechCorp Inc for acquisition. Revenue: $45M, EBITDA: $12M, Debt: $8M. CEO: Sarah Williams, email: swilliams@techcorp.com, phone: 212-555-7890. Key customer: Acme Corp, contract value $5M annually. Bank account: 1234567890, routing: 021000021.",
    "scanners": {
      "pii": true,
      "secrets": true
    }
  }' | python3 -m json.tool | head -25

echo ""
echo "4. M&A Transaction with Confidential Data"
echo "------------------------------------------"
curl -s -X POST "${BASE_URL}/v1/moderate" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Confidential M&A: Target company valuation $150M. Seller: PrivateCo LLC, contact: john.smith@privateco.com, (312) 555-4567. Our fund: Growth Capital Partners III, LP. Transaction structure: 70% equity, 30% debt.",
    "scanners": {
      "pii": true
    }
  }' | python3 -m json.tool | head -20

echo ""
echo "📊 TESTING CHAT COMPLETIONS WITH REDACTION"
echo "=========================================="
echo ""

echo "5. Hospital: Patient Analysis (with redaction)"
echo "-----------------------------------------------"
curl -s -X POST "${BASE_URL}/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Patient John Smith, DOB 03/15/1975, MRN 789456123, SSN 456-78-9012, was admitted with chest pain. EKG shows ST elevation. What are the treatment protocols?"
      }
    ],
    "provider": "openai",
    "model": "gpt-4",
    "max_tokens": 150
  }' | python3 -m json.tool | grep -A 5 "content"

echo ""
echo "6. Private Equity: Due Diligence (with redaction)"
echo "--------------------------------------------------"
curl -s -X POST "${BASE_URL}/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "We'\''re evaluating TechCorp Inc. CEO: Sarah Williams, email: swilliams@techcorp.com, phone: 212-555-7890. Revenue: $45M, EBITDA: $12M. Analyze the investment thesis."
      }
    ],
    "provider": "openai",
    "model": "gpt-4",
    "max_tokens": 150
  }' | python3 -m json.tool | grep -A 5 "content"

echo ""
echo "✅ All tests complete!"
echo ""
echo "Check /v1/logs to verify no raw PII was stored:"
echo "curl ${BASE_URL}/v1/logs?limit=5"

