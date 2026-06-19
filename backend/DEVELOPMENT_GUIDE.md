# 🚗 Hệ Thống Quản Lý Bãi Đỗ Xe Thông Minh - Hướng Dẫn Phát Triển

## 📋 Tổng Quan

Hệ thống bãi đỗ xe thông minh kết hợp:
- **Backend:** Node.js + Express + MySQL
- **Frontend:** HTML5 + CSS3 + JavaScript Vanilla + MQTT.js
- **Real-time Communication:** MQTT Broker (Mosquitto)
- **Database:** 7 bảng (users, parking_spaces, parking_sessions, transactions, rfid_logs, device_status, system_config)

---

## 🚀 Cài Đặt

### 1. Backend

```bash
cd backend
npm install
```

### 2. Database Setup

Tạo database MySQL:
```sql
CREATE DATABASE parking_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Configuration

Cập nhật `.env` trong thư mục `backend/`:
```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=          # Để trống nếu không có mật khẩu
DB_NAME=parking_db
MQTT_BROKER=mqtt://mosquitto.local:1883
API_BASE_URL=http://localhost:3000
JWT_SECRET=parking-system-secret-key-2026
HOURLY_RATE=50000
MAX_SPACES=9
GRACE_PERIOD_MINUTES=30
```

### 4. MQTT Broker Setup

**Cài đặt Mosquitto:**

**Windows:**
```bash
# Tải từ https://mosquitto.org/download/
# Hoặc dùng chocolatey:
choco install mosquitto

# Thêm cấu hình WebSocket (port 9001)
# File: C:\Program Files\mosquitto\mosquitto.conf
# Thêm dòng:
listener 1883
protocol mqtt

listener 9001
protocol websockets
```

**Linux/Mac:**
```bash
brew install mosquitto
# hoặc
sudo apt-get install mosquitto mosquitto-clients

# Cấu hình WebSocket
sudo nano /etc/mosquitto/mosquitto.conf
# Thêm:
listener 1883
protocol mqtt

listener 9001  
protocol websockets
```

### 5. Chạy Hệ Thống

**Terminal 1 - Start Mosquitto:**
```bash
mosquitto -c /path/to/mosquitto.conf  # Windows: mosquitto.exe -c "C:\Program Files\mosquitto\mosquitto.conf"
```

**Terminal 2 - Start Backend:**
```bash
cd backend
npm run dev  # Dùng nodemon để auto-reload
```

**Browser - Open Frontend:**
```
http://localhost:3000
# Hoặc mở file index.html trực tiếp
```

---

## 🔌 MQTT Topics & Payloads

### Input Topics (Từ sensors/simulation → Backend)

**Topic:** `parking/sensor`

#### 1. RFID Scan (Entry)
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
```

#### 2. RFID Scan (Exit)
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "OUT_GATE"
}
```

#### 3. Slot Update
```json
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "occupied"
}
```

Hoặc:
```json
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "free"
}
```

#### 4. Emergency Stop
```json
{
  "type": "EMERGENCY_STOP",
  "reason": "Manual activation"
}
```

### Output Topics (Từ Backend → Hardware)

**Topic:** `parking/control`

```json
{
  "device": "gate",
  "action": "open",
  "timestamp": "2026-05-16T01:30:00.000Z"
}
```

Actions:
- `gate`: open, close
- `motor`: raise_to_space_1 to raise_to_space_9, lower_floor, stop

---

## 📊 API Endpoints

### Parking Management

```bash
# Danh sách tất cả ô đỗ
GET /api/parking/spaces

# Lấy chi tiết ô đỗ
GET /api/parking/spaces/:id

# Cập nhật trạng thái ô đỗ
PUT /api/parking/spaces/:id
{
  "space_status": "occupied" | "empty" | "maintenance"
}

# Thống kê ô đỗ
GET /api/parking/stats/occupancy

# Danh sách phiên hoạt động
GET /api/parking/sessions/active/list

# Lấy thông tin phiên
GET /api/parking/sessions/:id

# Tính phí
POST /api/parking/calculate-fee
{
  "entry_time": "2026-05-16T10:55:00Z",
  "exit_time": "2026-05-16T15:34:00Z"
}

# Hoạt động gần đây
GET /api/parking/recent-sessions?limit=10
```

---

## 🧪 Test Scenarios (MQTT Explorer)

### Scenario 1: Xe Vào

1. Mở MQTT Explorer → Connect → Host: `mosquitto.local`, Port: `1883`
2. Publish vào topic `parking/sensor`:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
```
3. Quan sát:
   - Frontend: Hiển thị xe vừa vào ô 1
   - Backend logs: "✅ Vehicle entered: Space 1, Session ID: ..."
   - Topic `parking/control`: Nhận lệnh mở barrier

### Scenario 2: Xe Ra

1. Publish vào topic `parking/sensor`:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "OUT_GATE"
}
```
2. Quan sát:
   - Frontend: Ô 1 chuyển sang trống
   - Backend logs: "✅ Vehicle exited: Space 1, Fee: 232500đ"
   - Database: TRANSACTIONS được tạo

### Scenario 3: Manual Slot Update

1. Publish vào topic `parking/sensor`:
```json
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "occupied"
}
```
2. Frontend: Ô 3 chuyển sang occupied (màu đỏ)

---

## 📱 Frontend Functions

### Dashboard
- Hiển thị 9 ô đỗ với trạng thái real-time
- Thống kê: Tổng ô, ô trống, ô đang dùng
- Danh sách phiên hoạt động
- Hoạt động gần nhất

### Control Panel
- **Simulate Entry:** Gửi RFID_SCAN vào cổng vào
- **Simulate Exit:** Gửi RFID_SCAN vào cổng ra
- **Emergency Stop:** Dừng khẩn cấp

### Modal Override
- Click vào ô đỗ để mở modal
- Thay đổi trạng thái thủ công nếu cần

---

## 🔐 Users & Test Data

### Default Test User
- RFID Card: `1234567890`
- Full Name: `Nguyễn Văn A`
- Vehicle Plate: `11B950.32`
- Vehicle Type: `Car`

### Default System Config
- Hourly Rate: 50,000 VNĐ
- Grace Period: 30 phút
- Max Parking Hours: 24 giờ
- Operating Hours: 05:00 - 23:00

---

## 🐛 Troubleshooting

### MQTT Connection Failed
- Kiểm tra Mosquitto service đang chạy: `mosquitto -v`
- Nếu error "Address already in use", port 1883/9001 đã bị dùng
- Thử thay port trong `.env` và cấu hình Mosquitto

### Database Connection Error
- Kiểm tra MySQL service đã bật
- Xác nhận credentials trong `.env` đúng
- Database `parking_db` đã được tạo

### Frontend Cannot Connect Backend
- Kiểm tra backend đang chạy trên port 3000
- CORS setting trong server.js cho phép frontend URL

### MQTT WebSocket Connection Failed
- Kiểm tra Mosquitto có listener port 9001 với protocol websockets
- Test bằng MQTT Explorer trước

---

## 📝 Database Schema

```sql
-- Danh sách bảng
USERS                 -- Người dùng/chủ xe
PARKING_SPACES        -- Ô đỗ (1-9)
PARKING_SESSIONS      -- Phiên gửi xe
TRANSACTIONS          -- Giao dịch thanh toán
RFID_LOGS             -- Nhật ký quẹt thẻ
DEVICE_STATUS         -- Trạng thái thiết bị
SYSTEM_CONFIG         -- Cấu hình hệ thống
```

---

## 🎯 Workflow Entry/Exit

### Entry Flow
1. Quẹt RFID tại cổng vào
2. Backend kiểm tra user
3. Tìm ô trống đầu tiên
4. Tạo PARKING_SESSIONS
5. Update PARKING_SPACES status = "occupied"
6. Gửi lệnh `parking/control`: mở barrier, nâng sàn
7. Frontend hiển thị ô đó thành đỏ (occupied)

### Exit Flow
1. Quẹt RFID tại cổng ra
2. Backend tìm active session của user
3. Tính phí: `billable_hours = CEIL((exit_time - entry_time - grace_period) / 3600)`
4. `total_fee = billable_hours * hourly_rate`
5. Tạo TRANSACTIONS record
6. Update PARKING_SESSIONS: exit_time, total_fee, payment_status='paid'
7. Free parking space: status = "empty"
8. Gửi lệnh `parking/control`: hạ sàn, mở barrier
9. Frontend hiển thị ô đó thành xanh (empty)

---

## 🚀 Next Steps

- [ ] Integrate payment gateway (Momo, VNPay)
- [ ] Add license plate recognition (OpenCV + YOLOv8)
- [ ] Implement QR code system
- [ ] Add admin dashboard
- [ ] Mobile app (React Native/Flutter)
- [ ] Real camera integration
- [ ] SMS/Email notifications

---

**Phiên bản:** 1.0.0  
**Cập nhật lần cuối:** 2026-05-16  
**Tác giả:** Smart Parking Team
