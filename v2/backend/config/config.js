module.exports = {
  port: parseInt(process.env.PORT, 10) || 3001,
  mqtt: {
    broker: process.env.MQTT_BROKER || 'mqtt://127.0.0.1:1883',
    clientId: process.env.MQTT_CLIENT_ID || `parking_v2_${Date.now()}`,
    username: process.env.MQTT_USERNAME || '',
    password: process.env.MQTT_PASSWORD || '',
    topics: {
      gateRequest: 'parking/gate/request',
      deviceControl: 'parking/device/control',
      robotControl: 'parking/robot/control',
      statusSpaces: 'parking/status/spaces',
      statusEvents: 'parking/status/events',
      sensor: 'parking/sensor',
    },
  },
  parking: {
    hourlyRate: parseInt(process.env.HOURLY_RATE, 10) || 10000,
    gracePeriodMinutes: parseInt(process.env.GRACE_PERIOD_MINUTES, 10) || 15,
    maxSpaces: parseInt(process.env.MAX_SPACES, 10) || 9,
  },
};
