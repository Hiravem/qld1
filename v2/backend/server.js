const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const parkingRoutes = require('./routes/parkingRoutes');
const userRoutes = require('./routes/userRoutes');
const mqttClient = require('./mqtt/mqttClient');
const { errorHandler } = require('./middleware/errorHandler');
const { FILE_PATH } = require('./database/excelDb');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..')));

async function ensureDatabase() {
  if (!fs.existsSync(FILE_PATH)) {
    console.log('⚠ database.xlsx chưa tồn tại, đang khởi tạo...');
    const { initDatabase } = require('./database/init-database');
    await initDatabase();
  }
}

async function connectMqtt() {
  const required = process.env.MQTT_REQUIRED === 'true';
  try {
    await mqttClient.connect();
  } catch (error) {
    console.warn(`⚠ MQTT: ${error.message}`);
    if (required) throw error;
    console.warn('   API vẫn chạy — khởi động Mosquitto: v2/mosquitto/scripts/start-mosquitto.bat');
  }
}

async function startApp() {
  try {
    await ensureDatabase();
    console.log('✓ Excel database:', FILE_PATH);

    await connectMqtt();

    app.use('/api/parking', parkingRoutes);
    app.use('/api/users', userRoutes);

    app.get('/api/health', (req, res) => {
      res.json({
        status: 'OK',
        version: '2.0.0',
        database: 'excel',
        database_path: FILE_PATH,
        mqtt: mqttClient.isConnected ? 'connected' : 'disconnected',
        mqtt_broker: process.env.MQTT_BROKER || 'mqtt://127.0.0.1:1883',
        timestamp: new Date(),
      });
    });

    app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '..', 'index.html'));
    });

    app.use(errorHandler);
    app.use((req, res) => res.status(404).json({ success: false, error: 'Endpoint not found' }));

    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      console.log(`🚀 v2 Backend → http://localhost:${PORT}`);
      console.log(`📊 Frontend → http://localhost:${PORT}/`);
      console.log('   GET  /api/parking');
      console.log('   PUT  /api/parking/:id');
      console.log('   POST /api/parking/entry | /exit');
      console.log('   MQTT parking/gate/request → Excel → device/robot control');
    });
  } catch (error) {
    console.error('❌ Server initialization failed:', error.message);
    process.exit(1);
  }
}

startApp();
