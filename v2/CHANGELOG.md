# Changelog — Smart Parking System v2

Tất cả thay đổi đáng chú ý của phiên bản v2 được ghi tại đây.

## [2.0.7] — 2026-06-20

### Added
- `v2/backend/start.bat` — khởi động hệ thống v2.
- `v2/backend/conf.bat` — cấu hình `.env` tương tác.
- `v2/backend/delete.bat` — reset/xóa `database.xlsx` và file tạm.

## [2.0.6] — 2026-06-19

### Added (Sub-task 7)
- **test-e2e.js** — kiểm thử tự động: quẹt thẻ mô phỏng → xác minh Excel + API Web.
- **TESTING.md** — checklist kiểm thử toàn diện (7.1–7.4).

## [2.0.5] — 2026-06-19

### Added (Sub-task 6)
- **v2/esp32/gate/** — ESP32 Cổng: RFID-RC522 → `parking/gate/request`, nhận `parking/device/control` mở Servo.
- **v2/esp32/robot/** — ESP32 Robot: subscribe `parking/robot/control`, `MOVE_TO_SPACE` / `PICKUP_FROM_SPACE` theo `space_number` (1–9).
- **v2/esp32/include/config.h** — WiFi, MQTT, GPIO dùng chung.
- **gateHandler** — tự nhận vào/ra khi quẹt cùng cổng (phiên active trong Excel).

## [2.0.4] — 2026-06-19

### Added (Sub-task 5)
- **v2/index.html** — giữ nguyên giao diện 9 ô, đồng bộ API v2 (Excel).
- `refreshStatus()` — `GET /api/parking`, `/stats`, `/sessions/*` → tô Xanh (`free`) / Đỏ (`occupied`).
- `submitOverride()` — `PUT /api/parking/:id` với `space_status: free|occupied` → ghi Excel.
- Backend serve static `v2/index.html` tại `http://localhost:3001/`.

## [2.0.3] — 2026-06-19

### Added (Sub-task 4)
- **Mosquitto** — `v2/mosquitto/mosquitto.conf` (port 1883 + WebSocket 9001), script `setup-mosquitto.bat` / `start-mosquitto.bat`.
- **mqtt/mqttClient.js** — kết nối broker, subscribe `parking/gate/request` + `parking/sensor`, publish `device/control` & `robot/control`.
- **mqtt/gateHandler.js** — nhận quẹt thẻ ESP32 → `parkingController.handleEntry/Exit`.
- **config/config.js** + `.env.example` — cấu hình MQTT & parking.
- **parkingRoutes.js** — API Frontend đầy đủ (`GET /`, `PUT /:id`, sessions, stats, entry/exit).
- **simulate-mqtt.js** — test quẹt thẻ không cần ESP32.

## [2.0.2] — 2026-06-19

### Changed (Sub-task 3)
- **userController.js** — thay MySQL bằng `readExcel('users')` + `.find()` theo `rfid_card`.
- **parkingController.handleEntry** — `readExcel('parking_spaces')` tìm ô `free` → `sessions.push()` + `writeExcel('parking_sessions')` → cập nhật `occupied` + `writeExcel('parking_spaces')`.
- **parkingController.calculateFee** — dùng `moment` so sánh `entry_time` (từ Excel) với giờ hiện tại, nhân `HOURLY_RATE`.
- Thêm API `POST /api/parking/calculate-fee`.

## [2.0.1] — 2026-06-19

### Added (Sub-task 2)
- Cài đặt đầy đủ thư viện: `express`, `exceljs`, `moment`, `cors`, `dotenv`, `mqtt`.
- Nâng cấp `backend/database/excelDb.js`:
  - `readExcel(sheetName)` — đọc sheet → mảng object, chuẩn hóa Date/rich-text, bỏ dòng trống.
  - `writeExcel(sheetName, dataArray)` — rebuild sheet + ghi đè, lưu an toàn qua file tạm (`database.tmp.xlsx`).
- Tích hợp `dotenv` vào `server.js`.

## [2.0.0] — 2026-06-19

### Added
- Tạo folder `v2/` tách biệt khỏi backend v1 (MySQL).
- File `backend/database/database.xlsx` với 3 sheet:
  - **users** — 3 dòng mẫu (RFID: `A3B2C5D4`, `B1C2D3E4`, `C5D6E7F8`).
  - **parking_spaces** — 9 ô (số 1–9), trạng thái ban đầu `free`.
  - **parking_sessions** — header đầy đủ, chưa có dòng dữ liệu.
- Module `backend/database/excelDb.js` — `readExcel`, `writeExcel`, `appendRow` dùng ExcelJS.
- Script `backend/database/init-database.js` — khởi tạo/tạo lại file Excel.
- Backend Node.js Express (`v2/backend/`):
  - `userController` — tra cứu & xác thực RFID từ sheet `users`.
  - `parkingController` — quản lý ô đỗ, phiên gửi xe, logic xe vào/ra.
  - `parkingRoutes` — `GET/PUT /api/parking`, `POST /api/parking/entry|exit`.
  - `userRoutes` — `GET /api/users`, `POST /api/users/validate-rfid`.
- Tài liệu `README.md` mô tả cấu trúc, API và hướng dẫn chạy.

### Changed
- Trạng thái ô trống đổi từ `empty` (v1) sang `free` (v2) theo spec đồ án.
- Port mặc định backend: **3001** (tránh xung đột với v1 port 3000).

### Notes
- Chưa tích hợp MQTT broker trong v2 — API trả về object `mqtt` để tích hợp sau.
- Đóng `database.xlsx` trước khi backend ghi dữ liệu.
