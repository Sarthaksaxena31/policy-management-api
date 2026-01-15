# 🏛️ System Architecture & Design

## Table of Contents
1. [Overview](#overview)
2. [Database Design](#database-design)
3. [Worker Threads Architecture](#worker-threads-architecture)
4. [CPU Monitoring System](#cpu-monitoring-system)
5. [Scheduling System](#scheduling-system)
6. [API Design](#api-design)
7. [Performance Optimizations](#performance-optimizations)

---

## Overview

This is an **enterprise-grade Node.js API** designed to handle:
- Large file uploads (CSV/XLSX) with 10,000+ records
- Real-time system monitoring
- Scheduled task execution
- High-performance database queries

### Tech Stack
```
┌─────────────────────────────────────────┐
│         Frontend/Client                  │
│  (Postman, cURL, Web Apps)              │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│         Express.js Server                │
│  • Rate Limiting                         │
│  • CORS, Helmet, Compression            │
│  • Multer File Upload                   │
└──────────────┬──────────────────────────┘
               │
       ┌───────┴───────┐
       ▼               ▼
┌──────────────┐  ┌──────────────┐
│ Main Thread  │  │Worker Threads│
│ • Routing    │  │• CSV Process │
│ • CPU Check  │  │• Bulk Insert │
│ • Scheduling │  │• Progress    │
└──────┬───────┘  └──────────────┘
       │
       ▼
┌─────────────────────────────────────────┐
│         MongoDB Database                 │
│  • 6 Collections (Normalized)           │
│  • Indexed Fields                       │
│  • Compound Queries                     │
└─────────────────────────────────────────┘
```

---

## Database Design

### Normalization Strategy

#### Before (Flat CSV):
```csv
John Agent, Alice, alice@ex.com, State Farm, Auto, POL001
John Agent, Alice, alice@ex.com, MetLife, Life, POL002
Sarah Agent, Bob, bob@ex.com, Allstate, Home, POL003
```

**Problem:** Data duplication! "John Agent" appears twice.

#### After (Normalized):

```
Agent Collection
┌────┬────────────┐
│ _id│ name       │
├────┼────────────┤
│ 1  │ John Agent │
│ 2  │Sarah Agent │
└────┴────────────┘

User Collection
┌────┬───────┬─────────────┐
│ _id│ name  │ email       │
├────┼───────┼─────────────┤
│ 1  │ Alice │alice@ex.com │
│ 2  │ Bob   │bob@ex.com   │
└────┴───────┴─────────────┘

Policy Collection (Main)
┌────┬──────────┬────────┬────────┐
│ _id│policyNum │ userId │agentId │
├────┼──────────┼────────┼────────┤
│ 1  │ POL001   │   1    │   1    │
│ 2  │ POL002   │   1    │   1    │
│ 3  │ POL003   │   2    │   2    │
└────┴──────────┴────────┴────────┘
```

**Benefit:** "John Agent" stored only once, referenced by ID.

### Schema Details

#### 1. Agent
```javascript
{
  name: String (indexed)
  createdAt: Date
  updatedAt: Date
}
```

#### 2. User
```javascript
{
  firstName: String (text index for search)
  email: String (unique index)
  dob: Date
  address: String
  phoneNumber: String (indexed)
  state: String
  zipCode: String
  gender: Enum
  userType: String
}
```

#### 3. Account
```javascript
{
  accountName: String (indexed)
}
```

#### 4. LOB (Line of Business)
```javascript
{
  categoryName: String (indexed)
}
```

#### 5. Carrier
```javascript
{
  companyName: String (indexed)
}
```

#### 6. Policy (Main Collection)
```javascript
{
  policyNumber: String (unique, indexed)
  policyStartDate: Date
  policyEndDate: Date
  userId: ObjectId → User
  agentId: ObjectId → Agent
  accountId: ObjectId → Account
  categoryId: ObjectId → LOB
  carrierId: ObjectId → Carrier
}
```

**Compound Indexes:**
```javascript
{ userId: 1, policyStartDate: -1 }  // For user policy queries
{ policyNumber: 1 }                  // For unique lookups
```

---

## Worker Threads Architecture

### Problem Statement
Node.js is **single-threaded**. The event loop handles one task at a time.

**Example without Worker Threads:**
```javascript
// ❌ BAD - Blocks event loop
app.post('/upload', (req, res) => {
  for (let i = 0; i < 10000; i++) {
    // Process row
    // Save to DB
  }
  res.send('Done'); // Takes 30 seconds!
});
```

During these 30 seconds:
- ❌ No other requests can be processed
- ❌ Server appears hung
- ❌ Users can't login, search, etc.

### Solution: Worker Threads

```
┌─────────────────────────────────────────┐
│          Main Thread                     │
│  1. Receive file upload                 │
│  2. Save to disk                        │
│  3. Spawn Worker Thread ────────┐      │
│  4. Return "Processing..." (200ms)      │
│  5. Continue handling new requests      │
└─────────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────┐
                    │   Worker Thread          │
                    │  1. Connect to MongoDB   │
                    │  2. Read CSV row by row  │
                    │  3. Get/Create entities  │
                    │  4. Insert policies      │
                    │  5. Send progress to main│
                    │  6. Cleanup & exit       │
                    └──────────────────────────┘
```

### Code Flow

**Main Thread (policyController.js):**
```javascript
const worker = new Worker('csvProcessor.worker.js', {
  workerData: { filePath, mongoUri }
});

// Don't wait - return immediately
res.json({ message: 'Processing in background' });

// Listen for updates
worker.on('message', (msg) => {
  if (msg.type === 'progress') {
    console.log(`${msg.processed}/${msg.total}`);
  }
});
```

**Worker Thread (csvProcessor.worker.js):**
```javascript
// Runs in separate thread
async function processFile() {
  await mongoose.connect(mongoUri);
  
  for (const row of rows) {
    await processRow(row);
    
    // Send progress back to main thread
    parentPort.postMessage({
      type: 'progress',
      processed: current,
      total: rows.length
    });
  }
  
  parentPort.postMessage({ type: 'complete' });
}
```

### Benefits
✅ **Non-blocking** - Main thread stays free  
✅ **Progress tracking** - Real-time updates  
✅ **Error isolation** - Worker crash doesn't kill server  
✅ **Scalable** - Can spawn multiple workers  

---

## CPU Monitoring System

### Implementation Details

The `CPUMonitor` class tracks CPU usage every 5 seconds:

```javascript
class CPUMonitor {
  async getCPUUsage() {
    // Measure CPU over 1 second interval
    const cpus = os.cpus();
    
    // Calculate: (totalTick - idle) / totalTick * 100
    return percentageCPU;
  }
  
  start() {
    setInterval(async () => {
      const usage = await this.getCPUUsage();
      
      if (usage >= 70) {
        console.log('🚨 CPU CRITICAL: 72%');
        process.exit(1); // PM2 will restart
      }
    }, 5000);
  }
}
```

### Why Exit on High CPU?

1. **Self-Healing:** Restarting clears memory leaks and stuck processes
2. **PM2 Auto-Restart:** PM2 detects exit and restarts immediately
3. **Prevents Cascade Failure:** Stops server from becoming completely unresponsive

### Flow Diagram

```
CPU at 45% → Continue
CPU at 55% → Log warning
CPU at 68% → Log high usage
CPU at 72% → 🚨 CRITICAL
            ↓
    process.exit(1)
            ↓
    PM2 detects exit
            ↓
    Auto-restart server
            ↓
    Fresh instance (CPU ~10%)
```

---

## Scheduling System

### Architecture

Uses `node-schedule` with MongoDB persistence:

```
┌─────────────────────────────────────────┐
│  POST /api/messages/schedule            │
│  { message, day, time }                 │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  1. Parse date/time                     │
│  2. Create DB record (status: pending)  │
│  3. Schedule job with node-schedule     │
│  4. Store job reference in Map          │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│  At scheduled time:                     │
│  1. Execute callback                    │
│  2. Update DB (status: completed)       │
│  3. Remove from active jobs Map         │
└─────────────────────────────────────────┘
```

### Persistence Across Restarts

**Problem:** Server restarts → all scheduled jobs lost!

**Solution:**
```javascript
// On server startup
async function initializeScheduledJobs() {
  const pending = await ScheduledMessage.find({
    status: 'pending',
    scheduledDate: { $gt: new Date() }
  });
  
  for (const msg of pending) {
    schedule.scheduleJob(msg.scheduledDate, callback);
  }
}
```

---

## API Design

### RESTful Principles

| Method | Endpoint | Purpose | Idempotent |
|--------|----------|---------|------------|
| POST | `/api/policies/upload` | Upload file | ❌ No |
| GET | `/api/policies/search` | Search policies | ✅ Yes |
| GET | `/api/policies/aggregate` | Get stats | ✅ Yes |
| POST | `/api/messages/schedule` | Schedule msg | ❌ No |
| GET | `/api/messages/scheduled` | List msgs | ✅ Yes |
| DELETE | `/api/messages/scheduled/:id` | Cancel | ✅ Yes |

### Response Format

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "count": 10
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["Email is required"]
}
```

---

## Performance Optimizations

### 1. Database Indexes
```javascript
// Text index for fuzzy search
userSchema.index({ firstName: 'text' });

// Compound index for common queries
policySchema.index({ userId: 1, policyStartDate: -1 });
```

### 2. Bulk Operations
```javascript
// ❌ Slow (1000 DB calls)
for (row of rows) {
  await Policy.create(row);
}

// ✅ Fast (1 DB call)
await Policy.insertMany(rows);
```

### 3. Response Compression
```javascript
app.use(compression()); // Reduces payload by 60-80%
```

### 4. Rate Limiting
```javascript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // Max 100 requests per window
});
```

### 5. Connection Pooling
Mongoose automatically manages connection pool (default: 5 connections).

---

## Security Considerations

| Feature | Implementation | Purpose |
|---------|----------------|---------|
| Helmet | `app.use(helmet())` | Security headers |
| CORS | `app.use(cors())` | Prevent unauthorized origins |
| File Validation | Multer filter | Only CSV/XLSX allowed |
| Size Limits | `limits: { fileSize: 10MB }` | Prevent DoS |
| Rate Limiting | 100 req/15min | Prevent abuse |
| Input Validation | Mongoose schemas | Prevent injection |

---

## Scalability Roadmap

### Current Capacity
- **File Size:** 10MB (configurable)
- **Concurrent Uploads:** 1 worker at a time
- **CPU Threshold:** 70%

### Future Enhancements
1. **Worker Pool:** Spawn multiple workers for parallel processing
2. **Queue System:** Use Bull/Redis for job queuing
3. **Horizontal Scaling:** Load balancer + multiple instances
4. **Caching:** Redis for frequently accessed data
5. **File Storage:** S3 instead of local disk

---

## Interview Questions & Answers

**Q1: Why Worker Threads instead of Child Processes?**  
A: Worker Threads share memory with the main thread, making them more efficient for CPU-intensive tasks. Child Processes are better for running separate Node.js scripts.

**Q2: What happens if the database is down during upload?**  
A: The worker thread will fail, log the error, and send an error message to the main thread. The uploaded file is deleted. The user can retry.

**Q3: How do you prevent duplicate policies?**  
A: `policyNumber` has a unique index. Before creating, we check if it exists.

**Q4: What if two uploads have the same email?**  
A: The `getOrCreate` function checks if the user exists by email. If yes, it returns existing ID. If no, creates new user.

**Q5: CPU monitoring - why exit instead of scaling down?**  
A: In a containerized environment (Docker/K8s), restarting is the fastest way to clear memory and restore normal state. PM2 handles the restart automatically.

---

**This architecture is designed for production use with real-world considerations for performance, reliability, and maintainability.**
