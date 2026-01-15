# 🏢 Policy Management API

A production-ready Node.js API for managing insurance policies with **Worker Threads**, **CPU Monitoring**, and **Scheduled Tasks**.

## ✨ Features

### Task 1: Policy Management
- ✅ **CSV/XLSX Upload** with Worker Threads (non-blocking)
- ✅ **Search Policies** by username
- ✅ **Aggregated Analytics** by user
- ✅ **Normalized Database** (6 collections: Agent, User, Account, LOB, Carrier, Policy)

### Task 2: Advanced Features
- ✅ **Real-time CPU Monitoring** with auto-restart at 70% threshold
- ✅ **Scheduled Messages** with cron-like scheduling
- ✅ **PM2 Integration** for production deployment

## 🗂️ Database Schema

```
Agent ────┐
User ─────┤
Account ──┤──→ Policy (Main Collection)
LOB ──────┤
Carrier ──┘

ScheduledMessage (Separate Collection)
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup MongoDB
Make sure MongoDB is running on your system:
```bash
# macOS (using Homebrew)
brew services start mongodb-community

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 3. Configure Environment
Copy `.env.example` to `.env` and update if needed:
```bash
cp .env.example .env
```

### 4. Start Server
```bash
# Development mode
npm run dev

# Production mode with PM2
npm run pm2:start
```

## 📡 API Endpoints

### Policy Management

#### 1. Upload CSV/XLSX File
```http
POST /api/policies/upload
Content-Type: multipart/form-data

Body: { file: <CSV/XLSX file> }
```

**Expected CSV Format:**
```csv
agent_name,first_name,dob,address,phone_number,state,zip_code,email,gender,user_type,account_name,category_name,company_name,policy_number,policy_start_date,policy_end_date
John Agent,Alice Smith,1990-05-15,123 Main St,555-0100,CA,90001,alice@example.com,Female,Premium,Account A,Auto,State Farm,POL001,2024-01-01,2025-01-01
```

**Response:**
```json
{
  "success": true,
  "message": "File upload started. Processing in background.",
  "file": "policies.csv"
}
```

#### 2. Search Policies by Username
```http
GET /api/policies/search?username=Alice
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "...",
      "policyNumber": "POL001",
      "policyStartDate": "2024-01-01",
      "policyEndDate": "2025-01-01",
      "userId": {
        "firstName": "Alice",
        "email": "alice@example.com"
      },
      "agentId": { "name": "John Agent" },
      "categoryId": { "categoryName": "Auto" }
    }
  ]
}
```

#### 3. Get Aggregated Policies
```http
GET /api/policies/aggregate
```

**Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "userId": "...",
      "userName": "Alice",
      "email": "alice@example.com",
      "totalPolicies": 3,
      "earliestPolicyDate": "2024-01-01",
      "latestPolicyDate": "2026-12-31",
      "policies": [...]
    }
  ]
}
```

### Scheduled Messages

#### 1. Schedule a Message
```http
POST /api/messages/schedule
Content-Type: application/json

{
  "message": "Policy renewal reminder",
  "day": "2026-01-20",
  "time": "14:30"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message scheduled successfully",
  "data": {
    "id": "...",
    "message": "Policy renewal reminder",
    "scheduledFor": "2026-01-20T14:30:00.000Z",
    "status": "pending"
  }
}
```

#### 2. Get All Scheduled Messages
```http
GET /api/messages/scheduled
```

#### 3. Cancel Scheduled Message
```http
DELETE /api/messages/scheduled/:id
```

## 🏗️ Project Structure

```
policy-management-api/
├── config/
│   └── database.js          # MongoDB connection
├── models/
│   ├── Agent.js             # Agent schema
│   ├── User.js              # User schema
│   ├── Account.js           # Account schema
│   ├── LOB.js               # Line of Business schema
│   ├── Carrier.js           # Insurance carrier schema
│   ├── Policy.js            # Policy schema (main)
│   └── ScheduledMessage.js  # Scheduled message schema
├── controllers/
│   ├── policyController.js  # Policy business logic
│   └── messageController.js # Message scheduling logic
├── routes/
│   ├── policyRoutes.js      # Policy API routes
│   └── messageRoutes.js     # Message API routes
├── workers/
│   └── csvProcessor.worker.js # Worker thread for CSV processing
├── services/
│   └── cpuMonitor.js        # CPU monitoring service
├── middleware/
│   ├── upload.js            # File upload middleware
│   └── errorHandler.js      # Global error handler
├── uploads/                  # Uploaded files (temp)
├── logs/                     # PM2 logs
├── server.js                # Main application entry
├── ecosystem.config.js      # PM2 configuration
├── package.json
└── .env                     # Environment variables
```

## 🧵 Worker Threads Implementation

### Why Worker Threads?
Node.js is **single-threaded**. Processing large CSV files (10,000+ rows) would **block** the main thread, making the server unresponsive.

### Solution
The API uses **Worker Threads** to process files in the background:

1. Main thread receives the file
2. Spawns a worker thread
3. Returns immediate response to client
4. Worker processes data asynchronously
5. Logs progress and completion

**Benefits:**
- ✅ Non-blocking file processing
- ✅ Server remains responsive
- ✅ Progress tracking
- ✅ Error isolation

## 📊 CPU Monitoring

### Auto-Restart Feature
The server monitors CPU usage every **5 seconds**. If usage exceeds **70%**, it:

1. Logs critical alert
2. Gracefully stops monitoring
3. Exits with code `1`
4. PM2 automatically restarts it

**Configuration:**
```env
CPU_THRESHOLD=70          # Restart threshold (%)
CPU_CHECK_INTERVAL=5000   # Check interval (ms)
```

## ⏰ Task Scheduling

Uses `node-schedule` for cron-like scheduling:

- Messages are stored in MongoDB
- Jobs persist across server restarts
- Automatic restoration of pending jobs
- Execution tracking with status updates

## 🔒 Security Features

- ✅ Helmet (security headers)
- ✅ CORS enabled
- ✅ Rate limiting (100 req/15 min)
- ✅ File type validation
- ✅ File size limits (10MB)
- ✅ Input validation

## 🚢 Production Deployment

### Using PM2

```bash
# Start
npm run pm2:start

# Stop
npm run pm2:stop

# Restart
npm run pm2:restart

# View logs
npm run pm2:logs

# Monitor
pm2 monit
```

### Environment Variables
```env
NODE_ENV=production
MONGODB_URI=mongodb://your-production-db
CPU_THRESHOLD=70
MAX_FILE_SIZE=10485760
```

## 🧪 Testing the API

### 1. Test File Upload
```bash
curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"
```

### 2. Test Search
```bash
curl "http://localhost:5000/api/policies/search?username=Alice"
```

### 3. Test Aggregation
```bash
curl http://localhost:5000/api/policies/aggregate
```

### 4. Schedule a Message
```bash
curl -X POST http://localhost:5000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test message",
    "day": "2026-01-20",
    "time": "15:00"
  }'
```

## 📈 Performance Optimization

- **Indexed Fields**: All lookup fields are indexed
- **Bulk Operations**: Worker uses batch inserts
- **Connection Pooling**: Mongoose handles connection pool
- **Compression**: Response compression enabled
- **Caching**: Duplicate prevention with `getOrCreate` pattern

## 🐛 Troubleshooting

### MongoDB Connection Error
```bash
# Check if MongoDB is running
brew services list

# Start MongoDB
brew services start mongodb-community
```

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

### Worker Thread Issues
Check Node.js version (requires v16+):
```bash
node --version
```

## 📝 License

MIT

## 👨‍💻 Author

Sarthak Saxena

---

**Made with ❤️ for the policy management assessment**
