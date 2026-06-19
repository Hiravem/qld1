const { readExcel } = require('../database/excelDb');
const moment = require('moment');

class UserController {
  /**
   * Tra cứu user từ sheet users bằng mã RFID (thay cho SELECT MySQL).
   */
  async findByRfid(rfidCard) {
    const users = await readExcel('users');
    const rfid = String(rfidCard || '').trim().toUpperCase();
    return users.find((u) => String(u.rfid_card || '').trim().toUpperCase() === rfid) || null;
  }

  async validateRFID(req, res, next) {
    try {
      const { rfid_card } = req.body;
      if (!rfid_card) {
        return res.status(400).json({ success: false, error: 'rfid_card is required' });
      }

      const users = await readExcel('users');
      const user = users.find(
        (u) => String(u.rfid_card || '').trim().toUpperCase() === String(rfid_card).trim().toUpperCase()
      );

      if (!user) {
        return res.status(404).json({ success: false, valid: false, message: 'Thẻ không tồn tại' });
      }
      if (!user.is_active) {
        return res.status(403).json({ success: false, valid: false, message: 'Thẻ đã bị vô hiệu hóa' });
      }

      res.json({
        success: true,
        valid: true,
        user_id: user.user_id,
        full_name: user.full_name,
        vehicle_plate: user.vehicle_plate,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllUsers(req, res, next) {
    try {
      const users = await readExcel('users');
      res.json({ success: true, data: users });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
