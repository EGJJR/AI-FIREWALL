# SentinelLayer API Integration Guide

## Overview

SentinelLayer is a security middleware API that sits between your applications and LLM providers. It automatically detects, redacts, and protects sensitive information before it reaches AI models.

## Base URL

```
Production: https://your-sentinel-layer-instance.com
Development: http://localhost:3000
```

## Authentication

Currently, SentinelLayer runs in development mode with CORS enabled. For production:

1. Set up API key authentication
2. Configure allowed origins in `.env`:
   ```
   ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
   ```

## Use Cases

### 1. Chat Completions (LLM Interactions)

**Endpoint:** `POST /v1/chat/completions`

Use this for any LLM chat interactions where you need PII protection.

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Patient John Doe, SSN 123-45-6789..."}],
    "provider": "openai",
    "model": "gpt-4"
  }'
```

**Use Cases:**
- Customer support chatbots
- Medical consultation assistants
- Legal document analysis
- Financial advisory bots
- HR assistance tools

### 2. Content Analysis (Pre-Processing)

**Endpoint:** `POST /v1/analyze`

Analyze any text content before processing, storing, or sending to LLMs.

```bash
curl -X POST http://localhost:3000/v1/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Email from customer: john@example.com, phone 555-1234...",
    "contentType": "email",
    "scanOptions": {
      "pii": true,
      "secrets": true,
      "redact": true
    }
  }'
```

**Use Cases:**
- Email scanning before AI processing
- Document analysis before indexing
- Log file scanning
- User-generated content moderation
- API request validation
- Database content auditing

### 3. Batch Processing

**Endpoint:** `POST /v1/batch/analyze`

Process multiple items at once for efficiency.

```bash
curl -X POST http://localhost:3000/v1/batch/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"id": "doc1", "text": "Document 1 content..."},
      {"id": "doc2", "text": "Document 2 content..."}
    ],
    "options": {
      "pii": true,
      "redact": true
    }
  }'
```

**Use Cases:**
- Bulk document processing
- Database migration scanning
- Log file batch analysis
- Email archive scanning
- Content migration auditing

### 4. API Proxy Mode

**Endpoint:** `POST /v1/proxy/chat/completions`

Drop-in replacement for OpenAI/Anthropic APIs. Just change the base URL.

```bash
# Instead of: https://api.openai.com/v1/chat/completions
# Use: http://localhost:3000/v1/proxy/chat/completions

curl -X POST http://localhost:3000/v1/proxy/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_OPENAI_KEY" \
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "..."}]
  }'
```

**Use Cases:**
- Existing OpenAI/Anthropic integrations
- LangChain applications
- AutoGPT agents
- Any application using OpenAI SDK

### 5. Moderation

**Endpoint:** `POST /v1/moderate`

Quick content moderation check.

```bash
curl -X POST http://localhost:3000/v1/moderate \
  -H "Content-Type: application/json" \
  -d '{
    "text": "User input to check...",
    "scanners": {
      "pii": true,
      "secrets": true,
      "promptInjection": true
    }
  }'
```

## Integration Examples

### LangChain Integration

```python
from langchain.llms import OpenAI
from langchain.chat_models import ChatOpenAI
import requests

# Wrap OpenAI calls through SentinelLayer
class SentinelLayerLLM:
    def __init__(self, sentinel_url="http://localhost:3000"):
        self.sentinel_url = sentinel_url
        self.base_url = f"{sentinel_url}/v1/proxy"
    
    def call(self, messages):
        response = requests.post(
            f"{self.base_url}/chat/completions",
            json={
                "model": "gpt-4",
                "messages": messages
            },
            headers={"Content-Type": "application/json"}
        )
        return response.json()

# Use in LangChain
llm = SentinelLayerLLM()
result = llm.call([{"role": "user", "content": "..."}])
```

### AutoGPT/Agent Integration

```python
# In your agent's LLM configuration
OPENAI_API_BASE = "http://localhost:3000/v1/proxy"
OPENAI_API_KEY = "your-key"  # Still needed for authentication

# Agent will automatically use SentinelLayer for all LLM calls
```

### Email Processing Pipeline

```python
import requests

def process_email(email_content):
    # Step 1: Analyze email for PII
    analysis = requests.post(
        "http://localhost:3000/v1/analyze",
        json={
            "text": email_content,
            "contentType": "email",
            "scanOptions": {
                "pii": True,
                "redact": True
            }
        }
    ).json()
    
    if not analysis["isSafe"]:
        # Handle unsafe content
        return {
            "status": "blocked",
            "violations": analysis["results"]
        }
    
    # Step 2: Process with LLM using redacted content
    if analysis.get("redacted"):
        llm_response = requests.post(
            "http://localhost:3000/v1/chat/completions",
            json={
                "messages": [{
                    "role": "user",
                    "content": analysis["redacted"]
                }],
                "provider": "openai"
            }
        ).json()
        
        return {
            "status": "processed",
            "response": llm_response
        }
```

### Document Processing Workflow

```python
def process_documents(documents):
    # Batch analyze all documents
    batch_result = requests.post(
        "http://localhost:3000/v1/batch/analyze",
        json={
            "items": [
                {"id": doc.id, "text": doc.content}
                for doc in documents
            ],
            "options": {
                "pii": True,
                "secrets": True,
                "redact": True
            }
        }
    ).json()
    
    # Process safe documents
    safe_docs = [
        item for item in batch_result["results"]
        if item["isSafe"]
    ]
    
    # Store sanitized versions
    for item in safe_docs:
        if item.get("sanitizedText"):
            store_document(item["id"], item["sanitizedText"])
```

### API Gateway Integration

```nginx
# Nginx configuration
location /api/llm/ {
    proxy_pass http://localhost:3000/v1/proxy/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

### Webhook Integration

```python
from flask import Flask, request
import requests

app = Flask(__name__)

@app.route('/webhook/process', methods=['POST'])
def webhook_handler():
    content = request.json.get('content')
    
    # Analyze through SentinelLayer
    result = requests.post(
        "http://localhost:3000/v1/analyze",
        json={
            "text": content,
            "contentType": "api_request",
            "scanOptions": {
                "pii": True,
                "redact": True
            }
        }
    ).json()
    
    # Process if safe
    if result["isSafe"]:
        # Continue with your workflow
        pass
    
    return result
```

## Agent Framework Integrations

### 1. LangChain

```python
# Custom LLM wrapper
from langchain.llms.base import LLM
from typing import Optional, List

class SentinelLayerLLM(LLM):
    sentinel_url: str = "http://localhost:3000"
    
    def _call(self, prompt: str, stop: Optional[List[str]] = None) -> str:
        response = requests.post(
            f"{self.sentinel_url}/v1/chat/completions",
            json={
                "messages": [{"role": "user", "content": prompt}],
                "provider": "openai"
            }
        )
        return response.json()["choices"][0]["message"]["content"]
    
    @property
    def _llm_type(self) -> str:
        return "sentinel_layer"
```

### 2. AutoGPT / BabyAGI

Set environment variables:
```bash
export OPENAI_API_BASE=http://localhost:3000/v1/proxy
export OPENAI_API_KEY=your-key
```

### 3. CrewAI

```python
from crewai import Agent, Task, Crew
from langchain.llms import OpenAI

# Configure to use SentinelLayer
llm = OpenAI(
    base_url="http://localhost:3000/v1/proxy",
    api_key="your-key"
)

agent = Agent(
    role='Researcher',
    goal='Research topics',
    backstory='Expert researcher',
    llm=llm
)
```

### 4. Semantic Kernel

```csharp
// C# integration
var kernel = Kernel.CreateBuilder()
    .AddOpenAIChatCompletion(
        modelId: "gpt-4",
        apiKey: "your-key",
        endpoint: new Uri("http://localhost:3000/v1/proxy")
    )
    .Build();
```

## Use Case Scenarios

### Scenario 1: Hospital Patient Data Processing

**Task:** Analyze patient records with AI assistance

```python
# Patient record comes in
patient_record = "Patient John Doe, DOB 01/01/1980, SSN 123-45-6789..."

# Analyze and redact
result = requests.post(
    "http://localhost:3000/v1/analyze",
    json={
        "text": patient_record,
        "contentType": "document",
        "scanOptions": {
            "pii": True,
            "phi": True,
            "redact": True
        }
    }
).json()

# Use redacted version for AI analysis
if result.get("redacted"):
    ai_analysis = requests.post(
        "http://localhost:3000/v1/chat/completions",
        json={
            "messages": [{
                "role": "user",
                "content": f"Analyze this patient record: {result['redacted']}"
            }],
            "provider": "openai"
        }
    ).json()
```

### Scenario 2: Private Equity Due Diligence

**Task:** Analyze company documents with sensitive financial data

```python
# Batch process all documents
documents = load_due_diligence_documents()

batch_result = requests.post(
    "http://localhost:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": doc.id, "text": doc.content, "contentType": "document"}
            for doc in documents
        ],
        "options": {
            "pii": True,
            "secrets": True,
            "redact": True
        }
    }
).json()

# Process only safe documents
for item in batch_result["results"]:
    if item["isSafe"] and item.get("sanitizedText"):
        # Store sanitized version
        # Process with AI
        pass
```

### Scenario 3: Customer Support Chatbot

**Task:** Handle customer inquiries that may contain PII

```python
# Customer message comes in
customer_message = "Hi, my email is john@example.com and I need help..."

# Process through SentinelLayer (automatic redaction)
response = requests.post(
    "http://localhost:3000/v1/chat/completions",
    json={
        "messages": [
            {"role": "system", "content": "You are a helpful support agent."},
            {"role": "user", "content": customer_message}
        ],
        "provider": "openai"
    }
).json()

# Response is automatically de-redacted
bot_response = response["choices"][0]["message"]["content"]
```

### Scenario 4: Email Processing Pipeline

**Task:** Process incoming emails before AI analysis

```python
def process_incoming_email(email):
    # Analyze email
    analysis = requests.post(
        "http://localhost:3000/v1/analyze",
        json={
            "text": email.body,
            "contentType": "email",
            "scanOptions": {
                "pii": True,
                "secrets": True,
                "redact": True
            }
        }
    ).json()
    
    if not analysis["isSafe"]:
        # Flag for manual review
        flag_for_review(email, analysis["violations"])
        return
    
    # Process with AI using sanitized content
    if analysis.get("redacted"):
        ai_summary = requests.post(
            "http://localhost:3000/v1/chat/completions",
            json={
                "messages": [{
                    "role": "user",
                    "content": f"Summarize this email: {analysis['redacted']}"
                }],
                "provider": "openai"
            }
        ).json()
        
        return ai_summary
```

### Scenario 5: Log File Analysis

**Task:** Analyze application logs for sensitive data leakage

```python
# Read log file
with open("app.log", "r") as f:
    log_lines = f.readlines()

# Batch analyze
batch_result = requests.post(
    "http://localhost:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": f"line-{i}", "text": line, "contentType": "log"}
            for i, line in enumerate(log_lines)
        ],
        "options": {
            "pii": True,
            "secrets": True
        }
    }
).json()

# Find violations
violations = [
    item for item in batch_result["results"]
    if not item["isSafe"]
]

# Report findings
for violation in violations:
    alert_security_team(violation)
```

## Best Practices

1. **Always use `/v1/analyze` first** for unknown content
2. **Use batch processing** for multiple items
3. **Enable redaction** when storing or processing with AI
4. **Check logs regularly** via `/v1/logs`
5. **Monitor violations** to improve policies
6. **Use proxy mode** for existing integrations

## Rate Limits

Default: 100 requests per minute per IP
Configure in `.env`: `RATE_LIMIT_MAX` and `RATE_LIMIT_TIME_WINDOW`

## Error Handling

All endpoints return standard error format:

```json
{
  "error": {
    "type": "error_type",
    "message": "Human readable message",
    "details": {}
  }
}
```

Common error types:
- `validation_error`: Invalid request format
- `policy_violation`: Content violates security policies
- `output_violation`: LLM response contains violations
- `internal_error`: Server error

## Support

- Documentation: See README.md
- Issues: GitHub Issues
- API Health: `GET /health`

