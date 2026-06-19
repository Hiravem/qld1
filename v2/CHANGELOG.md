# Changelog — Smart Parking System v2

Tất cả thay đổi đáng chú ý của phiên bản v2 được ghi tại đây.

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
