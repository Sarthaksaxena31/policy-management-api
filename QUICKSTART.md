# 🚀 Quick Start Guide

## Step 1: Install MongoDB

### macOS (Homebrew)
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

### Windows
Download from: https://www.mongodb.com/try/download/community

### Docker
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## Step 2: Verify MongoDB is Running
```bash
mongosh
# Should connect successfully
```

## Step 3: Install Dependencies
```bash
npm install
```

## Step 4: Start the Server

### Development Mode
```bash
npm run dev
```

### Production Mode (with PM2)
```bash
# Install PM2 globally
npm install -g pm2

# Start server
npm run pm2:start

# Monitor
pm2 monit
```

## Step 5: Test the API

### Using cURL

**1. Upload Sample CSV:**
```bash
curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"
```

**2. Search Policies:**
```bash
curl "http://localhost:5000/api/policies/search?username=Alice"
```

**3. Get Aggregated Data:**
```bash
curl http://localhost:5000/api/policies/aggregate
```

**4. Schedule a Message:**
```bash
curl -X POST http://localhost:5000/api/messages/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test scheduled message",
    "day": "2026-01-20",
    "time": "15:00"
  }'
```

### Using Postman
Import `Postman_Collection.json` into Postman and test all endpoints.

## Step 6: Monitor CPU

The server automatically monitors CPU usage. To simulate high CPU:

```javascript
// Create a file called cpu-stress-test.js
while(true) {
  Math.random() * Math.random();
}
```

Run it:
```bash
node cpu-stress-test.js
```

Watch the server logs - it should restart when CPU hits 70%.

## 📊 What to Expect

### After Upload
```
✅ MongoDB Connected
🔄 Starting worker thread to process CSV file...
📊 Progress: 5/12 rows processed
📊 Progress: 10/12 rows processed
✅ File processing completed!
   Total: 12
   Success: 12
   Failed: 0
```

### CPU Monitoring
```
🔍 CPU monitoring started (Threshold: 70%, Interval: 5000ms)
⚡ [3:45:20 PM] CPU Usage: 55%
⚡ [3:45:25 PM] CPU Usage: 68%
🚨 [3:45:30 PM] CPU USAGE CRITICAL: 72%
🔄 Restarting server due to high CPU usage...
```

### Scheduled Messages
```
📅 Initializing 3 pending scheduled messages...
   ✓ Scheduled: Policy renewal reminder at 2026-01-20T14:30:00.000Z
⏰ Executing scheduled message: 65a1b2c3d4e5f6g7h8i9j0k1
✅ Message inserted: "Policy renewal reminder"
```

## 🐛 Troubleshooting

### Port 5000 Already in Use
```bash
lsof -ti:5000 | xargs kill -9
```

### MongoDB Connection Failed
```bash
# Check if MongoDB is running
brew services list

# Restart MongoDB
brew services restart mongodb-community
```

### Worker Thread Not Processing
- Check file format matches the expected CSV structure
- Ensure file size is under 10MB
- Check server logs for detailed errors

## 🎯 Next Steps

1. ✅ Test all endpoints with Postman
2. ✅ Upload your own CSV/XLSX files
3. ✅ Monitor CPU behavior
4. ✅ Test scheduled messages
5. ✅ Read the main README.md for detailed documentation

## 📧 Support

If you encounter issues, check:
- Node.js version (v16+)
- MongoDB connection
- Server logs in console or `logs/` folder

---

**Happy coding! 🎉**
