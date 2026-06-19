const mqtt = require('mqtt');
const config = require('../config/config');
const moment = require('moment');

class MQTTClient {
  constructor() {
    this.client = null;
    this.isConnected = false;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      const url = config.mqtt.broker;
      this.client = mqtt.connect(url, {
        clientId: config.mqtt.clientId,
        username: config.mqtt.username,
        password: config.mqtt.password,
        reconnectPeriod: 5000,
        connectTimeout: 30000
      });

      this.client.on('connect', () => {
        this.isConnected = true;
        console.log('✓ MQTT connected to ' + url);
        this.client.subscribe(config.mqtt.topics.sensor, { qos: 1 });
        console.log(`✓ Subscribed to ${config.mqtt.topics.sensor}`);
        resolve();
      });

      this.client.on('message', async (topic, message) => {
        try {
          const payload = JSON.parse(message.toString());
          console.log(`📨 MQTT message received on ${topic}:`, payload);

          if (topic === config.mqtt.topics.sensor) {
            await this.handleSensorMessage(payload);
          }
        } catch (error) {
          console.error('Error processing MQTT message:', error.message);
        }
      });

      this.client.on('error', (error) => {
        this.isConnected = false;
        console.error('❌ MQTT error:', error.message);
      });

      this.client.on('close', () => {
        this.isConnected = false;
        console.log('⏹ MQTT connection closed');
      });

      this.client.on('offline', () => {
        this.isConnected = false;
        console.log('📡 MQTT offline');
      });

      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('MQTT connection timeout'));
        }
      }, 10000);
    });
  }

  async handleSensorMessage(payload) {
    const { type } = payload;
    const rfidHandler = require('./rfidHandler');
    const parkingHandler = require('./parkingHandler');

    switch (type) {
      case 'RFID_SCAN':
        await rfidHandler.handleRFIDScan(payload);
        break;
      case 'SLOT_UPDATE':
        await parkingHandler.handleSlotUpdate(payload);
        break;
      case 'EMERGENCY_STOP':
        await parkingHandler.handleEmergencyStop(payload);
        break;
      default:
        console.warn('Unknown message type:', type);
    }
  }

  publish(topic, message) {
    if (!this.client || !this.isConnected) {
      console.warn('MQTT not connected, cannot publish');
      return;
    }
    const payload = typeof message === 'string' ? message : JSON.stringify(message);
    this.client.publish(topic, payload, { qos: 1 });
    console.log(`📤 MQTT published to ${topic}:`, payload);
  }

  publishSpaceUpdate(space_number, status, extra = {}) {
    this.publish(config.mqtt.topics.statusSpaces, {
      space_number,
      status,
      ...extra,
      timestamp: new Date().toISOString()
    });
  }

  publishEvent(event) {
    this.publish(config.mqtt.topics.statusEvents, {
      ...event,
      timestamp: new Date().toISOString()
    });
  }

  sendControlCommand(device, action) {
    const message = {
      device,
      action,
      timestamp: new Date().toISOString()
    };
    this.publish(config.mqtt.topics.control, message);
  }

  disconnect() {
    if (this.client) {
      this.client.end();
      this.isConnected = false;
    }
  }
}

module.exports = new MQTTClient();
