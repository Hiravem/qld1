/**
 * API Routes cho Frontend — mọi request đọc/ghi qua Controller → Excel.
 * Base path: /api/parking
 */
const express = require('express');
const router = express.Router();
const parkingController = require('../controllers/parkingController');

// GET /api/parking — sơ đồ 9 ô (Frontend polling)
router.get('/', parkingController.getAllSpaces.bind(parkingController));

// GET /api/parking/stats — thống kê trống/đầy
router.get('/stats', parkingController.getOccupancyStats.bind(parkingController));

// GET /api/parking/sessions/recent — nhật ký hoạt động
router.get('/sessions/recent', parkingController.getRecentSessions.bind(parkingController));

// GET /api/parking/sessions/active — xe đang gửi
router.get('/sessions/active', parkingController.getActiveSessions.bind(parkingController));

// POST /api/parking/calculate-fee — tính phí thử
router.post('/calculate-fee', parkingController.calculateFeeHandler.bind(parkingController));

// POST /api/parking/entry — mô phỏng xe vào (không qua MQTT)
router.post('/entry', async (req, res, next) => {
  try {
    const { rfid_card } = req.body;
    const result = await parkingController.handleEntry(rfid_card);
    if (!result.success) return res.status(400).json(result);

    const mqttClient = require('../mqtt/mqttClient');
    mqttClient.publishGateResponse(result);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

// POST /api/parking/exit — mô phỏng xe ra
router.post('/exit', async (req, res, next) => {
  try {
    const { rfid_card } = req.body;
    const result = await parkingController.handleExit(rfid_card);
    if (!result.success) return res.status(400).json(result);

    const mqttClient = require('../mqtt/mqttClient');
    mqttClient.publishGateResponse(result);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

// PUT /api/parking/:id — ghi đè thủ công từ Dashboard (id = space_id hoặc space_number)
router.put('/:id', parkingController.updateSpace.bind(parkingController));

module.exports = router;
