const Database = require('../database/db');

class ParkingHandler {
  async handleSlotUpdate(payload) {
    const { space_number, status } = payload;

    try {
      console.log(`🅿️ Slot ${space_number} update: ${status}`);

      const dbStatus = (status === 'free' || status === 'empty') ? 'empty'
        : status === 'maintenance' ? 'maintenance' : 'occupied';

      // Update parking space status
      await Database.execute(
        'UPDATE parking_spaces SET space_status = ? WHERE space_number = ?',
        [dbStatus, space_number]
      );

      console.log(`✅ Space ${space_number} updated to ${dbStatus}`);

      const mqttClient = require('./mqttClient');
      mqttClient.publishSpaceUpdate(space_number, dbStatus);
    } catch (error) {
      console.error('Error handling slot update:', error.message);
    }
  }

  async handleEmergencyStop(payload) {
    try {
      console.log('🚨 Emergency stop activated');

      // Stop all motors
      const mqttClient = require('./mqttClient');
      mqttClient.sendControlCommand('motor', 'stop');
      mqttClient.sendControlCommand('gate', 'close');

      // Log emergency event
      await Database.execute(
        'INSERT INTO device_status (device_name, device_status, error_message) VALUES (?, ?, ?)',
        ['Emergency System', 'error', 'Emergency stop activated at ' + new Date().toISOString()]
      );

      console.log('✅ Emergency stop executed');
    } catch (error) {
      console.error('Error handling emergency stop:', error.message);
    }
  }

  async getAllSpaces() {
    try {
      const spaces = await Database.query('SELECT * FROM parking_spaces ORDER BY space_number');
      return spaces;
    } catch (error) {
      console.error('Error fetching spaces:', error.message);
      return [];
    }
  }

  async getSpaceStatus() {
    try {
      const [result] = await Database.query(`
        SELECT 
          COUNT(*) as total_spaces,
          SUM(CASE WHEN space_status = 'empty' THEN 1 ELSE 0 END) as empty_spaces,
          SUM(CASE WHEN space_status = 'occupied' THEN 1 ELSE 0 END) as occupied_spaces,
          SUM(CASE WHEN space_status = 'maintenance' THEN 1 ELSE 0 END) as maintenance_spaces
        FROM parking_spaces
      `);
      return result;
    } catch (error) {
      console.error('Error getting space status:', error.message);
      return null;
    }
  }
}

module.exports = new ParkingHandler();
