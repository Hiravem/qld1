/**
 * ESP32 Cổng (Sub-task 6.1)
 * - Đọc thẻ RFID-RC522
 * - Publish UID → parking/gate/request
 * - Subscribe parking/device/control → mở Servo barrier
 *
 * Thiết bị KHÔNG cần biết Backend dùng MySQL hay Excel.
 */
#include <WiFi.h>
#include <PubSubClient.h>
#include <ESP32Servo.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>
#include "config.h"

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);
MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);
Servo gateServo;

String lastRfid = "";
unsigned long lastScanMs = 0;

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

void openGate() {
  Serial.println("🚧 Mở barrier");
  gateServo.write(GATE_OPEN_ANGLE);
  delay(GATE_OPEN_MS);
  gateServo.write(GATE_CLOSED_ANGLE);
  Serial.println("🚧 Đóng barrier");
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_DEVICE_CONTROL) != 0) return;

  // Backend gửi chuỗi "open" hoặc JSON {"action":"open"}
  if (length == 0) return;

  char buf[64];
  size_t n = min(length, sizeof(buf) - 1);
  memcpy(buf, payload, n);
  buf[n] = '\0';

  if (strstr(buf, "open") != nullptr) {
    openGate();
  }
}

void mqttReconnect() {
  while (!mqtt.connected()) {
    Serial.print("MQTT...");
    if (mqtt.connect("ESP32_Gate", nullptr, nullptr, nullptr, 0, true, nullptr, true)) {
      Serial.println(" OK");
      mqtt.subscribe(TOPIC_DEVICE_CONTROL);
      Serial.printf("✓ Subscribe %s\n", TOPIC_DEVICE_CONTROL);
    } else {
      Serial.printf(" fail (%d)\n", mqtt.state());
      delay(5000);
    }
  }
}

String uidToHex(MFRC522::Uid* uid) {
  String hex = "";
  for (byte i = 0; i < uid->size; i++) {
    if (uid->uidByte[i] < 0x10) hex += "0";
    hex += String(uid->uidByte[i], HEX);
  }
  hex.toUpperCase();
  return hex;
}

void publishRfid(const String& rfidCard) {
  StaticJsonDocument<128> doc;
  doc["rfid_card"] = rfidCard;
  doc["action"] = "entry";  // Backend v2 xử lý entry/exit theo phiên trong Excel

  char payload[128];
  serializeJson(doc, payload, sizeof(payload));

  if (mqtt.publish(TOPIC_GATE_REQUEST, payload)) {
    Serial.printf("📤 %s → %s\n", TOPIC_GATE_REQUEST, payload);
  } else {
    Serial.println("❌ Publish thất bại");
  }
}

void handleRfidScan() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  String cardId = uidToHex(&rfid.uid);
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  unsigned long now = millis();
  if (cardId == lastRfid && (now - lastScanMs) < RFID_DEBOUNCE_MS) return;

  lastRfid = cardId;
  lastScanMs = now;

  Serial.printf("🔐 Quẹt thẻ: %s\n", cardId.c_str());
  publishRfid(cardId);
}

void setup() {
  Serial.begin(115200);
  Serial.println("\n=== ESP32 Gate — RFID + Barrier ===");

  SPI.begin();
  rfid.PCD_Init();
  gateServo.attach(GATE_SERVO_PIN);
  gateServo.write(GATE_CLOSED_ANGLE);

  setupWiFi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  mqtt.setBufferSize(512);
}

void loop() {
  if (!mqtt.connected()) mqttReconnect();
  mqtt.loop();
  handleRfidScan();
  delay(50);
}
