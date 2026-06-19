const { readExcel } = require('../database/excelDb');

function normalizeRfid(rfid) {
  return String(rfid || '').trim().toUpperCase();
}

function formatDateTime(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

class UserController {
  async findByRfid(rfidCard) {
    const users = await readExcel('users');
    const rfid = normalizeRfid(rfidCard);
    return users.find((u) => normalizeRfid(u.rfid_card) === rfid) || null;
  }

  async validateRFID(req, res, next) {
    try {
      const { rfid_card } = req.body;
      if (!rfid_card) {
        return res.status(400).json({ success: false, error: 'rfid_card is required' });
      }

      const user = await this.findByRfid(rfid_card);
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
module.exports.formatDateTime = formatDateTime;
module.exports.normalizeRfid = normalizeRfid;
