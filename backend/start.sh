#!/bin/bash

echo "🚀 Smart Parking System - Quick Start Guide"
echo "==========================================="
echo ""

# Check if backend is running
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not installed. Please install Node.js first."
    exit 1
fi
echo "✅ Node.js: $(node -v)"

# Check MySQL
if ! command -v mysql &> /dev/null; then
    echo "⚠️ MySQL client not found. Make sure MySQL server is running."
fi

# Check npm dependencies
cd backend
if [ ! -d "node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    npm install
fi

# Check .env file
if [ ! -f ".env" ]; then
    echo "⚠️ .env file not found. Creating from template..."
    cat > .env << EOF
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=parking_db
MQTT_BROKER=mqtt://mosquitto.local:1883
API_BASE_URL=http://localhost:3000
JWT_SECRET=parking-system-secret-key-2026
HOURLY_RATE=50000
MAX_SPACES=9
GRACE_PERIOD_MINUTES=30
EOF
    echo "✅ .env created. Please update with your database credentials."
fi

echo ""
echo "🚀 Starting Backend Server..."
echo "=========================================="
echo "Server will start on: http://localhost:3000"
echo "Frontend: http://localhost:3000/index.html"
echo "Database: parking_db"
echo "MQTT Broker: mqtt://mosquitto.local:1883"
echo ""
echo "📝 Make sure these are running before continuing:"
echo "   1. MySQL Server (port 3306)"
echo "   2. Mosquitto MQTT Broker (port 1883, 9001)"
echo ""
echo "Type CTRL+C to stop the server"
echo "=========================================="
echo ""

npm run dev
