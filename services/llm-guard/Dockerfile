FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install LLM-Guard
RUN pip install --no-cache-dir llm-guard

# Create a simple HTTP server wrapper
COPY server.py .

EXPOSE 5001

CMD ["python", "server.py"]

