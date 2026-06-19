/**
 * Mô phỏng xe vào / ra qua MQTT (giống nút trên giao diện web)
 *
 * Usage:
 *   node simulate-mqtt.js entry
 *   node simulate-mqtt.js exit
 *   node simulate-mqtt.js entry 1234567890
 */

require('dotenv').config();
const mqtt = require('mqtt');

const action = (process.argv[2] || 'entry').toLowerCase();
const rfidCard = process.argv[3] || '1234567890';
const broker = process.env.MQTT_BROKER || 'mqtt://127.0.0.1:1883';

const gateMap = {
  entry: 'IN_GATE',
  in: 'IN_GATE',
  exit: 'OUT_GATE',
  out: 'OUT_GATE'
};

const gateId = gateMap[action];
if (!gateId) {
  console.error('Usage: node simulate-mqtt.js [entry|exit] [rfid_card]');
  process.exit(1);
}

const payload = {
  type: 'RFID_SCAN',
  rfid_card: rfidCard,
  gate_id: gateId,
  timestamp: new Date().toISOString()
};

const client = mqtt.connect(broker, {
  connectTimeout: 5000,
  reconnectPeriod: 0
});

const timeout = setTimeout(() => {
  console.error('❌ Không kết nối được MQTT broker:', broker);
  console.error('   Hãy chạy Mosquitto (port 1883) và backend trước.');
  client.end(true);
  process.exit(1);
}, 6000);

client.on('connect', () => {
  clearTimeout(timeout);
  client.publish('parking/sensor', JSON.stringify(payload), { qos: 1 }, (err) => {
    if (err) {
      console.error('❌ Publish thất bại:', err.message);
      process.exit(1);
    }
    const label = gateId === 'IN_GATE' ? 'VÀO' : 'RA';
    console.log(`✅ Đã gửi mô phỏng xe ${label}`);
    console.log('   Topic: parking/sensor');
    console.log('   Payload:', JSON.stringify(payload, null, 2));
    client.end();
    process.exit(0);
  });
});

client.on('error', (err) => {
  clearTimeout(timeout);
  console.error('❌ MQTT lỗi:', err.message);
  process.exit(1);
});
