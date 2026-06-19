#ifndef V2_CONFIG_H
#define V2_CONFIG_H

// ========== WiFi ==========
#define WIFI_SSID     "TEN_WIFI_CUA_BAN"
#define WIFI_PASSWORD "MAT_KHAU_WIFI"

// IP máy tính chạy Mosquitto + Backend v2
#define MQTT_HOST     "192.168.1.100"
#define MQTT_PORT     1883

// ========== MQTT Topics (khớp backend v2) ==========
#define TOPIC_GATE_REQUEST   "parking/gate/request"
#define TOPIC_DEVICE_CONTROL "parking/device/control"
#define TOPIC_ROBOT_CONTROL  "parking/robot/control"
#define TOPIC_ROBOT_STATUS   "parking/robot/status"

// ========== RFID RC522 (SPI) ==========
#define RFID_SS_PIN   5
#define RFID_RST_PIN  22

// ========== Servo cổng barrier ==========
#define GATE_SERVO_PIN 13
#define GATE_CLOSED_ANGLE 0
#define GATE_OPEN_ANGLE   90
#define GATE_OPEN_MS      3000

// ========== Robot 3 trục (Servo) ==========
#define SERVO_BASE_PIN  14
#define SERVO_ARM_PIN   12
#define SERVO_CLAW_PIN  27

// Góc Home
#define HOME_BASE  0
#define HOME_ARM   90
#define HOME_CLAW  10

// Chống đọc thẻ trùng liên tiếp (ms)
#define RFID_DEBOUNCE_MS 3000

#endif
