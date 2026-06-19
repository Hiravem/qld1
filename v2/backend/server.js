const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const parkingRoutes = require('./routes/parkingRoutes');
const userRoutes = require('./routes/userRoutes');
const { errorHandler } = require('./middleware/errorHandler');
const { FILE_PATH } = require('./database/excelDb');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

async function ensureDatabase() {
  if (!fs.existsSync(FILE_PATH)) {
    console.log('⚠ database.xlsx chưa tồn tại, đang khởi tạo...');
    const { initDatabase } = require('./database/init-database');
    await initDatabase();
  }
}

async function startApp() {
  try {
    await ensureDatabase();
    console.log('✓ Excel database sẵn sàng:', FILE_PATH);

    app.use('/api/parking', parkingRoutes);
    app.use('/api/users', userRoutes);

    app.get('/api/health', (req, res) => {
      res.json({
        status: 'OK',
        version: '2.0.0',
        database: 'excel',
        database_path: FILE_PATH,
        timestamp: new Date(),
      });
    });

    app.use(errorHandler);
    app.use((req, res) => res.status(404).json({ success: false, error: 'Endpoint not found' }));

    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      console.log(`🚀 v2 Backend running on http://localhost:${PORT}`);
      console.log(`   GET  /api/parking          — trạng thái 9 ô đỗ`);
      console.log(`   PUT  /api/parking/:id      — cập nhật thủ công ô đỗ`);
      console.log(`   POST /api/parking/entry    — mô phỏng xe vào (body: rfid_card)`);
      console.log(`   POST /api/parking/exit     — mô phỏng xe ra`);
      console.log(`   POST /api/users/validate-rfid`);
    });
  } catch (error) {
    console.error('❌ Server initialization failed:', error.message);
    process.exit(1);
  }
}

startApp();
