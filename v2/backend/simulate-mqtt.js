/**
 * Mô phỏng ESP32 quẹt thẻ qua MQTT (test không cần phần cứng).
 * Usage: node simulate-mqtt.js entry A3B2C5D4
 *        node simulate-mqtt.js exit A3B2C5D4
 */
require('dotenv').config();
const mqtt = require('mqtt');

const broker = process.env.MQTT_BROKER || 'mqtt://127.0.0.1:1883';
const topic = 'parking/gate/request';
const [action, rfid] = process.argv.slice(2);

if (!action || !rfid) {
  console.log('Usage: node simulate-mqtt.js <entry|exit> <RFID_CARD>');
  process.exit(1);
}

const payload = JSON.stringify({ rfid_card: rfid.toUpperCase(), action });

const client = mqtt.connect(broker);
client.on('connect', () => {
  console.log(`📤 Publish ${topic}:`, payload);
  client.publish(topic, payload, { qos: 1 }, () => {
    console.log('✓ Done — kiểm tra log backend và database.xlsx');
    client.end();
  });
});
client.on('error', (err) => {
  console.error('❌', err.message);
  process.exit(1);
});
