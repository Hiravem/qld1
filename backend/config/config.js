module.exports = {
    database: {
        host: process.env.DB_HOST || "localhost",
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "parking_db",
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    },
    mqtt: {
        broker: process.env.MQTT_BROKER || "mqtt://mosquitto.local:1883",
        clientId: process.env.MQTT_CLIENT_ID || "parking_server_" + Date.now(),
        username: process.env.MQTT_USERNAME || '',
        password: process.env.MQTT_PASSWORD || '',
        topics: {
            sensor: "parking/sensor",
            control: "parking/control",
            status: "parking/status",
            statusSpaces: "parking/status/spaces",
            statusEvents: "parking/status/events",
            heartbeat: "parking/heartbeat"
        }
    },
    api: {
        baseUrl: process.env.API_BASE_URL || "http://localhost:3000",
        jwtSecret: process.env.JWT_SECRET || "your-secret-key-change"
    },
    parking: {
        hourlyRate: parseInt(process.env.HOURLY_RATE) || 50000,
        maxSpaces: parseInt(process.env.MAX_SPACES) || 9,
        gracePeriod: parseInt(process.env.GRACE_PERIOD_MINUTES) || 30,
        maxParkingHours: 24
    }
};
