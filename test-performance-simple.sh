#!/bin/bash
# Simple performance test using curl

API_URL="${API_URL:-http://localhost:3000}"
API_KEY="${API_KEY:-sk_346a21ecfba06e80af2ca8494bb74b62681fd80d840ebae7a9c0021e9b8d80e0}"

echo "🚀 Performance Test - Simple Version"
echo "API URL: $API_URL"
echo ""

# Warmup
echo "🔥 Warming up..."
for i in {1..3}; do
  curl -s -o /dev/null -w "%{time_total}\n" \
    -X POST "$API_URL/v1/chat/completions" \
    -H "Authorization: Bearer $API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"model":"gpt-3.5-turbo","messages":[{"role":"user","content":"Hello"}]}' > /dev/null
done

echo "✅ Warmup complete"
echo ""

# Test
echo "📊 Running 20 requests..."
times=()
success=0
failed=0

for i in {1..20}; do
  start=$(date +%s%N)
  response=$(curl -s -w "\n%{http_code}" \
    -X POST "$API_URL/v1/chat/completions" \
    -H "Authorization: Bearer $API_KEY" \
    -H "Content-Type: application/json" \
    -d '{"model":"gpt-3.5-turbo","messages":[{"role":"user","content":"My email is test@example.com"}]}')
  
  end=$(date +%s%N)
  latency=$(( (end - start) / 1000000 )) # Convert to milliseconds
  
  http_code=$(echo "$response" | tail -n1)
  if [ "$http_code" = "200" ]; then
    times+=($latency)
    success=$((success + 1))
  else
    failed=$((failed + 1))
    echo "Request $i failed with status $http_code"
  fi
  
  # Progress indicator
  if [ $((i % 5)) -eq 0 ]; then
    echo -n "."
  fi
done

echo ""
echo ""

# Calculate statistics
if [ ${#times[@]} -gt 0 ]; then
  IFS=$'\n' sorted=($(sort -n <<<"${times[*]}"))
  unset IFS
  
  min=${sorted[0]}
  max=${sorted[-1]}
  
  # Calculate average
  sum=0
  for t in "${sorted[@]}"; do
    sum=$((sum + t))
  done
  avg=$((sum / ${#sorted[@]}))
  
  # Calculate percentiles
  p50_idx=$(( ${#sorted[@]} * 50 / 100 ))
  p95_idx=$(( ${#sorted[@]} * 95 / 100 ))
  p99_idx=$(( ${#sorted[@]} * 99 / 100 ))
  
  p50=${sorted[$p50_idx]}
  p95=${sorted[$p95_idx]}
  p99=${sorted[$p99_idx]}
  
  echo "📈 Results:"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "Successful:     $success"
  echo "Failed:         $failed"
  echo ""
  echo "Latency (ms):"
  echo "  Min:          $min"
  echo "  Max:          $max"
  echo "  Average:      $avg"
  echo "  P50:          $p50"
  echo "  P95:          $p95"
  echo "  P99:          $p99"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo ""
  echo "🎯 Targets:"
  echo "  P95 < 50ms:   $([ $p95 -lt 50 ] && echo '✅ PASS' || echo '❌ FAIL')"
  echo "  P99 < 100ms:  $([ $p99 -lt 100 ] && echo '✅ PASS' || echo '❌ FAIL')"
else
  echo "❌ No successful requests to analyze"
fi




