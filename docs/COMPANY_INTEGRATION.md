# Company Integration Guide - SentinelLayer API

## How Companies Can Use SentinelLayer

SentinelLayer is designed to be a **security gateway** that sits between your applications and LLM providers. It automatically protects sensitive data before it reaches AI models.

## Quick Start: Redirect Your Agents

### The Easiest Way: Environment Variable

For **any application** using OpenAI SDK (LangChain, AutoGPT, CrewAI, etc.):

```bash
export OPENAI_API_BASE=http://your-sentinel-layer:3000/v1/proxy
export OPENAI_API_KEY=your-openai-key
```

**That's it!** All LLM calls now automatically go through SentinelLayer with PII protection.

## Use Cases Beyond Chat

### 1. 📧 Email Processing
**Task:** Scan emails before AI analysis

```python
# Analyze email for PII
result = requests.post(
    "http://your-sentinel:3000/v1/analyze",
    json={
        "text": email_body,
        "contentType": "email",
        "scanOptions": {"pii": True, "redact": True}
    }
).json()

# Use redacted version for AI
if result.get("redacted"):
    ai_response = process_with_ai(result["redacted"])
```

### 2. 📄 Document Indexing
**Task:** Scan documents before adding to vector database

```python
# Before indexing
result = requests.post(
    "http://your-sentinel:3000/v1/analyze",
    json={
        "text": document_content,
        "contentType": "document",
        "scanOptions": {"pii": True, "redact": True}
    }
).json()

# Index sanitized version
vector_db.add(content=result.get("redacted", document_content))
```

### 3. 🔄 Batch Processing
**Task:** Process multiple documents/emails/logs at once

```python
# Batch analyze
result = requests.post(
    "http://your-sentinel:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": "doc1", "text": "..."},
            {"id": "doc2", "text": "..."}
        ],
        "options": {"pii": True, "redact": True}
    }
).json()

# Process only safe items
for item in result["results"]:
    if item["isSafe"]:
        process_item(item["sanitizedText"])
```

### 4. 🔍 Log Analysis
**Task:** Scan application logs for data leakage

```python
# Analyze logs
result = requests.post(
    "http://your-sentinel:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": f"line-{i}", "text": line, "contentType": "log"}
            for i, line in enumerate(log_lines)
        ]
    }
).json()

# Alert on violations
violations = [r for r in result["results"] if not r["isSafe"]]
if violations:
    alert_security_team(violations)
```

### 5. 🗄️ Database Auditing
**Task:** Scan database records before migration

```python
# Audit database
records = db.query("SELECT * FROM users")
result = requests.post(
    "http://your-sentinel:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": str(r.id), "text": json.dumps(r.to_dict())}
            for r in records
        ],
        "options": {"pii": True, "secrets": True}
    }
).json()
```

### 6. 🌐 API Gateway
**Task:** Protect all LLM calls through API gateway

```nginx
# Nginx config
location /llm/ {
    proxy_pass http://your-sentinel:3000/v1/proxy/;
}
```

## Agent Framework Integrations

### LangChain

```python
from langchain.chat_models import ChatOpenAI

llm = ChatOpenAI(
    model_name="gpt-4",
    openai_api_base="http://your-sentinel:3000/v1/proxy",
    openai_api_key="your-key"
)

# All calls now protected
chain = LLMChain(llm=llm, prompt=prompt)
```

### AutoGPT / BabyAGI

```bash
# .env
OPENAI_API_BASE=http://your-sentinel:3000/v1/proxy
OPENAI_API_KEY=your-key
```

### CrewAI

```python
from crewai import Agent
from langchain.llms import OpenAI

llm = OpenAI(
    base_url="http://your-sentinel:3000/v1/proxy",
    api_key="your-key"
)

agent = Agent(llm=llm, ...)
```

### Semantic Kernel (C#)

```csharp
var kernel = Kernel.CreateBuilder()
    .AddOpenAIChatCompletion(
        modelId: "gpt-4",
        apiKey: "your-key",
        endpoint: new Uri("http://your-sentinel:3000/v1/proxy")
    )
    .Build();
```

## Real-World Scenarios

### Hospital: Patient Data Processing

```python
# Patient record comes in
patient_data = "Patient John Doe, DOB 01/01/1980, SSN 123-45-6789..."

# Analyze and redact
result = requests.post(
    "http://your-sentinel:3000/v1/analyze",
    json={
        "text": patient_data,
        "contentType": "document",
        "scanOptions": {"pii": True, "phi": True, "redact": True}
    }
).json()

# Use redacted version for AI
if result.get("redacted"):
    ai_analysis = requests.post(
        "http://your-sentinel:3000/v1/chat/completions",
        json={
            "messages": [{
                "role": "user",
                "content": f"Analyze: {result['redacted']}"
            }]
        }
    ).json()
```

### Private Equity: Due Diligence

```python
# Batch process documents
documents = load_documents()

result = requests.post(
    "http://your-sentinel:3000/v1/batch/analyze",
    json={
        "items": [
            {"id": doc.id, "text": doc.content}
            for doc in documents
        ],
        "options": {"pii": True, "secrets": True, "redact": True}
    }
).json()

# Process only safe documents
for item in result["results"]:
    if item["isSafe"]:
        process_document(item["sanitizedText"])
```

### Customer Support: Chatbot Protection

```python
# Customer message
customer_msg = "Hi, my email is john@example.com..."

# Automatically protected through proxy
response = requests.post(
    "http://your-sentinel:3000/v1/proxy/chat/completions",
    json={
        "model": "gpt-4",
        "messages": [{"role": "user", "content": customer_msg}]
    }
).json()

# Response is automatically de-redacted
bot_response = response["choices"][0]["message"]["content"]
```

## API Endpoints Summary

| Endpoint | Use Case | Method |
|----------|----------|--------|
| `/v1/chat/completions` | LLM chat with protection | POST |
| `/v1/proxy/chat/completions` | Drop-in OpenAI replacement | POST |
| `/v1/analyze` | Analyze any text content | POST |
| `/v1/batch/analyze` | Process multiple items | POST |
| `/v1/moderate` | Quick content check | POST |
| `/v1/logs` | View audit logs | GET |
| `/health` | Health check | GET |

## Deployment Options

### 1. Internal Service
Deploy SentinelLayer internally, point agents to it.

### 2. API Gateway
Put SentinelLayer behind your API gateway.

### 3. Sidecar Pattern
Deploy alongside each application.

### 4. Centralized Service
Single SentinelLayer instance for all applications.

## Security Best Practices

1. **Always use redaction** when storing or processing with AI
2. **Check logs regularly** via `/v1/logs`
3. **Monitor violations** to improve policies
4. **Use batch processing** for efficiency
5. **Enable all scanners** for maximum protection

## Support

- Full documentation: `docs/INTEGRATION_GUIDE.md`
- Examples: `examples/integration-examples.md`
- API Health: `GET /health`

