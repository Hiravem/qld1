# ESP32 Firmware — Smart Parking v2

Hai mạch ESP32 độc lập, giao tiếp Backend qua **MQTT** (không phụ thuộc MySQL/Excel).

```
┌─────────────┐    parking/gate/request     ┌──────────────┐
│ ESP32 Cổng  │ ──────────────────────────► │ Node.js v2   │
│ RFID+Servo  │ ◄────────────────────────── │ Excel + MQTT │
└─────────────┘    parking/device/control   └──────┬───────┘
                                                   │
                        parking/robot/control      │
┌─────────────┐ ◄──────────────────────────────────┘
│ ESP32 Robot │
│ 3 Servo     │ ──► parking/robot/status
└─────────────┘
```

## Cấu trúc

```
v2/esp32/
├── include/config.h      ← WiFi, MQTT, chân GPIO (sửa trước khi nạp)
├── gate/                 ← Sub-task 6.1: RFID + barrier
│   ├── platformio.ini
│   └── src/main.cpp
└── robot/                ← Sub-task 6.2: Robot 3 trục
    ├── platformio.ini
    └── src/main.cpp
```

## Cấu hình trước khi nạp

Sửa `include/config.h`:

```cpp
#define WIFI_SSID     "TenWiFi"
#define WIFI_PASSWORD "MatKhau"
#define MQTT_HOST     "192.168.1.100"  // IP PC chạy Mosquitto
```

Đăng ký thẻ RFID trong `database.xlsx` sheet `users` (cột `rfid_card` = UID HEX in hoa).

## Sơ đồ nối dây (tham khảo)

### Cổng — RFID RC522

| RC522 | ESP32 |
|-------|-------|
| SDA   | GPIO 5 |
| RST   | GPIO 22 |
| MOSI  | GPIO 23 |
| MISO  | GPIO 19 |
| SCK   | GPIO 18 |
| 3.3V  | 3.3V |
| GND   | GND |

Servo barrier → GPIO **13**

### Robot — 3 Servo

| Servo | ESP32 |
|-------|-------|
| Base (X) | GPIO 14 |
| Arm (Y)  | GPIO 12 |
| Claw (Z) | GPIO 27 |

## Nạp firmware (PlatformIO)

```bash
# Cổng RFID
cd v2/esp32/gate
pio run -t upload
pio device monitor

# Robot
cd v2/esp32/robot
pio run -t upload
pio device monitor
```

## MQTT Topics

| Topic | Thiết bị | Nội dung |
|-------|----------|----------|
| `parking/gate/request` | Cổng → Backend | `{"rfid_card":"A3B2C5D4"}` |
| `parking/device/control` | Backend → Cổng | `"open"` |
| `parking/robot/control` | Backend → Robot | `{"action":"MOVE_TO_SPACE","space_number":2}` |
| `parking/robot/status` | Robot → Backend | `{"status":"IDLE"}` |

## Luồng hoạt động

1. Quẹt thẻ → Cổng publish `parking/gate/request`
2. Backend đọc Excel → cấp ô trống → publish `open` + `MOVE_TO_SPACE`
3. Cổng mở barrier; Robot di chuyển xe vào ô `space_number`
4. Quẹt lại cùng thẻ → Backend tự nhận ra xe ra → `PICKUP_FROM_SPACE`

## Hiệu chỉnh robot

Trong `robot/src/main.cpp`, hàm `angleForSpace()` — chỉnh góc servo cho đúng vị trí 9 ô trên sa bàn.

## Test không phần cứng

```bash
cd v2/backend
npm run simulate:entry   # MQTT gate/request
npm run simulate:exit
```

Hoặc MQTT Explorer → publish vào `parking/gate/request`:
```json
{"rfid_card": "A3B2C5D4"}
```
