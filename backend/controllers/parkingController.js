const db = require('../database/db');
const config = require('../config/config');
const moment = require('moment');

function normalizeSpaceStatus(status) {
  if (status === 'free' || status === 'available') return 'empty';
  return status;
}

class ParkingController {
  async getAllSpaces(req, res, next) {
    try {
      const spaces = await db.query('SELECT * FROM parking_spaces ORDER BY space_number');
      res.json({ success: true, data: spaces });
    } catch (error) {
      next(error);
    }
  }

  async getSpaceById(req, res, next) {
    try {
      const { id } = req.params;
      const spaces = await db.query('SELECT * FROM parking_spaces WHERE space_id = ?', [id]);
      if (spaces.length === 0) {
        return res.status(404).json({ success: false, error: 'Space not found' });
      }
      res.json({ success: true, data: spaces[0] });
    } catch (error) {
      next(error);
    }
  }

  async updateSpace(req, res, next) {
    try {
      const { id } = req.params;
      const space_status = normalizeSpaceStatus(req.body.space_status);
      const allowed = ['empty', 'occupied', 'maintenance'];

      if (!space_status) {
        return res.status(400).json({ success: false, error: 'space_status is required' });
      }
      if (!allowed.includes(space_status)) {
        return res.status(400).json({ success: false, error: `space_status must be one of: ${allowed.join(', ')}` });
      }

      let spaces = await db.query(
        'SELECT space_id, space_number FROM parking_spaces WHERE space_id = ?',
        [id]
      );
      if (spaces.length === 0) {
        spaces = await db.query(
          'SELECT space_id, space_number FROM parking_spaces WHERE space_number = ?',
          [id]
        );
      }
      if (spaces.length === 0) {
        return res.status(404).json({ success: false, error: 'Space not found' });
      }

      const { space_id, space_number } = spaces[0];

      await db.execute(
        'UPDATE parking_spaces SET space_status = ?, updated_at = NOW() WHERE space_id = ?',
        [space_status, space_id]
      );

      const mqttClient = require('../mqtt/mqttClient');
      mqttClient.publishSpaceUpdate(space_number, space_status);

      res.json({ success: true, message: 'Space updated', data: { space_id, space_number, space_status } });
    } catch (error) {
      next(error);
    }
  }

  async getSessionById(req, res, next) {
    try {
      const { id } = req.params;
      const sessions = await db.query('SELECT * FROM parking_sessions WHERE session_id = ?', [id]);
      if (sessions.length === 0) {
        return res.status(404).json({ success: false, error: 'Session not found' });
      }
      res.json({ success: true, data: sessions[0] });
    } catch (error) {
      next(error);
    }
  }

  async getActiveSessions(req, res, next) {
    try {
      const sessions = await db.query(
        `SELECT ps.*, u.full_name, u.vehicle_plate, u.rfid_card, sp.space_number 
         FROM parking_sessions ps 
         JOIN users u ON ps.user_id = u.user_id 
         LEFT JOIN parking_spaces sp ON ps.space_id = sp.space_id
         WHERE ps.exit_time IS NULL 
         ORDER BY ps.entry_time DESC`
      );
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }

  async getSessionsByUser(req, res, next) {
    try {
      const { userId } = req.params;
      const sessions = await db.query(
        'SELECT * FROM parking_sessions WHERE user_id = ? ORDER BY entry_time DESC',
        [userId]
      );
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }

  async getAvailableSpaces(req, res, next) {
    try {
      const spaces = await db.query('SELECT COUNT(*) AS available FROM parking_spaces WHERE space_status = ?', ['empty']);
      res.json({ success: true, available: spaces[0]?.available ?? 0 });
    } catch (error) {
      next(error);
    }
  }

  async getOccupancyStats(req, res, next) {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN space_status = 'occupied' THEN 1 ELSE 0 END) as occupied,
          SUM(CASE WHEN space_status = 'empty' THEN 1 ELSE 0 END) as empty,
          SUM(CASE WHEN space_status = 'maintenance' THEN 1 ELSE 0 END) as maintenance
        FROM parking_spaces
      `);
      res.json({
        success: true,
        total: stats.total,
        occupied: stats.occupied || 0,
        empty: stats.empty || 0,
        maintenance: stats.maintenance || 0,
        occupancy_rate: ((stats.occupied || 0) / stats.total * 100).toFixed(2) + '%'
      });
    } catch (error) {
      next(error);
    }
  }

  async calculateFee(req, res, next) {
    try {
      const { entry_time, exit_time } = req.body;
      if (!entry_time || !exit_time) {
        return res.status(400).json({ success: false, error: 'Missing entry_time or exit_time' });
      }

      const entryMoment = moment(entry_time);
      const exitMoment = moment(exit_time);
      const durationMinutes = exitMoment.diff(entryMoment, 'minutes');
      
      // Apply grace period
      const gracePeriod = config.parking.gracePeriod;
      const billableMinutes = Math.max(0, durationMinutes - gracePeriod);
      const durationHours = Math.ceil(billableMinutes / 60);
      const totalFee = durationHours * config.parking.hourlyRate;

      res.json({
        success: true,
        duration_minutes: durationMinutes,
        billable_minutes: billableMinutes,
        duration_hours: durationHours,
        grace_period: gracePeriod,
        hourly_rate: config.parking.hourlyRate,
        total_fee: totalFee
      });
    } catch (error) {
      next(error);
    }
  }

  async getRecentSessions(req, res, next) {
    try {
      const limit = req.query.limit || 10;
      const sessions = await db.query(
        `SELECT ps.*, u.full_name, u.vehicle_plate, sp.space_number 
         FROM parking_sessions ps 
         JOIN users u ON ps.user_id = u.user_id 
         LEFT JOIN parking_spaces sp ON ps.space_id = sp.space_id
         ORDER BY ps.created_at DESC 
         LIMIT ?`,
        [parseInt(limit)]
      );
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ParkingController();
