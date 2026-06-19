const mysql = require('mysql2/promise');
const config = require('../config/config');

let pool = null;

class Database {
  static async initialize() {
    pool = await mysql.createPool(config.database);
    console.log('✓ Database pool created');
    await this.createTables();
    await this.seedData();
  }

  static async query(sql, values = []) {
    if (!pool) {
      throw new Error('Database pool is not initialized');
    }
    const [results] = await pool.execute(sql, values);
    return results;
  }

  static async execute(sql, values = []) {
    if (!pool) {
      throw new Error('Database pool is not initialized');
    }
    const conn = await pool.getConnection();
    try {
      const [result] = await conn.execute(sql, values);
      return result;
    } finally {
      conn.release();
    }
  }

  static async createTables() {
    try {
      const conn = await pool.getConnection();

      // USERS table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS users (
          user_id INT PRIMARY KEY AUTO_INCREMENT,
          rfid_card VARCHAR(20) UNIQUE NOT NULL,
          full_name VARCHAR(100) NOT NULL,
          phone VARCHAR(15),
          email VARCHAR(100) UNIQUE,
          vehicle_plate VARCHAR(15) NOT NULL,
          vehicle_type ENUM('Car', 'Motorcycle', 'Truck') NOT NULL,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_rfid (rfid_card)
        )
      `);

      // PARKING_SPACES table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS parking_spaces (
          space_id INT PRIMARY KEY AUTO_INCREMENT,
          space_number INT UNIQUE NOT NULL,
          space_status ENUM('empty', 'occupied', 'maintenance') DEFAULT 'empty',
          current_user_id INT,
          entry_time DATETIME,
          exit_time DATETIME,
          hourly_rate DECIMAL(10,2) DEFAULT 50000,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (current_user_id) REFERENCES users(user_id),
          INDEX idx_status (space_status)
        )
      `);

      // PARKING_SESSIONS table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS parking_sessions (
          session_id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          vehicle_plate VARCHAR(15) NOT NULL,
          space_id INT,
          entry_time DATETIME NOT NULL,
          exit_time DATETIME,
          duration_minutes INT,
          hourly_rate DECIMAL(10,2) DEFAULT 50000,
          total_fee DECIMAL(12,2),
          payment_status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
          payment_method ENUM('cash', 'card', 'digital_wallet'),
          payment_time DATETIME,
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(user_id),
          FOREIGN KEY (space_id) REFERENCES parking_spaces(space_id),
          INDEX idx_user (user_id),
          INDEX idx_status (payment_status),
          INDEX idx_entry (entry_time)
        )
      `);

      // TRANSACTIONS table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS transactions (
          transaction_id INT PRIMARY KEY AUTO_INCREMENT,
          session_id INT NOT NULL,
          user_id INT NOT NULL,
          amount DECIMAL(12,2) NOT NULL,
          payment_method ENUM('cash', 'card', 'digital_wallet') NOT NULL,
          transaction_status ENUM('pending', 'success', 'failed', 'cancelled') DEFAULT 'pending',
          payment_time DATETIME NOT NULL,
          transaction_code VARCHAR(50) UNIQUE,
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (session_id) REFERENCES parking_sessions(session_id),
          FOREIGN KEY (user_id) REFERENCES users(user_id),
          INDEX idx_status (transaction_status),
          INDEX idx_payment_time (payment_time)
        )
      `);

      // RFID_LOGS table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS rfid_logs (
          log_id INT PRIMARY KEY AUTO_INCREMENT,
          rfid_card VARCHAR(20) NOT NULL,
          user_id INT,
          action ENUM('entry', 'exit') NOT NULL,
          scan_time DATETIME NOT NULL,
          is_valid BOOLEAN DEFAULT TRUE,
          reason_if_invalid VARCHAR(100),
          location VARCHAR(50),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(user_id),
          INDEX idx_rfid (rfid_card),
          INDEX idx_scan_time (scan_time)
        )
      `);

      // DEVICE_STATUS table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS device_status (
          device_id INT PRIMARY KEY AUTO_INCREMENT,
          device_name VARCHAR(100) NOT NULL,
          device_status ENUM('online', 'offline', 'error', 'maintenance') DEFAULT 'offline',
          last_heartbeat DATETIME,
          error_message TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_status (device_status)
        )
      `);

      // SYSTEM_CONFIG table
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS system_config (
          config_id INT PRIMARY KEY AUTO_INCREMENT,
          config_key VARCHAR(100) UNIQUE NOT NULL,
          config_value TEXT NOT NULL,
          description VARCHAR(255),
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);

      conn.release();
      console.log('✓ All tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error.message);
    }
  }

  static async seedData() {
    try {
      const conn = await pool.getConnection();

      const [configCount] = await conn.execute('SELECT COUNT(*) as count FROM system_config');
      if (configCount[0].count === 0) {
        await conn.execute(`
          INSERT INTO system_config (config_key, config_value, description) VALUES
          ('HOURLY_RATE', '50000', 'Đơn giá hàng giờ (VNĐ)'),
          ('MAX_SPACES', '9', 'Số lượng ô đỗ tối đa'),
          ('MQTT_BROKER', 'mqtt://mosquitto.local:1883', 'Địa chỉ MQTT Broker'),
          ('MQTT_TOPIC_SENSOR', 'parking/sensor', 'Topic MQTT nhận dữ liệu sensor'),
          ('MQTT_TOPIC_CONTROL', 'parking/control', 'Topic MQTT gửi lệnh điều khiển'),
          ('OPERATING_HOURS_START', '05:00', 'Giờ mở cửa'),
          ('OPERATING_HOURS_END', '23:00', 'Giờ đóng cửa'),
          ('GRACE_PERIOD_MINUTES', '30', 'Thời gian miễn phí (phút)'),
          ('MAX_PARKING_HOURS', '24', 'Thời gian gửi xe tối đa (giờ)')
        `);
        console.log('✓ System config seeded');
      }

      const [spaceCount] = await conn.execute('SELECT COUNT(*) as count FROM parking_spaces');
      if (spaceCount[0].count === 0) {
        for (let i = 1; i <= 9; i++) {
          await conn.execute(
            'INSERT INTO parking_spaces (space_number, space_status, hourly_rate) VALUES (?, ?, ?)',
            [i, 'empty', 50000]
          );
        }
        console.log('✓ Parking spaces seeded (9 slots)');
      }

      const [deviceCount] = await conn.execute('SELECT COUNT(*) as count FROM device_status');
      if (deviceCount[0].count === 0) {
        const devices = [
          'TB6600 Motor Driver',
          'Servo Barrier',
          'IR Sensor Gate',
          'Ultrasonic Sensor',
          'RFID Reader',
          'ESP32 Controller'
        ];
        for (const device of devices) {
          await conn.execute(
            'INSERT INTO device_status (device_name, device_status) VALUES (?, ?)',
            [device, 'offline']
          );
        }
        console.log('✓ Device status seeded');
      }

      const [userCount] = await conn.execute('SELECT COUNT(*) as count FROM users');
      if (userCount[0].count === 0) {
        await conn.execute(
          `INSERT INTO users (rfid_card, full_name, phone, email, vehicle_plate, vehicle_type, is_active) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          ['1234567890', 'Nguyễn Văn A', '0901234567', 'nguyenvana@gmail.com', '11B950.32', 'Car', 1]
        );
        console.log('✓ Test user seeded (RFID: 1234567890)');
      }

      conn.release();
    } catch (error) {
      if (!error.message.includes('Duplicate entry')) {
        console.error('Error seeding data:', error.message);
      }
    }
  }

  static get isConnected() {
    return pool !== null;
  }
}

module.exports = Database;

