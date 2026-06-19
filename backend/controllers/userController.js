const db = require('../database/db');

class UserController {
  async validateRFID(req, res, next) {
    try {
      const { rfid_card } = req.body;
      if (!rfid_card) {
        return res.status(400).json({ success: false, error: 'RFID required' });
      }

      const users = await db.query('SELECT user_id, full_name, rfid_card, is_active FROM users WHERE rfid_card = ?', [rfid_card]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, valid: false, message: 'Card not found' });
      }

      const user = users[0];
      if (!user.is_active) {
        return res.status(403).json({ success: false, valid: false, message: 'User inactive' });
      }

      res.json({ success: true, valid: true, user_id: user.user_id, name: user.full_name });
    } catch (error) {
      next(error);
    }
  }

  async getUserById(req, res, next) {
    try {
      const { id } = req.params;
      const users = await db.query('SELECT user_id, full_name, phone, email, vehicle_plate, vehicle_type, is_active, created_at FROM users WHERE user_id = ?', [id]);
      if (users.length === 0) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }
      res.json({ success: true, data: users[0] });
    } catch (error) {
      next(error);
    }
  }

  async createUser(req, res, next) {
    try {
      const { rfid_card, full_name, phone, email, vehicle_plate, vehicle_type } = req.body;
      if (!rfid_card || !full_name || !vehicle_plate) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
      }

      const result = await db.execute(
        'INSERT INTO users (rfid_card, full_name, phone, email, vehicle_plate, vehicle_type, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, NOW())',
        [rfid_card, full_name, phone, email, vehicle_plate, vehicle_type]
      );

      res.status(201).json({ success: true, message: 'User created', user_id: result.insertId });
    } catch (error) {
      next(error);
    }
  }

  async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      const updates = [];
      const values = [];

      if (req.body.full_name) {
        updates.push('full_name = ?');
        values.push(req.body.full_name);
      }
      if (req.body.phone) {
        updates.push('phone = ?');
        values.push(req.body.phone);
      }
      if (req.body.email) {
        updates.push('email = ?');
        values.push(req.body.email);
      }
      if (req.body.vehicle_plate) {
        updates.push('vehicle_plate = ?');
        values.push(req.body.vehicle_plate);
      }
      if (req.body.vehicle_type) {
        updates.push('vehicle_type = ?');
        values.push(req.body.vehicle_type);
      }
      if (req.body.is_active !== undefined) {
        updates.push('is_active = ?');
        values.push(req.body.is_active ? 1 : 0);
      }

      if (updates.length === 0) {
        return res.status(400).json({ success: false, error: 'No fields to update' });
      }

      values.push(id);
      const query = `UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE user_id = ?`;
      await db.execute(query, values);

      res.json({ success: true, message: 'User updated' });
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(req, res, next) {
    try {
      const { id } = req.params;
      await db.execute('UPDATE users SET is_active = 0, updated_at = NOW() WHERE user_id = ?', [id]);
      res.json({ success: true, message: 'User deleted' });
    } catch (error) {
      next(error);
    }
  }

  async getAllUsers(req, res, next) {
    try {
      const users = await db.query('SELECT user_id, full_name, phone, email, vehicle_plate, vehicle_type, is_active, created_at FROM users ORDER BY created_at DESC');
      res.json({ success: true, data: users });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
