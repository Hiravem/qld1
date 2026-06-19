# 🧪 Hướng Dẫn Giả Lập MQTT - Bãi Đỗ Xe Thông Minh

Tài liệu này hướng dẫn cách sử dụng **MQTT Explorer** để test các kịch bản của hệ thống bãi đỗ xe 9 ô thay vì sử dụng phần cứng ESP32 thật.

---

## 📦 Công Cụ Cần Thiết

| Công Cụ | Mô Tả | Cài Đặt |
|---------|-------|--------|
| **MQTT Explorer** | GUI test MQTT messages | [mqtt-explorer.com](http://mqtt-explorer.com/) |
| **Mosquitto Broker** | MQTT server | Windows/Mac/Linux package |
| **Backend (đã chạy)** | Node.js server port 3000 | `npm run dev` |
| **Frontend (đã mở)** | Browser http://localhost:3000 | Mở index.html |

### Thông Số Kết Nối
```
Host: mosquitto.local (hoặc 127.0.0.1)
Port: 1883
Protocol: MQTT
```

---

## 🎯 Các Kịch Bản Test

### Kịch Bản 1: Xe Vào Bãi Đỗ (Entry)

**Mục đích:** Mô phỏng một chiếc xe quẹt thẻ RFID tại cổng vào.

**Bước thực hiện:**

1. Mở MQTT Explorer
2. Connect đến broker (mosquitto.local:1883)
3. Publish message vào topic: **`parking/sensor`**
4. Message payload:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
```
5. Click **Publish**

**Kết quả mong đợi:**
- ✅ Backend logs: `✅ Vehicle entered: Space 1, Session ID: ...`
- ✅ Topic `parking/control` nhận lệnh: `{"device": "gate", "action": "open"}`
- ✅ Frontend: Ô 1 chuyển thành đỏ (occupied), số ô trống giảm đi 1
- ✅ Database: `parking_sessions` tạo record mới

**Verify:**
```bash
# Kiểm tra database
SELECT * FROM parking_sessions WHERE exit_time IS NULL;
# Kết quả: session_id, user_id=1, entry_time=NOW(), payment_status='pending'
```

---

### Kịch Bản 2: Cập Nhật Cảm Biến Ô Đỗ (Manual Slot Update)

**Mục đích:** Mô phỏng cảm biến hồng ngoại tại ô đỗ phát hiện xe.

**Bước thực hiện:**

1. Publish vào topic: **`parking/sensor`**
2. Message payload:
```json
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "occupied"
}
```

**Kết quả mong đợi:**
- ✅ Frontend: Ô 3 hiển thị màu đỏ (occupied)
- ✅ Backend logs: `✅ Space 3 updated to occupied`
- ✅ Topic `parking/status/spaces` publish: `{"space_number": 3, "status": "occupied"}`
- ✅ Database: `parking_spaces` cập nhật `space_status = "occupied"`

---

### Kịch Bản 3: Xe Ra Bãi Đỗ (Exit)

**Mục đích:** Mô phỏng xe quẹt RFID tại cổng ra và tính phí tự động.

**Bước thực hiện:**

1. **Yêu cầu:** Xe phải đã vào bãi (đã thực hiện Kịch bản 1)
2. Publish vào topic: **`parking/sensor`**
3. Message payload:
```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "OUT_GATE"
}
```

**Kết quả mong đợi:**
- ✅ Backend logs: 
  ```
  ✅ Vehicle exited: Space 1, Fee: 232500đ, Session ID: 101
  ```
- ✅ Tính phí: `(exit_time - entry_time - 30min grace) / 60 * 50000`
- ✅ Topic `parking/control` gửi lệnh: mở barrier, hạ sàn
- ✅ Frontend: Ô 1 chuyển xanh (empty)
- ✅ Database:
  ```sql
  -- parking_sessions
  session_id=101, exit_time=NOW(), total_fee=232500, payment_status='paid'
  
  -- transactions
  transaction_id=1001, session_id=101, amount=232500, transaction_status='success'
  ```

---

### Kịch Bản 4: Dừng Khẩn Cấp (Emergency Stop)

**Mục đích:** Test tính năng dừng khẩn cấp từ giao diện web hoặc MQTT.

**Bước thực hiện:**

**Cách 1: Từ Frontend**
1. Click button **"🚨 Dừng khẩn cấp"** trên dashboard
2. Hoặc gửi MQTT message:

**Cách 2: Từ MQTT**
1. Publish vào topic: **`parking/sensor`**
2. Message payload:
```json
{
  "type": "EMERGENCY_STOP",
  "reason": "Manual activation from MQTT Explorer"
}
```

**Kết quả mong đợi:**
- ✅ Backend logs: `🚨 Emergency stop activated`
- ✅ Topic `parking/control` gửi lệnh: stop motor, close gate
- ✅ Frontend: Hiển thị thông báo đỏ (error)
- ✅ Database: `device_status` ghi lại sự kiện

---

## 📊 Real-time Monitoring

### Kiểm Tra Topics Đang Publish

1. Mở MQTT Explorer
2. Subscribe vào topic: **`parking/#`** (wildcard để capture tất cả)
3. Quan sát các message nhận được:
   - `parking/sensor` - Dữ liệu từ sensors
   - `parking/control` - Lệnh điều khiển
   - `parking/status/spaces` - Trạng thái cập nhật

### View Topic Payload
```
Topic: parking/sensor
Payload: {"type":"RFID_SCAN","rfid_card":"1234567890",...}

Topic: parking/control
Payload: {"device":"gate","action":"open",...}

Topic: parking/status/spaces
Payload: {"space_number":3,"status":"occupied",...}
```

---

## 💾 Lưu Template trong MQTT Explorer (Favorites)

MQTT Explorer có tính năng **Favorites** để lưu các message thường dùng:

1. Publish message
2. Khi message được publish, click icon **⭐ Favorite** bên dưới
3. Lần sau chỉ cần click message trong Favorites list để gửi lại

### Favorites nên lưu:
- Entry RFID scan
- Exit RFID scan
- Slot occupied update
- Slot free update
- Emergency stop

---

## 🧮 Tính Toán Phí Tự Động

Hệ thống tính phí theo công thức:

```
Duration (minutes) = (exit_time - entry_time) / 60
Billable Minutes = MAX(0, Duration - Grace Period)
Billable Hours = CEIL(Billable Minutes / 60)
Total Fee = Billable Hours * Hourly Rate
```

### Ví dụ:
```
Entry Time:       10:55 AM
Exit Time:        3:34 PM (15:34)
Duration:         4 hours 39 minutes = 279 minutes
Grace Period:     30 minutes
Billable Minutes: 279 - 30 = 249 minutes
Billable Hours:   CEIL(249/60) = 5 hours
Hourly Rate:      50,000 VNĐ
Total Fee:        5 * 50,000 = 250,000 VNĐ
```

---

## ❌ Troubleshooting

### MQTT Explorer không kết nối được
**Giải pháp:**
- Kiểm tra Mosquitto service đang chạy: `mosquitto -v`
- Thử hostname khác: `127.0.0.1` thay vì `mosquitto.local`
- Kiểm tra firewall cho phép port 1883

### Không thấy message trên topic
**Giải pháp:**
- Kiểm tra backend đang chạy (`npm run dev`)
- Verify topic name chính xác: `parking/sensor`
- Kiểm tra payload JSON hợp lệ (không có lỗi syntax)

### Backend không xử lý message
**Giải pháp:**
- Kiểm tra backend logs có error không
- Verify RFID card `1234567890` tồn tại trong database
- Kiểm tra ô đỗ còn trống (không phải maintenance)

### Frontend không cập nhật
**Giải pháp:**
- Kiểm tra frontend đang load page từ `http://localhost:3000`
- F12 → Console để xem error
- Refresh page (Ctrl+R)
- Kiểm tra WebSocket connection (Chrome DevTools → Network)

---

## 📝 Test Checklist

- [ ] Backend chạy (port 3000, MQTT connected)
- [ ] Mosquitto broker chạy (port 1883)
- [ ] MQTT Explorer kết nối được
- [ ] Frontend load được và hiển thị 9 ô
- [ ] Scenario 1: Xe vào → Ô 1 đỏ
- [ ] Scenario 2: Cảm biến update → Ô 3 đỏ
- [ ] Scenario 3: Xe ra → Ô 1 xanh, hiển thị phí
- [ ] Scenario 4: Emergency stop → Backend log và UI update
- [ ] Database records được tạo đúng
- [ ] API endpoints hoạt động (`/api/parking/spaces`, etc.)

---

## 🎓 Hướng Dẫn Cho Phòng Vấn Đồ Án

**Chuẩn bị:**
1. Có 2 màn hình: 1 MQTT Explorer, 1 Frontend
2. Lưu các Favorites sẵn trong MQTT Explorer
3. Terminal chạy backend để show logs

**Demo Flow:**
1. Giải thích kiến trúc MQTT
2. Show message vào bãi (thay đổi frontend real-time)
3. Show message ra khỏi bãi (tính phí tự động)
4. Kiểm tra database có records
5. Giải thích luồng dữ liệu
6. Q&A

---

**Phiên bản:** 1.0.0  
**Cập nhật:** 2026-05-16
