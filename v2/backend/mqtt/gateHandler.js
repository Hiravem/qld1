const { readExcel } = require('../database/excelDb');
const parkingController = require('../controllers/parkingController');
const userController = require('../controllers/userController');

/**
 * Xử lý tin nhắn quẹt thẻ từ ESP32 → gọi logic Excel trong parkingController.
 * Cổng RFID chỉ gửi UID — không cần biết MySQL hay Excel.
 */
class GateHandler {
  async handleGateRequest(payload) {
    const rfidCard = payload.rfid_card || payload.uid || payload.card;
    const action = payload.action ? String(payload.action).toLowerCase() : null;

    if (!rfidCard) {
      console.warn('⚠ MQTT gate/request thiếu rfid_card:', payload);
      return { success: false, error: 'MISSING_RFID' };
    }

    console.log(`🔐 Gate request: ${rfidCard}${action ? ` (${action})` : ' (auto)'}`);

    if (action === 'exit') return parkingController.handleExit(rfidCard);
    if (action === 'entry') return parkingController.handleEntry(rfidCard);

    // Một cổng duy nhất: quẹt lần 2 = ra bãi nếu đang có phiên active
    const user = await userController.findByRfid(rfidCard);
    if (user) {
      const sessions = await readExcel('parking_sessions');
      const hasActive = sessions.some((s) => s.user_id == user.user_id && !s.exit_time);
      if (hasActive) return parkingController.handleExit(rfidCard);
    }
    return parkingController.handleEntry(rfidCard);
  }

  async handleSensorMessage(payload) {
    if (payload.type === 'RFID_SCAN') {
      return this.handleGateRequest(payload);
    }
    console.warn('⚠ Unknown sensor type:', payload.type);
    return { success: false, error: 'UNKNOWN_TYPE' };
  }
}

module.exports = new GateHandler();
