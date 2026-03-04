# Integration Examples for Companies

## Quick Start: Redirect Your Agents

### Option 1: Environment Variable (Easiest)

For any application using OpenAI SDK:

```bash
export OPENAI_API_BASE=http://your-sentinel-layer:3000/v1/proxy
export OPENAI_API_KEY=your-openai-key
```

Now all OpenAI calls automatically go through SentinelLayer!

### Option 2: Code Integration

```python
# Python
import openai

openai.api_base = "http://your-sentinel-layer:3000/v1/proxy"
openai.api_key = "your-key"

# All calls now protected
response = openai.ChatCompletion.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "..."}]
)
```

```javascript
// Node.js
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'http://your-sentinel-layer:3000/v1/proxy',
  apiKey: 'your-key'
});

// All calls now protected
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: '...' }]
});
```

## Use Cases Beyond Chat

### 1. Email Processing

**Task:** Scan and process emails before AI analysis

```python
def process_email(email_body):
    # Analyze email
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/analyze",
        json={
            "text": email_body,
            "contentType": "email",
            "scanOptions": {
                "pii": True,
                "redact": True
            }
        }
    ).json()
    
    if result["isSafe"] and result.get("redacted"):
        # Process with AI
        ai_response = requests.post(
            "http://your-sentinel-layer:3000/v1/chat/completions",
            json={
                "messages": [{
                    "role": "user",
                    "content": f"Summarize: {result['redacted']}"
                }]
            }
        ).json()
        return ai_response
```

### 2. Document Indexing

**Task:** Scan documents before adding to vector database

```python
def index_document(doc_id, content):
    # Analyze document
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/analyze",
        json={
            "text": content,
            "contentType": "document",
            "scanOptions": {
                "pii": True,
                "secrets": True,
                "redact": True
            }
        }
    ).json()
    
    if result["isSafe"]:
        # Index sanitized version
        vector_db.add(
            doc_id=doc_id,
            content=result.get("redacted", content)
        )
    else:
        # Flag for review
        flag_for_review(doc_id, result["violations"])
```

### 3. API Request Validation

**Task:** Validate user input before processing

```python
@app.route('/api/process', methods=['POST'])
def process_request():
    user_input = request.json.get('input')
    
    # Validate through SentinelLayer
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/analyze",
        json={
            "text": user_input,
            "contentType": "api_request",
            "scanOptions": {
                "pii": True,
                "promptInjection": True
            }
        }
    ).json()
    
    if not result["isSafe"]:
        return {"error": "Content violates security policies"}, 400
    
    # Process safely
    return process_safely(user_input)
```

### 4. Log Analysis

**Task:** Analyze application logs for data leakage

```python
def analyze_logs(log_file):
    with open(log_file) as f:
        logs = f.readlines()
    
    # Batch analyze
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/batch/analyze",
        json={
            "items": [
                {"id": f"line-{i}", "text": line, "contentType": "log"}
                for i, line in enumerate(logs)
            ],
            "options": {
                "pii": True,
                "secrets": True
            }
        }
    ).json()
    
    # Report violations
    violations = [r for r in result["results"] if not r["isSafe"]]
    if violations:
        alert_security_team(violations)
```

### 5. Database Content Auditing

**Task:** Scan database records before migration or AI processing

```python
def audit_database_table(table_name):
    records = db.query(f"SELECT * FROM {table_name}")
    
    # Batch analyze
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/batch/analyze",
        json={
            "items": [
                {
                    "id": str(record.id),
                    "text": json.dumps(record.to_dict()),
                    "contentType": "document"
                }
                for record in records
            ],
            "options": {
                "pii": True,
                "secrets": True,
                "redact": True
            }
        }
    ).json()
    
    # Generate report
    return {
        "total": len(records),
        "violations": len([r for r in result["results"] if not r["isSafe"]]),
        "details": result["results"]
    }
```

## Agent Framework Redirects

### LangChain

```python
from langchain.chat_models import ChatOpenAI

# Redirect to SentinelLayer
llm = ChatOpenAI(
    model_name="gpt-4",
    openai_api_base="http://your-sentinel-layer:3000/v1/proxy",
    openai_api_key="your-key"
)

# Use normally - all calls protected
chain = LLMChain(llm=llm, prompt=prompt)
result = chain.run("User input with potential PII...")
```

### AutoGPT / BabyAGI

```bash
# .env file
OPENAI_API_BASE=http://your-sentinel-layer:3000/v1/proxy
OPENAI_API_KEY=your-key
```

### CrewAI

```python
from crewai import Agent
from langchain.llms import OpenAI

llm = OpenAI(
    base_url="http://your-sentinel-layer:3000/v1/proxy",
    api_key="your-key"
)

agent = Agent(
    role='Analyst',
    goal='Analyze data',
    backstory='Expert analyst',
    llm=llm
)
```

### Semantic Kernel (C#)

```csharp
var kernel = Kernel.CreateBuilder()
    .AddOpenAIChatCompletion(
        modelId: "gpt-4",
        apiKey: "your-key",
        endpoint: new Uri("http://your-sentinel-layer:3000/v1/proxy")
    )
    .Build();
```

## Webhook Integration

```python
from flask import Flask, request
import requests

app = Flask(__name__)

@app.route('/webhook/content', methods=['POST'])
def webhook():
    content = request.json.get('content')
    
    # Analyze through SentinelLayer
    result = requests.post(
        "http://your-sentinel-layer:3000/v1/analyze",
        json={
            "text": content,
            "scanOptions": {
                "pii": True,
                "redact": True
            }
        }
    ).json()
    
    # Process if safe
    if result["isSafe"]:
        process_content(result.get("redacted", content))
    
    return result
```

## API Gateway Setup

### Nginx

```nginx
location /llm/ {
    proxy_pass http://your-sentinel-layer:3000/v1/proxy/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

### AWS API Gateway

1. Create API Gateway
2. Set integration URL to: `http://your-sentinel-layer:3000/v1/proxy/chat/completions`
3. Map headers and body
4. Deploy

## Monitoring & Logging

```python
# Check API health
health = requests.get("http://your-sentinel-layer:3000/health").json()

# View recent logs
logs = requests.get(
    "http://your-sentinel-layer:3000/v1/logs",
    params={"limit": 100}
).json()

# Check for violations
violations = [log for log in logs["logs"] if log["violations"]]
```

