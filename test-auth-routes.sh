#!/bin/bash

echo "Testing Auth Routes..."
echo ""

echo "1. Testing Register..."
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpassword123",
    "companyName": "Test Company"
  }' | jq .

echo ""
echo "2. Testing Login..."
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpassword123"
  }' | jq .

echo ""
echo "Done!"

