# Tạo nội dung cho file Markdown chuyên biệt về Giả lập MQTT
mqtt_simulation_md = """# Hướng Dẫn Giả Lập Hệ Thống Qua MQTT (Simulation Guide)

Tài liệu này hướng dẫn cách sử dụng phần mềm giả lập (MQTT Explorer) để thay thế cho phần cứng ESP32 trong việc điều hành bãi đỗ xe 9 ô đỗ.

---

## 1. Công Cụ Cần Thiết
* **Phần mềm:** [MQTT Explorer](http://mqtt-explorer.com/)
* **MQTT Broker:** Mosquitto (thường chạy cùng XAMPP hoặc cài rời).
* **Thông số kết nối:**
    - **Host:** `127.0.0.1` (localhost)
    - **Port:** `1883`
    - **Protocol:** `mqtt://`

---

## 2. Các Kịch Bản Giả Lập (Topic: `parking/sensor`)

Tất cả các lệnh dưới đây phải được gửi vào topic **`parking/sensor`** dưới định dạng **JSON**.

### 2.1. Kịch bản: Xe vào cổng (Quẹt thẻ RFID)
Mô phỏng sự kiện xe dừng trước cổng vào và quẹt thẻ RFID để mở barrier.

```json
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "IN_GATE"
}
Lưu ý: Mã 1234567890 phải khớp với cột rfid_card trong bảng users ở Database.

2.2. Kịch bản: Xe đã vào ô đỗ (Cảm biến vật cản)
Mô phỏng cảm biến hồng ngoại tại ô đỗ số 3 phát hiện có xe.

Báo ô số 3 ĐÃ CÓ XE:

JSON
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "occupied"
}
Báo ô số 3 TRỐNG (Xe đã rời đi):

JSON
{
  "type": "SLOT_UPDATE",
  "space_number": 3,
  "status": "free"
}
2.3. Kịch bản: Xe ra cổng (Thanh toán & Kết thúc)
Mô phỏng xe ra khỏi bãi, quẹt thẻ tại cổng ra để tính phí và giải phóng dữ liệu.

JSON
{
  "type": "RFID_SCAN",
  "rfid_card": "1234567890",
  "gate_id": "OUT_GATE"
}
3. Theo Dõi Phản Hồi Từ Backend (Topic: parking/control)
Khi bạn thực hiện các thao tác trên Web Dashboard hoặc gửi lệnh giả lập, hãy theo dõi topic parking/control để xem Backend gửi lệnh gì xuống phần cứng:

{"device": "gate", "action": "open"}: Lệnh mở cổng.

{"device": "gate", "action": "close"}: Lệnh đóng cổng.

4. Mẹo Nhỏ Cho Buổi Bảo Vệ Đồ Án
Lưu sẵn bản tin: Trong MQTT Explorer, hãy dùng tính năng "Favorites" để lưu sẵn 3 mẫu JSON trên. Khi cần chỉ cần nhấn 1 nút để gửi.

Kiểm tra Log: Luôn để cửa sổ CMD chạy Backend Node.js bên cạnh. Khi gửi tin, nếu hiện ✓ MQTT Message Processed là thành công.

Phòng hờ lỗi mạng: Nếu Wi-Fi hội trường yếu, hãy phát Wi-Fi từ điện thoại và kết nối cả Laptop + ESP32 vào đó để đảm bảo độ trễ thấp nhất.

Tài liệu hỗ trợ đồ án Smart Parking IoT.
"""

with open("MQTT_Simulation_Guide.md", "w", encoding="utf-8") as f:
f.write(mqtt_simulation_md)

Tôi đã tạo cho bạn tệp Markdown chuyên biệt cho phần **Giả lập qua MQTT**. Tệp này được thiết kế để bạn có thể tải xuống và sử dụng như một "cẩm nang" thao tác nhanh trong buổi bảo vệ đồ án.

Your Markdown file is ready
[file-tag: code-generated-file-0-1778867456692411156]



