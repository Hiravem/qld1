# ĐỒ ÁN: HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH (SMART PARKING SYSTEM)

Dự án này tập trung vào việc xây dựng một hệ thống bãi đỗ xe tự động sử dụng công nghệ IoT, kết hợp giữa phần cứng (ESP32, cảm biến, động cơ bước) và giao diện điều khiển trên nền tảng Web.

---

## 1. Danh sách Linh kiện (Hardware)
| STT | Tên Linh kiện | Vai trò |
|:---:|:---|:---|
| 1 | **ESP32** | Bộ điều khiển trung tâm, kết nối Wi-Fi/MQTT. |
| 2 | **Driver TB6600** | Điều khiển động cơ bước (Nâng/Hạ/Di chuyển xe). |
| 3 | **Động cơ bước (Nema 17/23)** | Thực hiện cơ cấu di chuyển sàn đỗ. |
| 4 | **Module RFID RC522 + Thẻ** | Quản lý định danh người dùng vào/ra. |
| 5 | **Cảm biến hồng ngoại (IR)** | Phát hiện xe tại cổng và tại các ô đỗ. |
| 6 | **Cảm biến siêu âm (HC-SR04)** | Hỗ trợ đo khoảng cách xe, định vị vị trí dừng. |
| 7 | **Servo (SG90/MG996)** | Điều khiển thanh chắn Barrier. |
| 8 | **Công tắc hành trình** | Giới hạn hành trình chuyển động, đảm bảo an toàn. |
| 9 | **Mạch hạ áp (LM2596)** | Cấp nguồn ổn định 5V/3.3V cho vi điều khiển. |

---

## 2. Sơ đồ kết nối (Pinout Reference)
Dưới đây là cấu hình chân (GPIO) gợi ý cho ESP32:

- **RFID RC522 (SPI):**
  - SDA (SS) -> GPIO 5
  - SCK -> GPIO 18
  - MOSI -> GPIO 23
  - MISO -> GPIO 19
  - RST -> GPIO 22
- **Driver TB6600:**
  - PUL+ -> GPIO 25
  - DIR+ -> GPIO 26
  - (PUL- và DIR- nối GND)
- **Cảm biến & Khác:**
  - Servo Barrier -> GPIO 13
  - CB Hồng ngoại (Cổng) -> GPIO 34
  - CB Siêu âm -> Trig: 32, Echo: 33
  - Công tắc hành trình -> GPIO 27, 14

---

## 3. Kiến trúc Phần mềm (Software Architecture)

### A. Giao thức truyền thông
Hệ thống sử dụng giao thức **MQTT** để đảm bảo tính thời gian thực:
- **Broker:** Mosquitto (cài đặt trên máy tính hoặc sử dụng HiveMQ Cloud).
- **Topics:**
  - `parking/sensor`: ESP32 gửi dữ liệu cảm biến và ID thẻ về Web.
  - `parking/control`: Web gửi lệnh điều khiển (Move, Open Barrier) xuống ESP32.

### B. Giao diện Web (Frontend)
- **Công nghệ:** HTML5, CSS3 (Flexbox/Grid), JavaScript.
- **Tính năng:**
  - Hiển thị luồng Camera (giả lập hoặc từ IP Camera).
  - Sơ đồ 9 ô đỗ hiển thị trạng thái Trống (Xanh) / Có xe (Đỏ).
  - Bảng tính phí tự động dựa trên thời gian thực.
  - Chế độ điều khiển thủ công (Manual) qua các nút bấm.

---

## 4. Thuật toán xử lý chính

1. **Xe vào:**
   - Người dùng quẹt thẻ RFID.
   - ESP32 gửi mã thẻ lên Web qua MQTT.
   - Web kiểm tra database, nếu hợp lệ -> Gửi lệnh mở Servo.
   - Hệ thống tự động tìm ô đỗ trống -> Điều khiển TB6600 đưa sàn nâng đến vị trí đó.
2. **Xe ra:**
   - Quẹt thẻ tại cổng ra.
   - Web tính toán: `Phí = (Giờ ra - Giờ vào) * Đơn giá`.
   - Sau khi thanh toán, điều khiển động cơ đưa xe từ ô đỗ ra cổng.

---

## 5. Hướng dẫn cài đặt (Installation)

1. **Phần cứng:** Kết nối theo sơ đồ Pinout. Cấp nguồn 12V-24V cho TB6600 và hạ áp xuống 5V cho ESP32.
2. **Firmware:** Sử dụng Arduino IDE để nạp code cho ESP32 (Cần cài thư viện `PubSubClient`, `AccelStepper`, `MFRC522`).
3. **Web:** Mở file `index.html` trên trình duyệt. Đảm bảo cấu hình đúng IP của MQTT Broker.

---

## 6. Ghi chú Đồ án
- Cần chú ý vấn đề **nhiễu từ** của động cơ bước ảnh hưởng đến cảm biến.
- Nên bổ sung nút dừng khẩn cấp (Emergency Stop) trên giao diện web.
- Phần nhận diện biển số (như ảnh mẫu) có thể xử lý bằng một script Python (OpenCV + YOLOv8) rồi gửi kết quả về Web qua cùng một MQTT Broker.
