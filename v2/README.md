# Smart Parking System v2

Phiên bản v2 của hệ thống quản lý bãi đỗ xe thông minh, sử dụng **Microsoft Excel (`database.xlsx`)** làm cơ sở dữ liệu trung tâm thay cho MySQL.

## Cấu trúc thư mục

```
v2/
├── README.md
├── CHANGELOG.md
├── backend/
│   ├── database/
│   │   ├── database.xlsx       # CSDL Excel (3 sheet)
│   │   ├── excelDb.js          # Đọc/ghi Excel (ExcelJS)
│   │   └── init-database.js    # Script khởi tạo database
│   ├── server.js
│   ├── package.json
│   ├── controllers/
│   │   ├── userController.js
│   │   └── parkingController.js
│   ├── routes/
│   │   ├── parkingRoutes.js
│   │   └── userRoutes.js
│   └── middleware/
│       └── errorHandler.js
```

## Cấu hình Excel (`database.xlsx`)

### Sheet `users`
| Cột | Mô tả |
|-----|-------|
| `user_id` | ID người dùng |
| `rfid_card` | Mã UID thẻ RFID (HEX, in hoa) |
| `full_name` | Họ tên |
| `vehicle_plate` | Biển số xe |
| `is_active` | `1` = hoạt động, `0` = vô hiệu |

**Dữ liệu mẫu:** 3 user (2 active, 1 inactive).

| user_id | rfid_card | full_name | vehicle_plate | is_active |
|---------|-----------|-----------|---------------|-----------|
| 1 | A3B2C5D4 | Nguyễn Văn A | 30A-123.45 | 1 |
| 2 | B1C2D3E4 | Trần Thị B | 29B-456.78 | 1 |
| 3 | C5D6E7F8 | Lê Văn C | 51F-789.01 | 0 |

### Sheet `parking_spaces`
| Cột | Mô tả |
|-----|-------|
| `space_id` | ID ô đỗ |
| `space_number` | Số hiển thị (1–9) |
| `space_status` | `free` hoặc `occupied` |
| `is_manual` | `1` nếu can thiệp thủ công từ Web |
| `entry_time` | Thời gian xe vào ô |

**Dữ liệu mẫu:** 9 ô (1–9), tất cả `space_status = free`.

### Sheet `parking_sessions`
| Cột | Mô tả |
|-----|-------|
| `session_id` | ID phiên gửi xe |
| `user_id` | Liên kết `users` |
| `vehicle_plate` | Biển số tại thời điểm vào |
| `space_id` | Ô đỗ được cấp |
| `entry_time` | Giờ vào |
| `exit_time` | Giờ ra (null nếu đang gửi) |
| `total_fee` | Phí (VND) |
| `payment_status` | `pending` / `completed` |

## Khởi động

```bash
cd v2/backend
npm install
npm run init-db    # Tạo lại database.xlsx nếu cần
npm start          # http://localhost:3001
```

> **Lưu ý:** Đóng file `database.xlsx` trong Excel trước khi chạy backend — Windows khóa file khi đang mở.

## API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/health` | Kiểm tra trạng thái server |
| GET | `/api/parking` | Lấy trạng thái 9 ô đỗ |
| PUT | `/api/parking/:id` | Cập nhật thủ công (`body: { space_status }`) |
| POST | `/api/parking/entry` | Xe vào — `{ "rfid_card": "A3B2C5D4" }` |
| POST | `/api/parking/exit` | Xe ra — `{ "rfid_card": "A3B2C5D4" }` |
| GET | `/api/parking/sessions/recent` | Lịch sử phiên gần đây |
| GET | `/api/parking/sessions/active` | Phiên đang hoạt động |
| GET | `/api/users` | Danh sách user |
| POST | `/api/users/validate-rfid` | Xác thực thẻ RFID |

## Luồng xe vào (Backend logic)

1. Nhận `rfid_card` → tra sheet `users`
2. Tìm ô trống đầu tiên (`space_status === 'free'`)
3. Ghi dòng mới vào `parking_sessions`
4. Cập nhật ô tương ứng thành `occupied`
5. Trả về lệnh MQTT mẫu (`gate: open`, `robot: MOVE_TO_SPACE`)

## So sánh v1 vs v2

| | v1 (root/backend) | v2 |
|--|-------------------|-----|
| Database | MySQL | Excel (`database.xlsx`) |
| Port mặc định | 3000 | 3001 |
| Trạng thái ô trống | `empty` | `free` |
