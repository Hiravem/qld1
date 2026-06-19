const moment = require('moment');
const { readExcel, writeExcel } = require('../database/excelDb');
const userController = require('./userController');

const HOURLY_RATE = parseInt(process.env.HOURLY_RATE, 10) || 10000;
const GRACE_PERIOD_MINUTES = parseInt(process.env.GRACE_PERIOD_MINUTES, 10) || 15;

function nowFormatted() {
  return moment().format('YYYY-MM-DD HH:mm:ss');
}

class ParkingController {
  async getAllSpaces(req, res, next) {
    try {
      const spaces = await readExcel('parking_spaces');
      spaces.sort((a, b) => a.space_number - b.space_number);
      res.json({ success: true, data: spaces });
    } catch (error) {
      next(error);
    }
  }

  async updateSpace(req, res, next) {
    try {
      const { id } = req.params;
      const { space_status } = req.body;

      if (!space_status) {
        return res.status(400).json({ success: false, error: 'space_status is required' });
      }
      if (!['free', 'occupied'].includes(space_status)) {
        return res.status(400).json({ success: false, error: 'space_status must be free or occupied' });
      }

      const spaces = await readExcel('parking_spaces');
      const spaceIndex = spaces.findIndex((s) => s.space_id == id || s.space_number == id);

      if (spaceIndex === -1) {
        return res.status(404).json({ success: false, error: 'Parking space not found' });
      }

      spaces[spaceIndex].space_status = space_status;
      spaces[spaceIndex].is_manual = 1;
      spaces[spaceIndex].entry_time = space_status === 'occupied' ? nowFormatted() : null;

      await writeExcel('parking_spaces', spaces);

      res.json({ success: true, message: 'Cập nhật trạng thái ô đỗ thành công!', data: spaces[spaceIndex] });
    } catch (error) {
      next(error);
    }
  }

  async getRecentSessions(req, res, next) {
    try {
      const limit = parseInt(req.query.limit, 10) || 10;
      const sessions = await readExcel('parking_sessions');
      const users = await readExcel('users');
      const spaces = await readExcel('parking_spaces');

      const enriched = sessions
        .map((s) => ({
          ...s,
          full_name: users.find((u) => u.user_id == s.user_id)?.full_name || null,
          space_number: spaces.find((sp) => sp.space_id == s.space_id)?.space_number || null,
        }))
        .sort((a, b) => (b.session_id || 0) - (a.session_id || 0))
        .slice(0, limit);

      res.json({ success: true, data: enriched });
    } catch (error) {
      next(error);
    }
  }

  async getActiveSessions(req, res, next) {
    try {
      const sessions = await readExcel('parking_sessions');
      const active = sessions.filter((s) => !s.exit_time);
      res.json({ success: true, data: active });
    } catch (error) {
      next(error);
    }
  }

  async getOccupancyStats(req, res, next) {
    try {
      const spaces = await readExcel('parking_spaces');
      const total = spaces.length;
      const occupied = spaces.filter((s) => s.space_status === 'occupied').length;
      const free = spaces.filter((s) => s.space_status === 'free').length;
      res.json({
        success: true,
        total,
        occupied,
        free,
        occupancy_rate: total ? `${((occupied / total) * 100).toFixed(1)}%` : '0%',
      });
    } catch (error) {
      next(error);
    }
  }

  getNextSessionId(sessions) {
    if (sessions.length === 0) return 1001;
    const maxId = Math.max(...sessions.map((s) => Number(s.session_id) || 0));
    return maxId + 1;
  }

  /**
   * Tính phí gửi xe: đọc entry_time từ Excel, so sánh với giờ hiện tại bằng moment.
   * @param {string} entryTime - Giờ vào từ sheet parking_sessions
   * @param {string|Date} [exitTime] - Giờ ra (mặc định: hiện tại)
   */
  calculateFee(entryTime, exitTime = moment()) {
    const entryMoment = moment(entryTime, 'YYYY-MM-DD HH:mm:ss', true);
    const exitMoment = moment(exitTime);

    if (!entryMoment.isValid()) {
      throw new Error(`entry_time không hợp lệ: ${entryTime}`);
    }

    const durationMinutes = exitMoment.diff(entryMoment, 'minutes');
    const billableMinutes = Math.max(0, durationMinutes - GRACE_PERIOD_MINUTES);
    const durationHours = billableMinutes > 0 ? Math.ceil(billableMinutes / 60) : 0;

    return {
      duration_minutes: durationMinutes,
      billable_minutes: billableMinutes,
      duration_hours: durationHours,
      hourly_rate: HOURLY_RATE,
      grace_period: GRACE_PERIOD_MINUTES,
      total_fee: durationHours * HOURLY_RATE,
    };
  }

  async calculateFeeHandler(req, res, next) {
    try {
      const { entry_time, exit_time } = req.body;
      if (!entry_time) {
        return res.status(400).json({ success: false, error: 'entry_time is required' });
      }
      const fee = this.calculateFee(entry_time, exit_time);
      res.json({ success: true, ...fee });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Quy trình xe vào — đọc/ghi trực tiếp từ Excel (không dùng MySQL).
   */
  async handleEntry(rfidCard) {
    const users = await readExcel('users');
    const rfid = String(rfidCard || '').trim().toUpperCase();
    const user = users.find((u) => String(u.rfid_card || '').trim().toUpperCase() === rfid);

    if (!user) {
      return { success: false, error: 'CARD_NOT_FOUND', message: 'Thẻ RFID không hợp lệ' };
    }
    if (!user.is_active) {
      return { success: false, error: 'CARD_INACTIVE', message: 'Thẻ đã bị vô hiệu hóa' };
    }

    const sessions = await readExcel('parking_sessions');
    const alreadyParked = sessions.find((s) => s.user_id == user.user_id && !s.exit_time);
    if (alreadyParked) {
      return { success: false, error: 'ALREADY_PARKED', message: 'Xe đang trong bãi' };
    }

    const spaces = await readExcel('parking_spaces');
    const freeIndex = spaces.findIndex((s) => s.space_status === 'free');
    if (freeIndex === -1) {
      return { success: false, error: 'NO_SPACE', message: 'Bãi xe đã đầy' };
    }

    const now = nowFormatted();
    const newSession = {
      session_id: this.getNextSessionId(sessions),
      user_id: user.user_id,
      vehicle_plate: user.vehicle_plate,
      space_id: spaces[freeIndex].space_id,
      entry_time: now,
      exit_time: null,
      total_fee: 0,
      payment_status: 'pending',
    };

    sessions.push(newSession);
    await writeExcel('parking_sessions', sessions);

    const updatedSpaces = [...spaces];
    updatedSpaces[freeIndex] = {
      ...updatedSpaces[freeIndex],
      space_status: 'occupied',
      entry_time: now,
    };
    await writeExcel('parking_spaces', updatedSpaces);

    return {
      success: true,
      user,
      session: newSession,
      space: updatedSpaces[freeIndex],
      mqtt: {
        gate: 'open',
        robot: { action: 'MOVE_TO_SPACE', space_number: updatedSpaces[freeIndex].space_number },
      },
    };
  }

  async handleExit(rfidCard) {
    const user = await userController.findByRfid(rfidCard);
    if (!user) {
      return { success: false, error: 'CARD_NOT_FOUND', message: 'Thẻ RFID không hợp lệ' };
    }

    const sessions = await readExcel('parking_sessions');
    const activeIdx = sessions.findIndex((s) => s.user_id == user.user_id && !s.exit_time);
    if (activeIdx === -1) {
      return { success: false, error: 'NO_ACTIVE_SESSION', message: 'Không có phiên gửi xe đang hoạt động' };
    }

    const now = nowFormatted();
    const session = sessions[activeIdx];
    const fee = this.calculateFee(session.entry_time, now);

    sessions[activeIdx] = {
      ...session,
      exit_time: now,
      total_fee: fee.total_fee,
      payment_status: 'completed',
    };
    await writeExcel('parking_sessions', sessions);

    const spaces = await readExcel('parking_spaces');
    const spaceIdx = spaces.findIndex((s) => s.space_id == session.space_id);
    if (spaceIdx !== -1) {
      spaces[spaceIdx].space_status = 'free';
      spaces[spaceIdx].entry_time = null;
      spaces[spaceIdx].is_manual = 0;
      await writeExcel('parking_spaces', spaces);
    }

    return {
      success: true,
      user,
      session: sessions[activeIdx],
      fee,
      space: spaces[spaceIdx],
      mqtt: {
        gate: 'open',
        robot: { action: 'PICKUP_FROM_SPACE', space_number: spaces[spaceIdx]?.space_number },
      },
    };
  }
}

module.exports = new ParkingController();
