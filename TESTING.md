# 🧪 Testing Guide

## Complete Testing Checklist

### Prerequisites
- ✅ MongoDB running on `localhost:27017`
- ✅ Server running on `http://localhost:5000`
- ✅ `sample-policies.csv` available

---

## Test Suite 1: File Upload (Worker Threads)

### Test 1.1: Upload CSV File
```bash
curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "File upload started. Processing in background.",
  "file": "sample-policies.csv"
}
```

**Expected Console Output:**
```
📁 File uploaded: sample-policies.csv
🔄 Starting worker thread to process CSV file...
✅ Worker: Connected to MongoDB
📊 Progress: 6/12 rows processed
📊 Progress: 12/12 rows processed
✅ File processing completed!
   Total: 12
   Success: 12
   Failed: 0
```

### Test 1.2: Upload Invalid File Type
```bash
# Create a text file
echo "test" > test.txt

curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@test.txt"
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Invalid file type. Only CSV and XLSX files are allowed."
}
```

### Test 1.3: Upload Without File
```bash
curl -X POST http://localhost:5000/api/policies/upload
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Please upload a CSV or XLSX file"
}
```

---

## Test Suite 2: Search Policies

### Test 2.1: Search by Existing Username
```bash
curl "http://localhost:5000/api/policies/search?username=Alice"
```

**Expected Response:**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "_id": "...",
      "policyNumber": "POL001",
      "policyStartDate": "2024-01-01T00:00:00.000Z",
      "policyEndDate": "2025-01-01T00:00:00.000Z",
      "userId": {
        "_id": "...",
        "firstName": "Alice",
        "email": "alice@example.com",
        "phoneNumber": "555-0100"
      },
      "agentId": {
        "_id": "...",
        "name": "John Agent"
      },
      "accountId": {
        "_id": "...",
        "accountName": "Account A"
      },
      "categoryId": {
        "_id": "...",
        "categoryName": "Auto"
      },
      "carrierId": {
        "_id": "...",
        "companyName": "State Farm"
      }
    }
  ]
}
```

### Test 2.2: Search by Non-Existent Username
```bash
curl "http://localhost:5000/api/policies/search?username=NonExistent"
```

**Expected Response:**
```json
{
  "success": false,
  "message": "No users found with that name"
}
```

### Test 2.3: Search Without Username Parameter
```bash
curl "http://localhost:5000/api/policies/search"
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Please provide username parameter"
}
```

---

## Test Suite 3: Aggregated Policies

### Test 3.1: Get All Aggregated Data
```bash
curl http://localhost:5000/api/policies/aggregate
```

**Expected Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "userId": "...",
      "userName": "Alice",
      "email": "alice@example.com",
      "phone": "555-0100",
      "totalPolicies": 2,
      "earliestPolicyDate": "2024-01-01T00:00:00.000Z",
      "latestPolicyDate": "2025-11-01T00:00:00.000Z",
      "policies": [
        {
          "policyNumber": "POL001",
          "startDate": "2024-01-01T00:00:00.000Z",
          "endDate": "2025-01-01T00:00:00.000Z"
        },
        {
          "policyNumber": "POL011",
          "startDate": "2024-11-01T00:00:00.000Z",
          "endDate": "2025-11-01T00:00:00.000Z"
        }
      ]
    }
  ]
}
```

**Verification:**
- ✅ Users sorted by `totalPolicies` (descending)
- ✅ All user details included
- ✅ Policy summaries present

---

## Test Suite 4: Scheduled Messages

### Test 4.1: Schedule a Future Message
```bash
curl -X POST http://localhost:5000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Policy renewal reminder",
    "day": "2026-01-20",
    "time": "14:30"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Message scheduled successfully",
  "data": {
    "id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "message": "Policy renewal reminder",
    "scheduledFor": "2026-01-20T14:30:00.000Z",
    "status": "pending"
  }
}
```

### Test 4.2: Schedule Past Date (Error)
```bash
curl -X POST http://localhost:5000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test",
    "day": "2020-01-01",
    "time": "10:00"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Scheduled time must be in the future"
}
```

### Test 4.3: Get All Scheduled Messages
```bash
curl http://localhost:5000/api/messages/scheduled
```

**Expected Response:**
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "message": "Policy renewal reminder",
      "scheduledDate": "2026-01-20T14:30:00.000Z",
      "status": "pending",
      "createdAt": "2026-01-13T16:42:00.000Z"
    }
  ]
}
```

### Test 4.4: Cancel Scheduled Message
```bash
# Replace MESSAGE_ID with actual ID from Test 4.3
curl -X DELETE http://localhost:5000/api/messages/scheduled/MESSAGE_ID
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Scheduled message cancelled successfully"
}
```

### Test 4.5: Test Immediate Execution
Schedule a message 1 minute from now:
```bash
# Calculate current time + 1 minute
CURRENT_DATE=$(date +%Y-%m-%d)
FUTURE_TIME=$(date -v+1M +%H:%M)

curl -X POST http://localhost:5000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d "{
    \"message\": \"Immediate test message\",
    \"day\": \"$CURRENT_DATE\",
    \"time\": \"$FUTURE_TIME\"
  }"
```

**Expected Console Output (after 1 minute):**
```
⏰ Executing scheduled message: 65a1b2c3d4e5f6g7h8i9j0k1
✅ Message inserted: "Immediate test message"
```

---

## Test Suite 5: CPU Monitoring

### Test 5.1: Normal CPU Usage
**Observation:** Server logs CPU when usage > 50%

**Expected Console:**
```
🔍 CPU monitoring started (Threshold: 70%, Interval: 5000ms)
⚡ [3:45:20 PM] CPU Usage: 55%
```

### Test 5.2: Simulate High CPU

Create a CPU stress script:
```bash
# Create stress test file
cat > cpu-stress.js << 'EOF'
console.log('Starting CPU stress test...');
const start = Date.now();

function intensive() {
  for (let i = 0; i < 1000000000; i++) {
    Math.random() * Math.random();
  }
}

while (Date.now() - start < 60000) {
  intensive();
}
EOF

# Run in background
node cpu-stress.js &
```

**Expected Server Console:**
```
⚡ [3:45:25 PM] CPU Usage: 68%
🚨 [3:45:30 PM] CPU USAGE CRITICAL: 72%
🔄 Restarting server due to high CPU usage...
```

**If using PM2:**
```
PM2        | App [policy-api] exited with code [1]
PM2        | App [policy-api] starting in -fork mode-
PM2        | App [policy-api] online
```

---

## Test Suite 6: Health & Info

### Test 6.1: Health Check
```bash
curl http://localhost:5000/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-01-13T16:42:00.000Z"
}
```

### Test 6.2: API Info
```bash
curl http://localhost:5000/
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Policy Management API",
  "version": "1.0.0",
  "endpoints": {
    "policies": {
      "upload": "POST /api/policies/upload",
      "search": "GET /api/policies/search?username=John",
      "aggregate": "GET /api/policies/aggregate"
    },
    "messages": {
      "schedule": "POST /api/messages/schedule",
      "list": "GET /api/messages/scheduled",
      "cancel": "DELETE /api/messages/scheduled/:id"
    }
  }
}
```

---

## Test Suite 7: Error Handling

### Test 7.1: Duplicate Policy Number
Upload the same CSV twice:
```bash
curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"

# Wait for completion

curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"
```

**Expected:** Second upload should skip duplicate policies.

### Test 7.2: Invalid Date Format in CSV
Create invalid CSV:
```bash
cat > invalid.csv << 'EOF'
agent_name,first_name,dob,address,phone_number,state,zip_code,email,gender,user_type,account_name,category_name,company_name,policy_number,policy_start_date,policy_end_date
Agent,User,INVALID_DATE,123 St,555-0000,CA,90001,test@test.com,Male,Premium,Acc,Cat,Comp,POL999,2024-01-01,2025-01-01
EOF

curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@invalid.csv"
```

**Expected Console:**
```
Failed: 1
Errors: ["Invalid date format"]
```

---

## Test Suite 8: Rate Limiting

### Test 8.1: Exceed Rate Limit
```bash
# Send 101 requests in 1 minute
for i in {1..101}; do
  curl http://localhost:5000/health &
done
```

**Expected Response (for 101st request):**
```json
{
  "success": false,
  "message": "Too many requests from this IP, please try again later."
}
```

---

## Database Verification

### Verify Collections
```bash
mongosh policy_management --eval "db.getCollectionNames()"
```

**Expected Output:**
```javascript
[
  'agents',
  'users',
  'accounts',
  'lobs',
  'carriers',
  'policies',
  'scheduled_messages'
]
```

### Check Policy Count
```bash
mongosh policy_management --eval "db.policies.countDocuments()"
```

**Expected:** `12` (from sample CSV)

### Verify Normalization
```bash
mongosh policy_management --eval "db.agents.find().pretty()"
```

**Expected:** Only unique agents (no duplicates)

---

## Performance Testing

### Test Large File Upload
Create a large CSV (1000 rows):
```bash
# Generate large CSV
cat > large-policies.csv << 'EOF'
agent_name,first_name,dob,address,phone_number,state,zip_code,email,gender,user_type,account_name,category_name,company_name,policy_number,policy_start_date,policy_end_date
EOF

for i in {1..1000}; do
  echo "Agent$i,User$i,1990-01-01,Address $i,555-$i,CA,9000$i,user$i@test.com,Male,Premium,Account$i,Auto,Company$i,POL$i,2024-01-01,2025-01-01" >> large-policies.csv
done

# Upload
time curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@large-policies.csv"
```

**Expected:**
- Response time: < 500ms
- Processing time: 10-30 seconds (logged in console)
- Server remains responsive during processing

---

## Success Criteria

### ✅ Task 1 Completion
- [x] CSV/XLSX upload works
- [x] Worker thread processes in background
- [x] Search by username works
- [x] Aggregation returns correct data
- [x] 6 separate collections created

### ✅ Task 2 Completion
- [x] CPU monitoring logs usage
- [x] Server restarts at 70% threshold
- [x] Scheduled messages work
- [x] Messages execute at correct time
- [x] Jobs persist across server restart

### ✅ Production Ready
- [x] Error handling works
- [x] Rate limiting active
- [x] File validation works
- [x] Logging comprehensive
- [x] PM2 integration ready

---

## Automated Test Script

Save as `run-tests.sh`:
```bash
#!/bin/bash

echo "🧪 Running Policy Management API Tests..."
echo ""

BASE_URL="http://localhost:5000"

echo "1. Testing Health Check..."
curl -s $BASE_URL/health | jq .

echo ""
echo "2. Uploading Sample CSV..."
curl -s -X POST $BASE_URL/api/policies/upload -F "file=@sample-policies.csv" | jq .

echo ""
echo "3. Waiting for processing (10 seconds)..."
sleep 10

echo ""
echo "4. Searching for Alice..."
curl -s "$BASE_URL/api/policies/search?username=Alice" | jq .

echo ""
echo "5. Getting Aggregated Data..."
curl -s $BASE_URL/api/policies/aggregate | jq .

echo ""
echo "6. Scheduling a Message..."
curl -s -X POST $BASE_URL/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{"message":"Test","day":"2026-01-20","time":"14:30"}' | jq .

echo ""
echo "✅ Tests Complete!"
```

Run:
```bash
chmod +x run-tests.sh
./run-tests.sh
```

---

**All tests passing = Production ready! 🚀**
