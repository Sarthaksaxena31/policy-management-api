#!/bin/bash

# Setup script for Policy Management API

echo "🚀 Policy Management API - Setup Script"
echo "========================================"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created"
else
    echo "⚠️  .env file already exists"
fi

echo ""

# Check if MongoDB is running
echo "🔍 Checking MongoDB connection..."
if mongosh --eval "db.version()" --quiet > /dev/null 2>&1; then
    echo "✅ MongoDB is running"
else
    echo "❌ MongoDB is not running"
    echo ""
    echo "To start MongoDB:"
    echo "  macOS: brew services start mongodb-community"
    echo "  Docker: docker run -d -p 27017:27017 --name mongodb mongo:latest"
    echo ""
fi

echo ""

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p uploads logs
echo "✅ Directories created"

echo ""

# Check Node.js version
echo "🔍 Checking Node.js version..."
NODE_VERSION=$(node --version)
echo "   Installed: $NODE_VERSION"

REQUIRED_VERSION="v16.0.0"
if [[ "$NODE_VERSION" > "$REQUIRED_VERSION" ]] || [[ "$NODE_VERSION" == "$REQUIRED_VERSION" ]]; then
    echo "✅ Node.js version is compatible"
else
    echo "⚠️  Node.js v16+ is recommended"
fi

echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
else
    echo "✅ Dependencies already installed"
fi

echo ""
echo "========================================"
echo "✅ Setup Complete!"
echo ""
echo "Next steps:"
echo "  1. Verify MongoDB is running"
echo "  2. Start the server: npm run dev"
echo "  3. Test the API: curl http://localhost:5000/health"
echo ""
echo "📚 Documentation:"
echo "  • README.md - Complete guide"
echo "  • QUICKSTART.md - Quick start"
echo "  • TESTING.md - Testing guide"
echo ""
