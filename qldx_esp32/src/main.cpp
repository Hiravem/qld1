#include <WiFi.h>
#include <PubSubClient.h>
#include <ESP32Servo.h>
#include <ArduinoJson.h> // Cài thêm thư viện ArduinoJson bởi Benoit Blanchon

// --- CẤU HÌNH WIFI & MQTT ---
const char* ssid = "TEN_WIFI_CUA_BAN";
const char* password = "MAT_KHAU_WIFI";
const char* mqtt_server = "192.168.1.X"; // IP Máy tính chạy Backend
const int mqtt_port = 1883;

// --- CẤU HÌNH CÁNH TAY/ROBOT (Ví dụ dùng 3 Servo cho 3 khớp di chuyển) ---
#define SERVO_BASE_PIN  14  // Trục xoay nền (X)
#define SERVO_ARM_PIN   12  // Trục nâng/hạ (Y)
#define SERVO_CLAW_PIN  27  // Trục kẹp/gắp (Z hoặc kẹp xe)

Servo servoBase;
Servo servoArm;
Servo servoClaw;

WiFiClient espClient;
PubSubClient client(espClient);

void setup_wifi() {
  delay(10);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nWiFi Connected");
}

// --- HÀM DI CHUYỂN ROBOT ĐẾN Ô ĐỖ XUYÊN SUỐT ---
void moveRobotToSpace(int spaceNumber) {
  Serial.print("🤖 Robot bắt đầu di chuyển xe đến ô số: ");
  Serial.println(spaceNumber);

  // BƯỚC 1: Kẹp xe ở vị trí cổng vào (Cổng đón xe)
  servoClaw.write(10);  // Mở kẹp
  delay(500);
  servoBase.write(0);   // Xoay về vị trí cổng vào
  delay(1000);
  servoArm.write(45);   // Hạ tay xuống vị trí xe
  delay(1000);
  servoClaw.write(90);  // Đóng kẹp để giữ xe
  delay(1000);
  servoArm.write(90);   // Nhấc xe lên cao để di chuyển
  delay(1000);

  // BƯỚC 2: Di chuyển tới ô đỗ dựa theo số ô (Space Number)
  // Bạn cấu hình góc xoay tương ứng với vị trí thực tế các ô trên sa bàn của bạn
  int targetAngle = 0;
  switch(spaceNumber) {
    case 1: targetAngle = 30; break;
    case 2: targetAngle = 60; break;
    case 3: targetAngle = 90; break;
    case 4: targetAngle = 120; break;
    case 5: targetAngle = 150; break;
    default: targetAngle = 90; break;
  }

  servoBase.write(targetAngle); // Xoay robot tới ô chỉ định
  delay(1500);

  // BƯỚC 3: Đặt xe vào ô đỗ
  servoArm.write(45);   // Hạ tay đặt xe xuống ô
  delay(1000);
  servoClaw.write(10);  // Mở kẹp giải phóng xe
  delay(1000);

  // BƯỚC 4: Thu tay về vị trí an toàn (Home)
  servoArm.write(90);   // Nhấc tay lên trống
  delay(1000);
  servoBase.write(0);   // Xoay về vị trí chờ ban đầu
  delay(1000);
  
  Serial.println("✅ Đã đỗ xe xong! Robot đã về vị trí chờ.");
  
  // Gửi phản hồi ngược lại cho Backend biết robot đã làm xong việc
  client.publish("parking/robot/status", "{\"status\":\"IDLE\"}");
}

// --- HÀM NHẬN LỆNH TỪ BACKEND ---
void callback(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<200> doc;
  deserializeJson(doc, payload, length);

  const char* action = doc["action"];
  
  if (strcmp(action, "MOVE_TO_SPACE") == 0) {
    int space_number = doc["space_number"];
    moveRobotToSpace(space_number); // Kích hoạt chu trình di chuyển
  }
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect("ESP32_Robot_Controller")) {
      client.subscribe("parking/robot/control"); // Lắng nghe kênh điều khiển robot
    } else {
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  
  servoBase.attach(SERVO_BASE_PIN);
  servoArm.attach(SERVO_ARM_PIN);
  servoClaw.attach(SERVO_CLAW_PIN);

  // Đặt trạng thái ban đầu (Home)
  servoBase.write(0);
  servoArm.write(90);
  servoClaw.write(10);

  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) reconnect();
  client.loop();
}