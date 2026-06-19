# 🚗 Hệ Thống Quản Lý Bãi Xe Thông Minh Tự Động Kết Hợp IoT & Robot 3 Trục

Hệ thống quản lý bãi đỗ xe thông minh tự động (Automated Parking System - APS) là giải pháp tích hợp công nghệ nhận dạng thẻ từ RFID, truyền tin thời gian thực qua giao thức MQTT, giám sát trực quan trên Web Dashboard và hệ thống cơ cấu cơ học (Robot di chuyển xe) để tự động hóa toàn bộ quy trình đỗ xe một cách tinh gọn. 

Hệ thống sử dụng **Microsoft Excel làm Cơ sở dữ liệu trung tâm**, giúp tối ưu hóa việc triển khai, không yêu cầu cài đặt các hệ quản trị dữ liệu cồng kềnh, phù hợp cho các mô hình sa bàn demo công nghệ cao.

---

## 📐 1. Kiến Trúc Hệ Thống (Kiến Trúc Mô Hình)

Hệ thống được thiết kế dựa trên mô hình kiến trúc đa lớp mở rộng cho các hệ thống IoT, đảm bảo tính độc lập và khả năng mở rộng:

1. **Lớp Giao Diện (Frontend Layer - Web Dashboard):** Hiển thị sơ đồ lưới 9 ô đỗ xe thời gian thực (Xanh: Trống, Đỏ: Có xe), bảng nhật ký hoạt động gần đây và thanh điều khiển khẩn cấp/ghi đè thủ công.
2. **Lớp Điều Phối & Logic (Backend Layer - Node.js Express):** Tiếp nhận dữ liệu từ API và MQTT, xử lý logic nghiệp vụ thông qua các Controller (`userController`, `parkingController`, `deviceController`) và tương tác trực tiếp với dữ liệu tệp tin.
3. **Lớp Dữ Liệu (Data Layer - Excel Database):** Lưu trữ thông tin bền vững dưới dạng tệp `database.xlsx` chia làm các sheets chức năng (`users`, `parking_spaces`, `parking_sessions`).
4. **Lớp Giao Tiếp Trung Gian (Communication Layer - MQTT Broker):** Cầu nối truyền tin không đồng bộ tốc độ cao giữa phần cứng (ESP32) và phần mềm (Node.js) qua các Topics định sẵn sử dụng Mosquitto.
5. **Lớp Thiết Bị Vật Lý (Hardware Layer - ESP32):**
   * **Mạch Cổng:** Điều khiển đầu đọc thẻ RFID-RC522 và động cơ Servo Barrier.
   * **Mạch Robot:** Điều khiển cơ cấu cơ học 3 trục tọa độ gắp xe vào đúng vị trí ô đỗ được chỉ định.

---

## 📊 2. Thiết Kế Cơ Sở Dữ Liệu (Excel Database Structure)

Tập tin `database.xlsx` đóng vai trò là Cơ sở dữ liệu và được chia làm 3 Sheet chính:

### 🔹 Sheet 1: `users` (Quản lý thông tin chủ xe & thẻ)
| Tiêu đề cột | Kiểu dữ liệu | Mô tả | Ví dụ |
| :--- | :--- | :--- | :--- |
| `user_id` | Number | Mã định danh duy nhất của người dùng | `1` |
| `rfid_card` | String | Mã UID Hex đọc từ thẻ RFID (In hoa) | `A3B2C5D4` |
| `full_name` | String | Họ và tên chủ xe | `Nguyễn Văn A` |
| `vehicle_plate`| String | Biển số xe đăng ký | `30A-123.45` |
| `is_active` | Number (0/1) | Trạng thái hoạt động của thẻ trong hệ thống | `1` (Đang chạy) |

### 🔹 Sheet 2: `parking_spaces` (Quản lý trạng thái 9 ô đỗ)
| Tiêu đề cột | Kiểu dữ liệu | Mô tả | Ví dụ |
| :--- | :--- | :--- | :--- |
| `space_id` | Number | ID định danh của ô đỗ | `2` |
| `space_number` | Number | Số thứ tự hiển thị của ô đỗ (1 -> 9) | `2` |
| `space_status` | String | Trạng thái ô đỗ (`free` hoặc `occupied`) | `free` |
| `is_manual` | Number (0/1) | Đánh dấu ô bị can thiệp/khóa thủ công từ Web | `0` |
| `entry_time` | DateTime | Thời gian xe vào ô đỗ thực tế | `2026-06-19 20:30:00` |

### 🔹 Sheet 3: `parking_sessions` (Lịch sử phiên gửi xe)
| Tiêu đề cột | Kiểu dữ liệu | Mô tả | Ví dụ |
| :--- | :--- | :--- | :--- |
| `session_id` | Number | ID tự tăng của phiên gửi xe | `1001` |
| `user_id` | Number | Liên kết tới người dùng trong sheet `users` | `1` |
| `vehicle_plate`| String | Biển số xe tại thời điểm vào | `30A-123.45` |
| `space_id` | Number | ID ô đỗ xe được cấp phát | `2` |
| `entry_time` | DateTime | Giờ xe bắt đầu quẹt thẻ vào bãi | `2026-06-19 20:30:00` |
| `exit_time` | DateTime | Giờ xe quẹt thẻ rời bãi | `2026-06-19 21:45:00` |
| `total_fee` | Number | Tổng số tiền cần thanh toán | `20000` |
| `payment_status`| String | Trạng thái (`pending` hoặc `completed`) | `completed` |

---

## 🔄 3. Luồng Hoạt Động Của Hệ Thống (Workflow)

### 📥 Quy trình xe vào (Entry Process)
1. **Quẹt thẻ:** Xe đi đến cổng vào, chủ xe quẹt thẻ lên đầu đọc **RFID-RC522**.
2. **Gửi dữ liệu:** Vi điều khiển **ESP32 Cổng** đọc mã UID thẻ, đóng gói thành chuỗi JSON và đẩy lên MQTT topic `parking/gate/request`.
3. **Xác thực và Kiểm tra ô trống (Backend):**
   * Backend nhận dữ liệu, gọi hàm xử lý trong `userController` để so khớp mã thẻ trong sheet `users`.
   * Tiếp tục, `parkingController` đọc sheet `parking_spaces` để tìm ô đỗ đầu tiên có trạng thái `space_status === 'free'`.
4. **Xử lý cấp phát dữ liệu:**
   * Nếu có ô trống (Ví dụ: Ô số 2): Đẩy 1 dòng lịch sử mới vào sheet `parking_sessions`, đồng thời cập nhật dòng ô số 2 trong sheet `parking_spaces` từ `free` thành `occupied`.
5. **Phản hồi phần cứng:**
   * Backend gửi lệnh `"open"` xuống topic `parking/device/control`. **ESP32 Cổng** nhận lệnh, kích hoạt động cơ **Servo Barrier** mở cổng.
   * Đồng thời, Backend gửi gói tin `{"action": "MOVE_TO_SPACE", "space_number": 2}` xuống topic `parking/robot/control`.
6. **Robot thực thi:** **ESP32 Robot** nhận tin, thực hiện kịch bản điều khiển cơ cấu 3 trục tọa độ: Gắp xe tại cổng vào -> Di chuyển đến tọa độ ô đỗ số 2 -> Hạ xe xuống -> Trở về vị trí chờ (`Home`).
7. **Đồng bộ Giao diện:** Giao diện Web tự động gọi API làm mới, ô số 2 chuyển sang màu đỏ và bảng hoạt động gần đây xuất hiện dòng log mới.

---

## 🛠 4. Mã Nguồn Chi Tiết

### 💻 4.1 Cấu trúc mã nguồn Node.js trung tâm đọc/ghi Excel (`database/excelDb.js`)
```javascript
const ExcelJS = require('exceljs');
const path = require('path');
const FILE_PATH = path.join(__dirname, '../database.xlsx');

// Hàm đọc dữ liệu từ một Sheet bất kỳ chuyển thành Array Object
async function readExcel(sheetName) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);
  const worksheet = workbook.getWorksheet(sheetName);
  
  const data = [];
  const headers = [];
  
  // Lấy dòng đầu tiên làm tiêu đề cột (Key)
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = cell.value;
  });

  // Duyệt qua các dòng dữ liệu tiếp theo
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Bỏ qua dòng tiêu đề
    const rowData = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const key = headers[colNumber];
      if (key) {
        // Xử lý nếu dữ liệu là kiểu Date Object của Excel
        rowData[key] = cell.value && cell.value.result ? cell.value.result : cell.value;
      }
    });
    data.push(rowData);
  });
  return data;
}

// Hàm ghi đè toàn bộ mảng dữ liệu mới vào một Sheet
async function writeExcel(sheetName, dataArray) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);
  let worksheet = workbook.getWorksheet(sheetName);
  
  // Xóa trắng dữ liệu cũ để ghi mới, giữ lại cấu hình cột
  worksheet.spliceRows(2, worksheet.rowCount);

  const headers = [];
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = cell.value;
  });

  // Chèn từng dòng dữ liệu mới dựa vào tiêu đề cột
  dataArray.forEach(item => {
    const rowValues = [];
    for (let i = 1; i <= headers.length; i++) {
      const key = headers[i];
      rowValues[i] = item[key] !== undefined ? item[key] : null;
    }
    worksheet.addRow(rowValues);
  });

  await workbook.xlsx.writeFile(FILE_PATH);
}

module.exports = { readExcel, writeExcel };
🛰 4.2 API Route kết nối với Frontend (routes/parkingRoutes.js)
JavaScript
const express = require('express');
const router = express.Router();
const { readExcel, writeExcel } = require('../database/excelDb');

// API: Lấy toàn bộ trạng thái ô đỗ trả về cho Frontend hiển thị màu sắc
router.get('/api/parking', async (req, res, next) => {
  try {
    const spaces = await readExcel('parking_spaces');
    // Sắp xếp tăng dần theo số ô đỗ
    spaces.sort((a, b) => a.space_number - b.space_number);
    res.json({ success: true, data: spaces });
  } catch (error) {
    next(error);
  }
});

// API: Ghi đè/Cập nhật thủ công trạng thái một ô đỗ từ giao diện Web (Sửa lỗi 404 & Mâu thuẫn Key)
router.put('/api/parking/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { space_status } = req.body; // Đảm bảo khớp từ khóa space_status

    if (!space_status) {
      return res.status(400).json({ success: false, error: 'space_status is required' });
    }

    const spaces = await readExcel('parking_spaces');
    const spaceIndex = spaces.findIndex(s => s.space_id == id || s.space_number == id);

    if (spaceIndex === -1) {
      return res.status(404).json({ success: false, error: 'Parking space not found' });
    }

    // Tiến hành cập nhật trạng thái ô trong mảng và bật cờ manual
    spaces[spaceIndex].space_status = space_status;
    spaces[spaceIndex].is_manual = 1;
    spaces[spaceIndex].entry_time = space_status === 'occupied' ? new Date() : null;

    // Ghi lại dữ liệu mới cập nhật vào file Excel
    await writeExcel('parking_spaces', spaces);

    res.json({ success: true, message: 'Cập nhật trạng thái ô đỗ thành công!' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
💡 5. Hướng Dẫn Sửa Các Lỗi Thường Gặp (Troubleshooting)
Lỗi 404 Not Found khi nhấn cập nhật từ Web:

Nguyên nhân: Do đường dẫn Fetch ở Frontend bị thừa chữ hoặc sai cấu trúc (ví dụ: /parking/spaces/2 hoặc /api/api/parking/2).

Khắc phục: Sửa hàm fetch trong file index.html gọi chính xác địa chỉ: ${API_URL}/api/parking/${currentSlotForOverride} với biến API_URL = 'http://localhost:3000'.

Lỗi Trạng thái không xác định (undefined) trên giao diện:

Nguyên nhân: Mâu thuẫn từ khóa dữ liệu. Backend gửi cấu trúc chứa biến space_status nhưng Javascript ở giao diện Web hoặc hàm renderRecentActivity lại tìm biến status.

Khắc phục: Sửa toàn bộ các đoạn hiển thị trạng thái thành slot.space_status thay vì slot.status.

Lỗi Permission Denied hoặc không ghi được vào dữ liệu Excel:

Nguyên nhân: Do bạn đang mở trực tiếp file database.xlsx bằng phần mềm Microsoft Excel trên máy tính, khiến hệ điều hành khóa quyền ghi đè (Lock file) của Node.js.

Khắc phục: Hãy đóng file Excel lại trước khi quẹt thẻ thử nghiệm hệ thống.