# Sub-task 7 — Kiểm thử toàn diện (Excel)

Checklist kiểm thử hệ thống v2 từ phần cứng đến file Excel.

## Chuẩn bị

| # | Việc cần làm | Trạng thái |
|---|--------------|------------|
| 1 | Đóng `database.xlsx` trong Excel | ☐ |
| 2 | Mosquitto chạy port 1883 | ☐ |
| 3 | Backend: `cd v2/backend && npm start` | ☐ |
| 4 | Mở Web: http://localhost:3001/ | ☐ |
| 5 | ESP32 Cổng + Robot đã nạp firmware (`v2/esp32/`) | ☐ |

---

## 7.1 — Quyền ghi Excel

**Quan trọng:** Khi `database.xlsx` đang mở trong Microsoft Excel, Windows **khóa file** → Node.js báo lỗi `Permission Denied` / `EBUSY`.

- Trước khi test: **đóng** file Excel
- Sau khi test: **mở lại** để kiểm tra trực quan (7.4)

---

## 7.2 — Quẹt thẻ RFID (ESP32 thật)

1. Đưa thẻ đã đăng ký trong sheet `users` (ví dụ UID `A3B2C5D4`)
2. Quẹt lên đầu đọc RC522
3. Serial Monitor Cổng hiển thị: `📤 parking/gate/request → {"rfid_card":"..."}`
4. Backend log: `🔐 Gate request` → `📤 MQTT → parking/device/control`

**Không có phần cứng?** Mô phỏng:

```bash
cd v2/backend
npm run simulate:entry    # MQTT giống ESP32
# hoặc
node test-e2e.js          # Test tự động + kiểm Excel
```

---

## 7.3 — Quan sát Web Dashboard

Mở http://localhost:3001/

| Kỳ vọng | |
|---------|--|
| Ô được cấp chuyển **Xanh → Đỏ** | `free` → `occupied` |
| Panel trái: Chỗ trống giảm, Chỗ đang dùng tăng | |
| "Hoạt động gần nhất" có dòng Vào bãi | |
| Tự refresh mỗi 5 giây hoặc bấm "Làm mới dữ liệu" | |

---

## 7.4 — Kiểm tra file Excel

Mở `v2/backend/database/database.xlsx`:

### Sheet `parking_spaces`

| Cột | Trước quẹt | Sau quẹt |
|-----|------------|----------|
| `space_status` | `free` | `occupied` |
| `entry_time` | (trống) | Giờ vào thực tế |

### Sheet `parking_sessions`

| Cột | Kỳ vọng |
|-----|---------|
| Dòng mới | +1 dòng |
| `user_id` | Khớp user thẻ quẹt |
| `space_id` | Ô vừa cấp |
| `entry_time` | Giờ quẹt thẻ |
| `exit_time` | (trống) |
| `payment_status` | `pending` |

---

## Test tự động

```bash
cd v2/backend
# Đóng Excel trước!
node test-e2e.js
```

Script sẽ: reset DB → mô phỏng quẹt thẻ → đọc lại Excel → gọi API `/api/parking`.

---

## Xe ra (bổ sung)

Quẹt lại cùng thẻ hoặc `npm run simulate:exit`:

- `parking_spaces`: ô về `free`
- `parking_sessions`: `exit_time`, `total_fee`, `payment_status` = `completed`
- Web: ô **Đỏ → Xanh**

---

## Xử lý lỗi thường gặp

| Lỗi | Nguyên nhân | Cách sửa |
|-----|-------------|----------|
| Permission Denied khi ghi Excel | File đang mở | Đóng Excel |
| Web không đổi màu | Backend chưa chạy / sai port | `npm start` port 3001 |
| Thẻ không hợp lệ | UID chưa có trong `users` | Thêm `rfid_card` vào Excel |
| MQTT timeout | Mosquitto chưa chạy | `v2/mosquitto/scripts/start-mosquitto.bat` |
