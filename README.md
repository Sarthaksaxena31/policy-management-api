# Policy Management API

A Node.js REST API for managing insurance policies with background file processing and scheduled tasks.

## Features

- Upload and process CSV/XLSX files with policy data
- Search policies by username
- Get aggregated policy statistics
- Schedule messages with date/time
- CPU monitoring with auto-restart
- Background processing using Worker Threads

## Tech Stack

- Node.js + Express
- MongoDB
- Worker Threads for file processing
- PM2 for production deployment

## Installation

```bash
npm install
```

## Setup

1. Make sure MongoDB is running:
```bash
# macOS
brew services start mongodb-community

# Docker
docker run -d -p 27017:27017 mongo
```

2. Copy environment config:
```bash
cp .env.example .env
```

3. Start the server:
```bash
# Development
npm run dev

# Production
npm run pm2:start
```

Server runs on `http://localhost:5000`

## API Endpoints

### Upload Policy Data
```
POST /api/policies/upload
Content-Type: multipart/form-data

Body: { file: <CSV/XLSX file> }
```

### Search Policies
```
GET /api/policies/search?username=John
```

### Get Aggregated Data
```
GET /api/policies/aggregate
```

### Schedule Message
```
POST /api/messages/schedule
Content-Type: application/json

{
  "message": "Reminder text",
  "day": "2026-01-20",
  "time": "14:30"
}
```

### List Scheduled Messages
```
GET /api/messages/scheduled
```

### Cancel Message
```
DELETE /api/messages/scheduled/:id
```

## CSV Format

The upload endpoint expects CSV files with these columns:

```
agent_name, first_name, dob, address, phone_number, state, zip_code, 
email, gender, user_type, account_name, category_name, company_name, 
policy_number, policy_start_date, policy_end_date
```

Sample file included: `sample-policies.csv`

## Database Schema

- **Agent** - Insurance agents
- **User** - Policy holders
- **Account** - User accounts
- **LOB** - Line of Business (category)
- **Carrier** - Insurance companies
- **Policy** - Main policy data (references above)
- **ScheduledMessage** - Scheduled tasks

## Worker Threads

Large file uploads are processed in background worker threads to keep the server responsive. The API returns immediately while processing continues asynchronously.

## CPU Monitoring

The server monitors CPU usage and restarts automatically if it exceeds 70% (configurable in `.env`).

## PM2 Commands

```bash
npm run pm2:start    # Start
npm run pm2:stop     # Stop
npm run pm2:restart  # Restart
npm run pm2:logs     # View logs
pm2 monit            # Monitor
```

## Environment Variables

```
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/policy_management
CPU_THRESHOLD=70
CPU_CHECK_INTERVAL=5000
MAX_FILE_SIZE=10485760
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
UPLOAD_DIR=./uploads
```

## Testing

Import `Postman_Collection.json` into Postman for API testing.

Or use curl:

```bash
# Upload file
curl -X POST http://localhost:5000/api/policies/upload \
  -F "file=@sample-policies.csv"

# Search
curl "http://localhost:5000/api/policies/search?username=Alice"

# Aggregate
curl http://localhost:5000/api/policies/aggregate
```

## Troubleshooting

**MongoDB connection error:**
```bash
brew services restart mongodb-community
```

**Port in use:**
```bash
lsof -ti:5000 | xargs kill -9
```

## License

MIT
