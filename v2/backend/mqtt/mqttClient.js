const mqtt = require('mqtt');
const config = require('../config/config');
const gateHandler = require('./gateHandler');

class MQTTClient {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    const { broker, clientId, username, password, topics } = config.mqtt;

    return new Promise((resolve, reject) => {
      const options = {
        clientId,
        reconnectPeriod: 5000,
        connectTimeout: 10000,
      };
      if (username) options.username = username;
      if (password) options.password = password;

      this.client = mqtt.connect(broker, options);

      this.client.on('connect', () => {
        this.isConnected = true;
        console.log(`✓ MQTT connected → ${broker}`);

        const subs = [topics.gateRequest, topics.sensor];
        subs.forEach((topic) => {
          this.client.subscribe(topic, { qos: 1 }, (err) => {
            if (err) console.error(`❌ Subscribe failed ${topic}:`, err.message);
            else console.log(`✓ Subscribed: ${topic}`);
          });
        });

        resolve();
      });

      this.client.on('message', async (topic, message) => {
        try {
          const payload = JSON.parse(message.toString());
          console.log(`📨 MQTT [${topic}]:`, payload);

          let result;
          if (topic === config.mqtt.topics.gateRequest) {
            result = await gateHandler.handleGateRequest(payload);
          } else if (topic === config.mqtt.topics.sensor) {
            result = await gateHandler.handleSensorMessage(payload);
          }

          if (result) {
            this.publishGateResponse(result);
          }
        } catch (error) {
          console.error('❌ MQTT message error:', error.message);
        }
      });

      this.client.on('error', (error) => {
        this.isConnected = false;
        console.error('❌ MQTT error:', error.message);
      });

      this.client.on('close', () => {
        this.isConnected = false;
        console.log('⏹ MQTT disconnected');
      });

      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error(`MQTT connection timeout (${broker})`));
        }
      }, 12000);
    });
  }

  publish(topic, message) {
    if (!this.client || !this.isConnected) {
      console.warn(`⚠ MQTT offline — skip publish ${topic}`);
      return;
    }
    const payload = typeof message === 'string' ? message : JSON.stringify(message);
    this.client.publish(topic, payload, { qos: 1 });
    console.log(`📤 MQTT → ${topic}:`, payload);
  }

  /** Gửi lệnh mở cổng + điều khiển robot sau khi xử lý Excel. */
  publishGateResponse(result) {
    const { topics } = config.mqtt;

    if (!result.success) {
      this.publish(topics.statusEvents, {
        type: 'GATE_DENIED',
        error: result.error,
        message: result.message,
      });
      return;
    }

    if (result.mqtt?.gate) {
      this.publish(topics.deviceControl, result.mqtt.gate);
    }
    if (result.mqtt?.robot) {
      this.publish(topics.robotControl, result.mqtt.robot);
    }

    if (result.space) {
      this.publish(topics.statusSpaces, {
        space_number: result.space.space_number,
        space_status: result.space.space_status,
        user: result.user
          ? { full_name: result.user.full_name, vehicle_plate: result.user.vehicle_plate }
          : null,
      });
    }

    this.publish(topics.statusEvents, {
      type: result.session?.exit_time ? 'RFID_EXIT' : 'RFID_ENTRY',
      session_id: result.session?.session_id,
      space_number: result.space?.space_number,
      total_fee: result.session?.total_fee ?? result.fee?.total_fee,
      user: result.user,
    });
  }

  disconnect() {
    if (this.client) {
      this.client.end();
      this.isConnected = false;
    }
  }
}

module.exports = new MQTTClient();
