/**
 * ESP32 Robot (Sub-task 6.2)
 * - Subscribe parking/robot/control
 * - Nhận { "action": "MOVE_TO_SPACE", "space_number": N } từ Backend (cấp phát từ Excel)
 * - Nhận { "action": "PICKUP_FROM_SPACE", "space_number": N } khi xe ra
 */
#include <WiFi.h>
#include <PubSubClient.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h>
#include "config.h"

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);

Servo servoBase;
Servo servoArm;
Servo servoClaw;

bool robotBusy = false;

void setupWiFi() {
  Serial.printf("WiFi → %s\n", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\n✓ WiFi OK — IP: %s\n", WiFi.localIP().toString().c_str());
}

int angleForSpace(int spaceNumber) {
  // Hiệu chỉnh góc theo vị trí thực tế trên sa bàn (ô 1–9)
  switch (spaceNumber) {
    case 1: return 20;
    case 2: return 40;
    case 3: return 60;
    case 4: return 80;
    case 5: return 100;
    case 6: return 120;
    case 7: return 140;
    case 8: return 160;
    case 9: return 180;
    default: return 90;
  }
}

void goHome() {
  servoArm.write(HOME_ARM);
  delay(800);
  servoBase.write(HOME_BASE);
  delay(800);
  servoClaw.write(HOME_CLAW);
  delay(400);
}

void publishStatus(const char* status) {
  StaticJsonDocument<96> doc;
  doc["status"] = status;
  doc["device"] = "robot";
  char payload[96];
  serializeJson(doc, payload, sizeof(payload));
  mqtt.publish(TOPIC_ROBOT_STATUS, payload);
}

/** Gắp xe tại cổng → di chuyển → hạ xuống ô space_number */
void moveRobotToSpace(int spaceNumber) {
  if (robotBusy) {
    Serial.println("⚠ Robot đang bận");
    return;
  }
  robotBusy = true;
  publishStatus("BUSY");

  Serial.printf("🤖 MOVE_TO_SPACE → ô %d\n", spaceNumber);

  // Bước 1: Gắp xe tại cổng
  servoClaw.write(HOME_CLAW);
  delay(500);
  servoBase.write(HOME_BASE);
  delay(1000);
  servoArm.write(45);
  delay(1000);
  servoClaw.write(90);
  delay(1000);
  servoArm.write(HOME_ARM);
  delay(1000);

  // Bước 2: Xoay tới ô đích
  servoBase.write(angleForSpace(spaceNumber));
  delay(1500);

  // Bước 3: Hạ xe
  servoArm.write(45);
  delay(1000);
  servoClaw.write(HOME_CLAW);
  delay(1000);

  // Bước 4: Về Home
  goHome();

  Serial.println("✅ Đỗ xe xong");
  publishStatus("IDLE");
  robotBusy = false;
}

/** Gắp xe từ ô → mang về cổng (xe ra) */
void pickupFromSpace(int spaceNumber) {
  if (robotBusy) return;
  robotBusy = true;
  publishStatus("BUSY");

  Serial.printf("🤖 PICKUP_FROM_SPACE ← ô %d\n", spaceNumber);

  servoBase.write(angleForSpace(spaceNumber));
  delay(1500);
  servoArm.write(45);
  delay(1000);
  servoClaw.write(90);
  delay(1000);
  servoArm.write(HOME_ARM);
  delay(1000);
  servoBase.write(HOME_BASE);
  delay(1500);
  servoArm.write(45);
  delay(1000);
  servoClaw.write(HOME_CLAW);
  delay(1000);
  goHome();

  Serial.println("✅ Lấy xe xong");
  publishStatus("IDLE");
  robotBusy = false;
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_ROBOT_CONTROL) != 0) return;

  StaticJsonDocument<256> doc;
  if (deserializeJson(doc, payload, length)) {
    Serial.println("❌ JSON lỗi");
    return;
  }

  const char* action = doc["action"];
  int spaceNumber = doc["space_number"] | 0;

  if (!action) return;

  if (strcmp(action, "MOVE_TO_SPACE") == 0 && spaceNumber >= 1 && spaceNumber <= 9) {
    moveRobotToSpace(spaceNumber);
  } else if (strcmp(action, "PICKUP_FROM_SPACE") == 0 && spaceNumber >= 1 && spaceNumber <= 9) {
    pickupFromSpace(spaceNumber);
  } else {
    Serial.printf("⚠ Action không hỗ trợ: %s\n", action);
  }
}

void mqttReconnect() {
  while (!mqtt.connected()) {
    Serial.print("MQTT...");
    if (mqtt.connect("ESP32_Robot", nullptr, nullptr, nullptr, 0, true, nullptr, true)) {
      Serial.println(" OK");
      mqtt.subscribe(TOPIC_ROBOT_CONTROL);
      Serial.printf("✓ Subscribe %s\n", TOPIC_ROBOT_CONTROL);
      publishStatus("IDLE");
    } else {
      Serial.printf(" fail (%d)\n", mqtt.state());
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  Serial.println("\n=== ESP32 Robot — 3 trục ===");

  servoBase.attach(SERVO_BASE_PIN);
  servoArm.attach(SERVO_ARM_PIN);
  servoClaw.attach(SERVO_CLAW_PIN);
  goHome();

  setupWiFi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  mqtt.setBufferSize(512);
}

void loop() {
  if (!mqtt.connected()) mqttReconnect();
  mqtt.loop();
}
