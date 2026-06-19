# 🅿️ Smart Parking System - Hệ Thống Quản Lý Bãi Đỗ Xe Thông Minh

![Status](https://img.shields.io/badge/status-Production%20Ready-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-ISC-green)

## 📋 Giới Thiệu

Hệ thống quản lý bãi đỗ xe thông minh kết hợp **IoT + Web + MQTT** để tự động hóa quá trình quản lý và thanh toán gửi xe. Hệ thống hỗ trợ **9 ô đỗ** với các tính năng:

- ✅ **Real-time Tracking** - Cập nhật trạng thái ô đỗ real-time via MQTT
- ✅ **Automatic Billing** - Tính phí tự động với grace period
- ✅ **RFID Integration** - Quẹt thẻ RFID để vào/ra
- ✅ **Emergency Stop** - Dừng khẩn cấp
- ✅ **Web Dashboard** - Giao diện dashboard hiện đại
- ✅ **MQTT Simulation** - Test không cần phần cứng thật

---

## 🏗️ Kiến Trúc Hệ Thống

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Browser)                        │
│  HTML5/CSS3/JS + MQTT.js → Real-time Dashboard 9 slots     │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP + WebSocket
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js)                         │
│  Express → Parking Manager → MQTT Handlers → API Routes    │
└────────────────────────┬────────────────────────────────────┘
       │                 │                    │
       ▼                 ▼                    ▼
  ┌─────────┐      ┌──────────┐         ┌──────────┐
  │  MySQL  │      │ Mosquitto│         │RFID/IoT  │
  │Database │      │  MQTT    │         │  Sensors │
  └─────────┘      └──────────┘         └──────────┘
```

---

## 🚀 Quick Start (5 phút)

### 1. Cài Đặt Môi Trường

```bash
# Backend dependencies
cd backend
npm install

# Chuẩn bị .env file
# Sửa database credentials nếu cần
```

### 2. Khởi Động Services

```bash
# Terminal 1: MySQL (XAMPP hoặc standalone)
# Terminal 2: Mosquitto MQTT Broker
mosquitto.exe -c mosquitto.conf

# Terminal 3: Backend
cd backend
npm run dev
# Output: ✓ Database connected, ✓ MQTT connected, 🚀 Server running on http://localhost:3000
```

### 3. Mở Frontend

```
http://localhost:3000
```

### 4. Test MQTT (MQTT Explorer)

```json
Topic: parking/sensor
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
```

➡️ **Xem chi tiết:** [QUICK_START.md](./QUICK_START.md)

---

## 📚 Tài Liệu

| File | Nội Dung |
|------|----------|
| [QUICK_START.md](./QUICK_START.md) | Khởi động nhanh 5 phút |
| [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) | Tóm tắt phát triển |
| [DEVELOPMENT_GUIDE.md](./backend/DEVELOPMENT_GUIDE.md) | Hướng dẫn phát triển chi tiết |
| [MQTT_TEST_GUIDE.md](./MQTT_TEST_GUIDE.md) | Hướng dẫn test MQTT |
| [DATABASE_INPUT_SPECIFICATION.md](./DATABASE_INPUT_SPECIFICATION.md) | Chi tiết database schema |
| [DoAn_BaiDoXeThongMinh.md](./DoAn_BaiDoXeThongMinh.md) | Thông số phần cứng |

---

## 💾 Database Schema

### 7 Main Tables

```sql
-- Người dùng
USERS (user_id, rfid_card, full_name, vehicle_plate, vehicle_type, ...)

-- Ô đỗ
PARKING_SPACES (space_id, space_number, space_status, current_user_id, ...)

-- Phiên gửi xe
PARKING_SESSIONS (session_id, user_id, entry_time, exit_time, total_fee, ...)

-- Giao dịch thanh toán
TRANSACTIONS (transaction_id, session_id, amount, payment_status, ...)

-- Nhật ký RFID
RFID_LOGS (log_id, rfid_card, user_id, action, scan_time, ...)

-- Trạng thái thiết bị
DEVICE_STATUS (device_id, device_name, device_status, ...)

-- Cấu hình hệ thống
SYSTEM_CONFIG (config_id, config_key, config_value, ...)
```

---

## 🔌 MQTT Topics

### Input (Sensors → Backend)

**Topic:** `parking/sensor`

```json
// Entry
{"type": "RFID_SCAN", "rfid_card": "1234567890", "gate_id": "IN_GATE"}

// Exit
{"type": "RFID_SCAN", "rfid_card": "1234567890", "gate_id": "OUT_GATE"}

// Slot Update
{"type": "SLOT_UPDATE", "space_number": 3, "status": "occupied"}

// Emergency Stop
{"type": "EMERGENCY_STOP", "reason": "Manual activation"}
```

### Output (Backend → Hardware)

**Topic:** `parking/control`

```json
{"device": "gate", "action": "open", "timestamp": "..."}
{"device": "motor", "action": "raise_to_space_1", "timestamp": "..."}
```

---

## 📊 API Endpoints

```bash
# Danh sách ô đỗ
GET /api/parking/spaces

# Chi tiết ô
GET /api/parking/spaces/:id

# Cập nhật ô
PUT /api/parking/spaces/:id

# Thống kê
GET /api/parking/stats/occupancy

# Phiên hoạt động
GET /api/parking/sessions/active/list

# Tính phí
POST /api/parking/calculate-fee
{
  "entry_time": "2026-05-16T10:55:00Z",
  "exit_time": "2026-05-16T15:34:00Z"
}

# Health check
GET /api/health
```

---

## 🧮 Thanh Toán Tự Động

```
Công thức:
Duration (min) = (exit_time - entry_time) / 60
Billable (min) = MAX(0, Duration - GracePeriod)
Billable (hours) = CEIL(Billable / 60)
Total Fee = Billable (hours) × Hourly Rate

Ví dụ:
Entry: 10:55, Exit: 15:34, Grace: 30 min, Rate: 50,000 VNĐ
→ Duration: 279 min, Billable: 249 min, Hours: 5
→ Fee: 5 × 50,000 = 250,000 VNĐ
```

---

## 🧪 Testing

### API Test
```bash
cd backend
node test-api.js
```

### MQTT Test (MQTT Explorer)
1. Tải từ: http://mqtt-explorer.com/
2. Connect: mosquitto.local:1883
3. Test scenarios từ [MQTT_TEST_GUIDE.md](./MQTT_TEST_GUIDE.md)

### Unit Tests
```bash
npm test
```

---

## ⚙️ Configuration

### .env File
```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=parking_db
MQTT_BROKER=mqtt://mosquitto.local:1883
HOURLY_RATE=50000
MAX_SPACES=9
GRACE_PERIOD_MINUTES=30
```

### mosquitto.conf
```
listener 1883
protocol mqtt

listener 9001
protocol websockets
```

---

## 🎯 Features & Status

| Feature | Status | Notes |
|---------|--------|-------|
| RFID Entry/Exit | ✅ Done | Automatic session creation |
| Real-time Dashboard | ✅ Done | 9 slots display + statistics |
| MQTT Simulation | ✅ Done | Test without hardware |
| Automatic Billing | ✅ Done | With grace period |
| Emergency Stop | ✅ Done | Manual activation |
| Database Transactions | ✅ Done | Full ACID support |
| API Endpoints | ✅ Done | 8+ endpoints |
| Error Handling | ✅ Done | Comprehensive logging |
| Static File Serving | ✅ Done | Frontend from backend |
| Payment Gateway | 🔄 TODO | Future: Momo, VNPay |
| License Plate OCR | 🔄 TODO | Future: OpenCV + YOLOv8 |
| Mobile App | 🔄 TODO | Future: React Native |

---

## 🐛 Troubleshooting

### MQTT Connection Failed
```
❌ MQTT error: connect ECONNREFUSED
→ Solution: Check mosquitto running, verify host/port in .env
```

### Database Connection Error
```
❌ Database query failed: connect ECONNREFUSED
→ Solution: Verify MySQL running, check credentials in .env
```

### Cannot GET /
```
❌ Cannot GET /index.html
→ Solution: Restart backend, check express.static() configured
```

Xem chi tiết: [DEVELOPMENT_GUIDE.md - Troubleshooting](./backend/DEVELOPMENT_GUIDE.md#troubleshooting)

---

## 📞 Support

- **Issues:** Check documentation files first
- **MQTT Help:** See [MQTT_TEST_GUIDE.md](./MQTT_TEST_GUIDE.md)
- **API Help:** See [DEVELOPMENT_GUIDE.md - API Endpoints](./backend/DEVELOPMENT_GUIDE.md#parking-management)
- **Database Help:** See [DATABASE_INPUT_SPECIFICATION.md](./DATABASE_INPUT_SPECIFICATION.md)

---

## 🎓 For Thesis/Demo

**Key Talking Points:**
1. Real-time MQTT communication for IoT sensors
2. Automatic payment calculation with grace period
3. Database normalization with foreign keys
4. Scalable architecture (9→100+ spaces)
5. Error handling & emergency protocols

**Demo Sequence:**
1. Show architecture & data flow (2 min)
2. MQTT entry test → Real-time update (1 min)
3. MQTT exit test → Calculate fee (1 min)
4. Show database records (1 min)
5. Q&A (1 min)

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript (Vanilla), MQTT.js |
| Backend | Node.js, Express.js |
| Database | MySQL 8.0+ |
| Real-time | MQTT (Mosquitto) |
| Version | Node 16+, npm 8+ |

---

## 📄 License

ISC License - Free to use and modify

---

## ✨ Credits

**Team:** Smart Parking Development  
**Date:** 2026-05-16  
**Version:** 1.0.0

---

## 🚀 Next Steps

1. Deploy to production server
2. Integrate real ESP32 hardware
3. Add payment gateway
4. Implement license plate recognition
5. Build mobile app
6. Add SMS/Email notifications

---

**Status:** ✅ Production Ready for Phase 1 Development

Made with ❤️ for smart city IoT solutions
