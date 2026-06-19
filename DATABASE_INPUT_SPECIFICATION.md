# XÁC ĐỊNH DỮ LIỆU ĐẦU VÀO - CƠ SỞ DỮ LIỆU BÃI ĐỖ XE THÔNG MINH

## 1. PHÂN TÍCH YÊU CẦU DỮ LIỆU

Dựa trên kiến trúc hệ thống và giao diện web, các bảng dữ liệu cần thiết:

---

## 2. CẤU TRÚC CÁC BẢNG DATABASE

### 📋 Bảng 1: USERS (Người dùng)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| user_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID người dùng |
| rfid_card | VARCHAR(20) | UNIQUE, NOT NULL | Mã thẻ RFID |
| full_name | VARCHAR(100) | NOT NULL | Họ tên chủ xe |
| phone | VARCHAR(15) | | Số điện thoại |
| email | VARCHAR(100) | UNIQUE | Email liên hệ |
| vehicle_plate | VARCHAR(15) | NOT NULL | Biển số xe |
| vehicle_type | ENUM('Car', 'Motorcycle', 'Truck') | NOT NULL | Loại xe |
| is_active | BOOLEAN | DEFAULT TRUE | Trạng thái tài khoản |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |
| updated_at | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Ngày cập nhật |

**Dữ liệu mẫu:**
```
user_id=1, rfid_card=1234567890AB, full_name=Nguyễn Văn A
phone=0901234567, email=nguyenvana@gmail.com, vehicle_plate=11B950.32
vehicle_type=Car, is_active=1, created_at=2025-06-18 10:00:00
```

---

### 🅿️ Bảng 2: PARKING_SPACES (Chỗ đỗ xe)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| space_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID chỗ đỗ |
| space_number | INT | UNIQUE, NOT NULL | Số hiệu ô đỗ (1-9) |
| space_status | ENUM('empty', 'occupied', 'maintenance') | DEFAULT 'empty' | Trạng thái |
| current_user_id | INT | FOREIGN KEY (NULLABLE) | ID người dùng hiện tại |
| entry_time | DATETIME | NULLABLE | Thời gian vào |
| exit_time | DATETIME | NULLABLE | Thời gian ra (dự kiến) |
| hourly_rate | DECIMAL(10,2) | DEFAULT 50000 | Đơn giá/giờ (VNĐ) |
| updated_at | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Lần cập nhật cuối |

**Dữ liệu mẫu:**
```
space_id=1, space_number=1, space_status='occupied', current_user_id=1
entry_time=2025-06-18 10:55:01, hourly_rate=50000
```

---

### 📊 Bảng 3: PARKING_SESSIONS (Lịch sử gửi xe)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| session_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID phiên gửi xe |
| user_id | INT | FOREIGN KEY, NOT NULL | ID người dùng |
| vehicle_plate | VARCHAR(15) | NOT NULL | Biển số xe |
| space_id | INT | FOREIGN KEY | ID chỗ đỗ được sử dụng |
| entry_time | DATETIME | NOT NULL | Thời gian vào (từ RFID) |
| exit_time | DATETIME | NULLABLE | Thời gian ra |
| duration_minutes | INT | NULLABLE | Thời gian gửi (phút) |
| hourly_rate | DECIMAL(10,2) | DEFAULT 50000 | Đơn giá áp dụng |
| total_fee | DECIMAL(12,2) | NULLABLE | Tổng phí (VNĐ) |
| payment_status | ENUM('pending', 'paid', 'overdue') | DEFAULT 'pending' | Trạng thái thanh toán |
| payment_method | ENUM('cash', 'card', 'digital_wallet') | NULLABLE | Phương thức thanh toán |
| payment_time | DATETIME | NULLABLE | Thời gian thanh toán |
| notes | TEXT | | Ghi chú |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày tạo record |

**Dữ liệu mẫu:**
```
session_id=101, user_id=1, vehicle_plate=11B950.32, space_id=1
entry_time=2025-06-18 10:55:01, exit_time=2025-06-18 15:34:02
duration_minutes=279, hourly_rate=50000, total_fee=232500
payment_status='paid', payment_method='card', payment_time=2025-06-18 15:35:00
```

---

### 💰 Bảng 4: TRANSACTIONS (Giao dịch thanh toán)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| transaction_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID giao dịch |
| session_id | INT | FOREIGN KEY, NOT NULL | Liên kết đến lịch sử gửi xe |
| user_id | INT | FOREIGN KEY, NOT NULL | ID người dùng thanh toán |
| amount | DECIMAL(12,2) | NOT NULL | Số tiền (VNĐ) |
| payment_method | ENUM('cash', 'card', 'digital_wallet') | NOT NULL | Cách thanh toán |
| transaction_status | ENUM('pending', 'success', 'failed', 'cancelled') | DEFAULT 'pending' | Trạng thái |
| payment_time | DATETIME | NOT NULL | Thời gian thanh toán |
| transaction_code | VARCHAR(50) | UNIQUE | Mã giao dịch (từ cổng thanh toán) |
| notes | TEXT | | Ghi chú |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Ngày tạo |

**Dữ liệu mẫu:**
```
transaction_id=1001, session_id=101, user_id=1, amount=232500
payment_method='card', transaction_status='success', payment_time=2025-06-18 15:35:00
transaction_code='TXN20250618001'
```

---

### 🔧 Bảng 5: DEVICE_STATUS (Trạng thái thiết bị)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| device_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID thiết bị |
| device_name | VARCHAR(100) | NOT NULL | Tên thiết bị (TB6600, Servo, IR Sensor, etc.) |
| device_status | ENUM('online', 'offline', 'error', 'maintenance') | DEFAULT 'offline' | Trạng thái |
| last_heartbeat | DATETIME | NULLABLE | Lần gửi heartbeat cuối |
| error_message | TEXT | | Thông báo lỗi (nếu có) |
| updated_at | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Lần cập nhật |

**Dữ liệu mẫu:**
```
device_id=1, device_name='TB6600 Motor Driver', device_status='online'
last_heartbeat=2025-06-18 15:34:50
```

---

### 📱 Bảng 6: RFID_LOGS (Nhật ký RFID)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| log_id | INT | PRIMARY KEY, AUTO_INCREMENT | ID nhật ký |
| rfid_card | VARCHAR(20) | NOT NULL | Mã thẻ RFID quẹt |
| user_id | INT | FOREIGN KEY (NULLABLE) | ID người dùng (nếu hợp lệ) |
| action | ENUM('entry', 'exit') | NOT NULL | Hành động (vào/ra) |
| scan_time | DATETIME | NOT NULL | Thời gian quẹt thẻ |
| is_valid | BOOLEAN | DEFAULT TRUE | Thẻ có hợp lệ không |
| reason_if_invalid | VARCHAR(100) | | Lý do nếu thẻ không hợp lệ |
| location | VARCHAR(50) | | Vị trí quẹt thẻ (Cổng vào/ra) |

**Dữ liệu mẫu:**
```
log_id=5001, rfid_card=1234567890AB, user_id=1, action='entry'
scan_time=2025-06-18 10:55:01, is_valid=1, location='Gate_Entry'
```

---

### ⚙️ Bảng 7: SYSTEM_CONFIG (Cấu hình hệ thống)
| Trường | Kiểu dữ liệu | Ràng buộc | Mô tả |
|:---|:---|:---|:---|
| config_id | INT | PRIMARY KEY | ID cấu hình |
| config_key | VARCHAR(100) | UNIQUE, NOT NULL | Khóa cấu hình |
| config_value | TEXT | NOT NULL | Giá trị cấu hình |
| description | VARCHAR(255) | | Mô tả |
| updated_at | TIMESTAMP | ON UPDATE CURRENT_TIMESTAMP | Lần cập nhật |

**Dữ liệu mẫu:**
```
config_key='HOURLY_RATE', config_value='50000', description='Đơn giá hàng giờ (VNĐ)'
config_key='MAX_SPACES', config_value='9', description='Số lượng ô đỗ tối đa'
config_key='MQTT_BROKER', config_value='mosquitto.local:1883', description='Địa chỉ MQTT Broker'
config_key='OPERATING_HOURS_START', config_value='05:00', description='Giờ mở cửa'
config_key='OPERATING_HOURS_END', config_value='23:00', description='Giờ đóng cửa'
```

---

## 3. QUAN HỆ GIỮA CÁC BẢNG

```
USERS (1) ─────────────── (N) PARKING_SESSIONS
  │                           │
  │                           ├─── FK: user_id
  │                           └─── FK: space_id
  │
  └─ user_id → RFID_LOGS (N)
  │            │
  │            └─── FK: rfid_card


PARKING_SPACES (1) ──────── (N) PARKING_SESSIONS
  │                             │
  └─── space_id ────────────────┘


PARKING_SESSIONS (1) ────── (N) TRANSACTIONS
                                 │
                                 └─── FK: session_id, user_id
```

---

## 4. DỮ LIỆU CẦN NHẬP VÀO LÚC KHỞI TẠO (SEED DATA)

### Khởi tạo bảng SYSTEM_CONFIG
```sql
INSERT INTO system_config (config_key, config_value, description) VALUES
('HOURLY_RATE', '50000', 'Đơn giá hàng giờ (VNĐ)'),
('MAX_SPACES', '9', 'Số lượng ô đỗ tối đa'),
('MQTT_BROKER', 'mosquitto.local:1883', 'Địa chỉ MQTT Broker'),
('MQTT_TOPIC_SENSOR', 'parking/sensor', 'Topic MQTT nhận dữ liệu sensor'),
('MQTT_TOPIC_CONTROL', 'parking/control', 'Topic MQTT gửi lệnh điều khiển'),
('OPERATING_HOURS_START', '05:00', 'Giờ mở cửa'),
('OPERATING_HOURS_END', '23:00', 'Giờ đóng cửa'),
('GRACE_PERIOD_MINUTES', '30', 'Thời gian miễn phí (phút)'),
('MAX_PARKING_HOURS', '24', 'Thời gian gửi xe tối đa (giờ)');
```

### Khởi tạo bảng PARKING_SPACES
```sql
INSERT INTO parking_spaces (space_number, space_status, hourly_rate) VALUES
(1, 'empty', 50000),
(2, 'empty', 50000),
(3, 'empty', 50000),
(4, 'empty', 50000),
(5, 'empty', 50000),
(6, 'empty', 50000),
(7, 'empty', 50000),
(8, 'empty', 50000),
(9, 'empty', 50000);
```

### Khởi tạo bảng DEVICE_STATUS
```sql
INSERT INTO device_status (device_name, device_status) VALUES
('TB6600 Motor Driver', 'offline'),
('Servo Barrier', 'offline'),
('IR Sensor Gate', 'offline'),
('Ultrasonic Sensor', 'offline'),
('RFID Reader', 'offline'),
('ESP32 Controller', 'offline');
```

---

## 5. LUỒNG DỮ LIỆU VÀO HỆ THỐNG

### 🚗 Khi xe vào (Entry Flow)
1. **ESP32 gửi RFID** → `rfid_card` → Nhận vào bảng `RFID_LOGS`
2. **Web kiểm tra** → Tìm `user_id` từ `USERS` (WHERE `rfid_card` = ...)
3. **Tạo SESSION mới** → INSERT vào `PARKING_SESSIONS` với:
   - `user_id`, `vehicle_plate`, `entry_time`, `payment_status='pending'`
4. **Gán chỗ đỗ** → UPDATE `PARKING_SPACES` SET `space_status='occupied'`, `current_user_id`
5. **Điều khiển máy** → Gửi lệnh via MQTT để nâng sàn/mở barrier

### 🚗 Khi xe ra (Exit Flow)
1. **ESP32 gửi RFID** → Tạo record trong `RFID_LOGS` với `action='exit'`
2. **Web tìm SESSION** → SELECT từ `PARKING_SESSIONS` WHERE `user_id` = ... AND `exit_time` IS NULL
3. **Tính phí** → 
   - Lấy `entry_time` và `exit_time`
   - Tính `duration_minutes = (exit_time - entry_time) / 60`
   - `total_fee = CEILING(duration_minutes / 60) * hourly_rate`
4. **Tạo giao dịch** → INSERT vào `TRANSACTIONS` với trạng thái `pending`
5. **Thu tiền** → Giao tiếp với cổng thanh toán
6. **Cập nhật SESSION** → UPDATE `PARKING_SESSIONS` SET `exit_time`, `total_fee`, `payment_status='paid'`
7. **Giải phóng chỗ đỗ** → UPDATE `PARKING_SPACES` SET `space_status='empty'`
8. **Điều khiển máy** → Gửi lệnh hạ sàn/mở barrier để xe ra

---

## 6. YÊUVÀU CHI TIẾT DỮ LIỆU ĐẦU VÀO

### Từ IoT/ESP32:
- ✅ `rfid_card`: Mã thẻ RFID quẹt vào/ra
- ✅ `action`: entry hoặc exit
- ✅ `scan_time`: Timestamp quẹt thẻ
- ✅ `sensor_data`: Trạng thái các cảm biến (IR, HC-SR04)
- ✅ `device_status`: Trạng thái thiết bị TB6600, Servo

### Từ giao diện Web:
- ✅ `full_name`: Tên người dùng
- ✅ `phone`: Số điện thoại
- ✅ `vehicle_plate`: Biển số xe
- ✅ `vehicle_type`: Loại xe
- ✅ `payment_method`: Cách thanh toán (cash, card, digital wallet)

### Tự động tính toán:
- ✅ `duration_minutes`: (exit_time - entry_time) / 60
- ✅ `total_fee`: CEILING(duration_minutes / 60) * hourly_rate
- ✅ `entry_time`: Timestamp từ RFID
- ✅ `exit_time`: Timestamp từ RFID

---

## 7. ỨNG DỤNG THỰC TẾ

**Kịch bản: Xe 11B950.32 vào bãi đỗ**

```
[10:55:01] RFID quẹt thẻ 1234567890AB (entry)
          ↓
INSERT RFID_LOGS: log_id=5001, rfid_card='1234567890AB', action='entry', scan_time='2025-06-18 10:55:01'
          ↓
SELECT user_id=1 từ USERS (WHERE rfid_card='1234567890AB')
          ↓
INSERT PARKING_SESSIONS: session_id=101, user_id=1, vehicle_plate='11B950.32', 
                         entry_time='2025-06-18 10:55:01', payment_status='pending'
          ↓
UPDATE PARKING_SPACES: space_id=1, space_status='occupied', current_user_id=1
          ↓
MQTT: topic='parking/control' → message='OPEN_BARRIER,RAISE_FLOOR_TO_SPACE_1'

[15:34:02] RFID quẹt thẻ ra
          ↓
duration_minutes = (15:34:02 - 10:55:01) / 60 = 279 phút
total_fee = CEILING(279 / 60) * 50000 = 5 * 50000 = 250000 VNĐ
          ↓
UPDATE PARKING_SESSIONS: session_id=101, exit_time='2025-06-18 15:34:02', 
                         total_fee=250000, payment_status='paid'
          ↓
INSERT TRANSACTIONS: transaction_id=1001, session_id=101, amount=250000, 
                     payment_status='success', transaction_time='2025-06-18 15:35:00'
          ↓
UPDATE PARKING_SPACES: space_id=1, space_status='empty', current_user_id=NULL
          ↓
MQTT: topic='parking/control' → message='LOWER_FLOOR,OPEN_BARRIER'
```

---

## 8. KIỂM ĐỊNH DỮ LIỆU (Data Validation)

| Dữ liệu | Kiểu kiểm tra | Quy tắc |
|:---|:---|:---|
| rfid_card | Format | Độ dài 16-20 ký tự |
| vehicle_plate | Format | Định dạng: (\d{2}[A-Z]\d{3,4}\.\d{2}) |
| phone | Format | Số điện thoại Việt Nam (10-11 chữ số) |
| email | Format | Email hợp lệ |
| duration_minutes | Logic | > 0 |
| total_fee | Logic | ≥ 0, không âm |
| payment_status | Enum | Chỉ: pending, paid, overdue |
| space_number | Range | 1-9 |
| hourly_rate | Range | > 0 |

