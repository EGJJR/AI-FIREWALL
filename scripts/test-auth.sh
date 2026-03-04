#!/bin/bash
# Test script for auth endpoints

echo "Testing Auth Endpoints..."
echo ""

# Test registration
echo "1. Testing Registration..."
REGISTER_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test'$(date +%s)'@example.com",
    "password": "testpassword123",
    "companyName": "Test Company"
  }')

echo "Response: $REGISTER_RESPONSE"
echo ""

# Extract token if registration succeeded
TOKEN=$(echo $REGISTER_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "❌ Registration failed or token not found"
  echo ""
  echo "Testing login with existing credentials..."
  LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{
      "email": "test@example.com",
      "password": "testpassword123"
    }')
  echo "Login Response: $LOGIN_RESPONSE"
else
  echo "✅ Registration successful! Token: ${TOKEN:0:20}..."
  echo ""
  
  # Test /api/auth/me
  echo "2. Testing /api/auth/me..."
  ME_RESPONSE=$(curl -s -X GET http://localhost:3000/api/auth/me \
    -H "Authorization: Bearer $TOKEN")
  echo "Response: $ME_RESPONSE"
fi

echo ""
echo "Done!"

