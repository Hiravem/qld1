const db = require('../database/db');

class DeviceController {
  async getAllDevices(req, res, next) {
    try {
      const devices = await db.query('SELECT * FROM devices ORDER BY device_id');
      res.json({ success: true, data: devices });
    } catch (error) {
      next(error);
    }
  }

  async getDeviceById(req, res, next) {
    try {
      const { id } = req.params;
      const devices = await db.query('SELECT * FROM devices WHERE device_id = ?', [id]);
      if (devices.length === 0) {
        return res.status(404).json({ success: false, error: 'Device not found' });
      }
      res.json({ success: true, data: devices[0] });
    } catch (error) {
      next(error);
    }
  }

  async updateDevice(req, res, next) {
    try {
      const { id } = req.params;
      const updates = [];
      const params = [];
      const { name, status, settings } = req.body;

      if (name) {
        updates.push('name = ?');
        params.push(name);
      }
      if (status) {
        updates.push('status = ?');
        params.push(status);
      }
      if (settings !== undefined) {
        updates.push('settings = ?');
        params.push(JSON.stringify(settings));
      }

      if (updates.length === 0) {
        return res.status(400).json({ success: false, error: 'No fields to update' });
      }

      params.push(id);
      const sql = `UPDATE devices SET ${updates.join(', ')} WHERE device_id = ?`;
      await db.execute(sql, params);
      res.json({ success: true, message: 'Device updated' });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DeviceController();
