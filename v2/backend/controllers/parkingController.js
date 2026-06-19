const { readExcel, writeExcel, appendRow } = require('../database/excelDb');
const userController = require('./userController');
const { formatDateTime } = userController;

const HOURLY_RATE = 10000;
const GRACE_PERIOD_MINUTES = 15;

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
      spaces[spaceIndex].entry_time = space_status === 'occupied' ? formatDateTime() : null;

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

  async findFirstFreeSpace() {
    const spaces = await readExcel('parking_spaces');
    return spaces.find((s) => s.space_status === 'free' && !s.is_manual) || null;
  }

  async getNextSessionId() {
    const sessions = await readExcel('parking_sessions');
    if (sessions.length === 0) return 1001;
    const maxId = Math.max(...sessions.map((s) => Number(s.session_id) || 0));
    return maxId + 1;
  }

  calculateFee(entryTime, exitTime) {
    const entry = new Date(entryTime);
    const exit = new Date(exitTime);
    const durationMinutes = Math.max(0, Math.floor((exit - entry) / 60000));
    const billableMinutes = Math.max(0, durationMinutes - GRACE_PERIOD_MINUTES);
    const durationHours = Math.ceil(billableMinutes / 60) || (billableMinutes > 0 ? 1 : 0);
    return durationHours * HOURLY_RATE;
  }

  /**
   * Xử lý quy trình xe vào: xác thực thẻ → cấp ô trống → ghi session → cập nhật ô.
   * Trả về thông tin để gửi lệnh MQTT (nếu có broker).
   */
  async handleEntry(rfidCard) {
    const user = await userController.findByRfid(rfidCard);
    if (!user) {
      return { success: false, error: 'CARD_NOT_FOUND', message: 'Thẻ RFID không hợp lệ' };
    }
    if (!user.is_active) {
      return { success: false, error: 'CARD_INACTIVE', message: 'Thẻ đã bị vô hiệu hóa' };
    }

    const activeSessions = (await readExcel('parking_sessions')).filter(
      (s) => s.user_id == user.user_id && !s.exit_time
    );
    if (activeSessions.length > 0) {
      return { success: false, error: 'ALREADY_PARKED', message: 'Xe đang trong bãi' };
    }

    const freeSpace = await this.findFirstFreeSpace();
    if (!freeSpace) {
      return { success: false, error: 'NO_SPACE', message: 'Bãi xe đã đầy' };
    }

    const now = formatDateTime();
    const sessionId = await this.getNextSessionId();

    const session = {
      session_id: sessionId,
      user_id: user.user_id,
      vehicle_plate: user.vehicle_plate,
      space_id: freeSpace.space_id,
      entry_time: now,
      exit_time: null,
      total_fee: 0,
      payment_status: 'pending',
    };

    await appendRow('parking_sessions', session);

    const spaces = await readExcel('parking_spaces');
    const idx = spaces.findIndex((s) => s.space_id == freeSpace.space_id);
    spaces[idx].space_status = 'occupied';
    spaces[idx].entry_time = now;
    await writeExcel('parking_spaces', spaces);

    return {
      success: true,
      user,
      session,
      space: spaces[idx],
      mqtt: {
        gate: 'open',
        robot: { action: 'MOVE_TO_SPACE', space_number: spaces[idx].space_number },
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

    const now = formatDateTime();
    const session = sessions[activeIdx];
    const totalFee = this.calculateFee(session.entry_time, now);

    sessions[activeIdx] = {
      ...session,
      exit_time: now,
      total_fee: totalFee,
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
      space: spaces[spaceIdx],
      mqtt: {
        gate: 'open',
        robot: { action: 'PICKUP_FROM_SPACE', space_number: spaces[spaceIdx]?.space_number },
      },
    };
  }
}

module.exports = new ParkingController();
