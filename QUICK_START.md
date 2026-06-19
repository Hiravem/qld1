# ⚡ Quick Start - Bãi Đỗ Xe Thông Minh

## 🚀 Khởi Động Nhanh (5 phút)

### Bước 1: Chuẩn Bị Môi Trường
```bash
# 1.1 Mở Terminal cmd/PowerShell

# 1.2 Cd vào backend
cd e:\vscoder\qldx\backend

# 1.3 Cài dependencies nếu chưa có
npm install

# 1.4 Kiểm tra .env file có đủ không
# File: backend\.env
```

### Bước 2: Khởi Động Services

**Terminal 1 - Mosquitto MQTT Broker:**
```bash
# Windows (nếu cài Mosquitto)
C:\Program Files\mosquitto\mosquitto.exe

# Hoặc chạy service Windows
# Services → tìm Mosquitto → Start
```

**Terminal 2 - MySQL Server:**
```bash
# Nếu dùng XAMPP
# Mở XAMPP Control Panel → Click Start cho MySQL

# Hoặc nếu cài standalone
net start MySQL80  # Tùy version
```

**Terminal 3 - Backend Node.js:**
```bash
cd e:\vscoder\qldx\backend
npm run dev
```

Nếu thành công, sẽ thấy:
```
✓ Database connected
✓ MQTT client connected
🚀 Server running on http://localhost:3000
```

### Bước 3: Mở Frontend

**Browser:**
```
http://localhost:3000
```

Hoặc mở file trực tiếp:
```
e:\vscoder\qldx\index.html
```

### Bước 4: Test MQTT Simulation

**Tải MQTT Explorer:**
- Trang: http://mqtt-explorer.com/
- Download và cài đặt

**Kết nối MQTT:**
1. Mở MQTT Explorer
2. Host: `mosquitto.local` (hoặc `127.0.0.1`)
3. Port: `1883`
4. Click Connect

**Test Entry (Xe Vào):**
1. Publish vào topic: `parking/sensor`
2. Payload:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
```
3. Xem frontend hiển thị ô 1 đỏ (occupied)

**Test Exit (Xe Ra):**
1. Publish vào topic: `parking/sensor`
2. Payload:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "OUT_GATE"
}
```
3. Xem frontend: ô 1 xanh (empty), hiển thị phí 250,000đ

---

## 🔍 Troubleshooting

| Vấn đề | Giải Pháp |
|--------|----------|
| `Database connection failed` | MySQL server chưa chạy → Bật XAMPP hoặc MySQL service |
| `MQTT connection timeout` | Mosquitto chưa chạy → Chạy mosquitto.exe |
| `Cannot GET /` | Backend chưa serve static files → Restart backend |
| `WebSocket error` | MQTT WebSocket chưa enable → Kiểm tra mosquitto.conf listener 9001 |
| `RFID_SCAN not working` | Kiểm tra topic chính xác: `parking/sensor` |

---

## 📞 Validation Links

```
✅ Health Check:      http://localhost:3000/api/health
✅ All Spaces:        http://localhost:3000/api/parking/spaces
✅ Occupancy Stats:   http://localhost:3000/api/parking/stats/occupancy
✅ Active Sessions:   http://localhost:3000/api/parking/sessions/active/list
```

---

## 📚 Tài Liệu Đầy Đủ

- `IMPLEMENTATION_SUMMARY.md` - Tóm tắt phát triển
- `DEVELOPMENT_GUIDE.md` - Hướng dẫn chi tiết
- `MQTT_TEST_GUIDE.md` - MQTT simulation guide
- `DATABASE_INPUT_SPECIFICATION.md` - Database schema

---

## 💡 Demo Script (Cho Phòng Vấn)

```
0:00 - Giới thiệu kiến trúc
0:30 - Show MQTT Explorer + Frontend
1:00 - Test xe vào: Publish RFID_SCAN IN_GATE
       → Hiệu ứng: Ô 1 đỏ, số trống giảm, session tạo
1:30 - Xem database: SELECT * FROM parking_sessions
2:00 - Test xe ra: Publish RFID_SCAN OUT_GATE
       → Hiệu ứng: Ô 1 xanh, tính phí 250,000đ
2:30 - Xem transaction: SELECT * FROM transactions
3:00 - Giải thích MQTT topics + message flow
3:30 - Demo API endpoints (curl hoặc Postman)
4:00 - Q&A
```

---

**Chúc Mừng! 🎉 Bạn đã khởi động thành công hệ thống bãi đỗ xe thông minh!**
