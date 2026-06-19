const Database = require('../database/db');
const config = require('../config/config');
const moment = require('moment');

class RFIDHandler {
  async handleRFIDScan(payload) {
    const { rfid_card, gate_id, action = gate_id === 'IN_GATE' ? 'entry' : 'exit' } = payload;

    try {
      console.log(`🔐 Processing RFID: ${rfid_card} at ${gate_id}`);

      const [user] = await Database.query(
        'SELECT user_id, vehicle_plate, full_name, rfid_card FROM users WHERE rfid_card = ? AND is_active = 1',
        [rfid_card]
      );

      if (!user) {
        console.warn(`❌ Invalid RFID: ${rfid_card}`);
        await Database.execute(
          'INSERT INTO rfid_logs (rfid_card, action, scan_time, is_valid, reason_if_invalid, location) VALUES (?, ?, NOW(), ?, ?, ?)',
          [rfid_card, action, false, 'User not found or inactive', gate_id]
        );
        return;
      }

      const { user_id, vehicle_plate, full_name, rfid_card: card } = user;

      await Database.execute(
        'INSERT INTO rfid_logs (rfid_card, user_id, action, scan_time, is_valid, location) VALUES (?, ?, ?, NOW(), ?, ?)',
        [card, user_id, action, true, gate_id]
      );

      if (action === 'entry') {
        await this.handleEntry({ user_id, vehicle_plate, full_name, rfid_card: card });
      } else {
        await this.handleExit({ user_id, full_name, rfid_card: card, vehicle_plate });
      }
    } catch (error) {
      console.error('Error handling RFID scan:', error.message);
    }
  }

  async handleEntry({ user_id, vehicle_plate, full_name, rfid_card }) {
    try {
      const [emptySpace] = await Database.query(
        'SELECT space_id, space_number FROM parking_spaces WHERE space_status = ? ORDER BY space_number LIMIT 1',
        ['empty']
      );

      if (!emptySpace) {
        console.warn('❌ No empty parking space available');
        return;
      }

      const { space_id, space_number } = emptySpace;

      const result = await Database.execute(
        `INSERT INTO parking_sessions (user_id, vehicle_plate, space_id, entry_time, hourly_rate, payment_status) 
         VALUES (?, ?, ?, NOW(), ?, ?)`,
        [user_id, vehicle_plate, space_id, config.parking.hourlyRate, 'pending']
      );

      await Database.execute(
        'UPDATE parking_spaces SET space_status = ?, current_user_id = ?, entry_time = NOW() WHERE space_id = ?',
        ['occupied', user_id, space_id]
      );

      console.log(`✅ Vehicle entered: Space ${space_number}, Session ID: ${result.insertId}`);

      const mqttClient = require('./mqttClient');
      mqttClient.sendControlCommand('gate', 'open');
      mqttClient.sendControlCommand('motor', `raise_to_space_${space_number}`);

      const entryTime = new Date().toISOString();
      mqttClient.publishSpaceUpdate(space_number, 'occupied', {
        user: { full_name, vehicle_plate, rfid_card, entry_time: entryTime }
      });
      mqttClient.publishEvent({
        type: 'RFID_ENTRY',
        space_number,
        session_id: result.insertId,
        user: { full_name, vehicle_plate, rfid_card, entry_time: entryTime }
      });
    } catch (error) {
      console.error('Error handling entry:', error.message);
    }
  }

  async handleExit({ user_id, full_name, rfid_card, vehicle_plate }) {
    try {
      const [session] = await Database.query(
        `SELECT session_id, space_id, entry_time, hourly_rate FROM parking_sessions 
         WHERE user_id = ? AND exit_time IS NULL ORDER BY entry_time DESC LIMIT 1`,
        [user_id]
      );

      if (!session) {
        console.warn(`❌ No active session found for user ${user_id}`);
        return;
      }

      const { session_id, space_id, entry_time, hourly_rate } = session;

      const exitTime = moment();
      const entryMoment = moment(entry_time);
      const durationMinutes = exitTime.diff(entryMoment, 'minutes');

      const gracePeriod = config.parking.gracePeriod;
      const billableMinutes = Math.max(0, durationMinutes - gracePeriod);
      const billableHours = Math.ceil(billableMinutes / 60);
      const totalFee = billableHours * hourly_rate;

      await Database.execute(
        `UPDATE parking_sessions 
         SET exit_time = NOW(), duration_minutes = ?, total_fee = ?, payment_status = ?, payment_method = ?, payment_time = NOW() 
         WHERE session_id = ?`,
        [durationMinutes, totalFee, 'paid', 'card', session_id]
      );

      await Database.execute(
        `INSERT INTO transactions (session_id, user_id, amount, payment_method, transaction_status, payment_time) 
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [session_id, user_id, totalFee, 'card', 'success']
      );

      const [space] = await Database.query('SELECT space_number FROM parking_spaces WHERE space_id = ?', [space_id]);
      await Database.execute(
        'UPDATE parking_spaces SET space_status = ?, current_user_id = NULL, exit_time = NOW() WHERE space_id = ?',
        ['empty', space_id]
      );

      console.log(`✅ Vehicle exited: Space ${space.space_number}, Fee: ${totalFee}đ, Session ID: ${session_id}`);

      const mqttClient = require('./mqttClient');
      mqttClient.sendControlCommand('motor', 'lower_floor');
      mqttClient.sendControlCommand('gate', 'open');

      mqttClient.publishSpaceUpdate(space.space_number, 'empty');
      mqttClient.publishEvent({
        type: 'RFID_EXIT',
        space_number: space.space_number,
        session_id,
        duration_minutes: durationMinutes,
        total_fee: totalFee,
        user: { full_name, vehicle_plate, rfid_card, entry_time }
      });
    } catch (error) {
      console.error('Error handling exit:', error.message);
    }
  }
}

module.exports = new RFIDHandler();
