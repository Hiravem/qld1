const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const db = require('./database/db');
const mqttClient = require('./mqtt/mqttClient');
const userRoutes = require('./routes/users');
const parkingRoutes = require('./routes/parking');
const transactionRoutes = require('./routes/transactions');
const deviceRoutes = require('./routes/devices');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from parent directory
app.use(express.static(path.join(__dirname, '..')));

async function startApp() {
  try {
    await db.initialize();
    console.log('✓ Database connected');

    await mqttClient.connect();
    console.log('✓ MQTT client connected');

    app.use('/api/users', userRoutes);
    app.use('/api/parking', parkingRoutes);
    app.use('/api/transactions', transactionRoutes);
    app.use('/api/devices', deviceRoutes);

    app.get('/api/health', (req, res) => {
      res.json({
        status: 'OK',
        timestamp: new Date(),
        database: db.isConnected ? 'connected' : 'disconnected',
        mqtt: mqttClient.isConnected ? 'connected' : 'disconnected'
      });
    });

    // Serve index.html for root path
    app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '..', 'index.html'));
    });

    app.use(errorHandler);
    app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }));

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Frontend: http://localhost:${PORT}/`);
      console.log(`🔌 API: http://localhost:${PORT}/api`);
      console.log(`❤️ Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('❌ Server initialization failed:', error.message);
    process.exit(1);
  }
}

startApp();

