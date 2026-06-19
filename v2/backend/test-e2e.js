/**
 * Sub-task 7 — Kiểm thử end-to-end hệ thống v2 (Excel + API + MQTT mô phỏng)
 * Chạy: node test-e2e.js
 *
 * Lưu ý 7.1: ĐÓNG file database.xlsx trong Excel trước khi chạy.
 */
require('dotenv').config();
const http = require('http');
const { initDatabase } = require('./database/init-database');
const { readExcel } = require('./database/excelDb');
const parkingController = require('./controllers/parkingController');

const PORT = process.env.PORT || 3001;
const BASE = `http://127.0.0.1:${PORT}`;
const DEMO_RFID = 'A3B2C5D4';

const results = [];

function log(step, ok, detail = '') {
  const icon = ok ? '✅' : '❌';
  const line = `${icon} [${step}] ${detail}`;
  console.log(line);
  results.push({ step, ok, detail });
}

function httpJson(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE);
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {},
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw || '{}') });
          } catch {
            resolve({ status: res.statusCode, data: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function checkServer() {
  try {
    const { status, data } = await httpJson('GET', '/api/health');
    return status === 200 && data.status === 'OK';
  } catch {
    return false;
  }
}

async function run() {
  console.log('\n========================================');
  console.log('  Smart Parking v2 — E2E Test (Excel)');
  console.log('========================================\n');
  console.log('⚠ Sub-task 7.1: Đảm bảo đã ĐÓNG database.xlsx trong Microsoft Excel.\n');

  // --- Reset Excel về trạng thái ban đầu ---
  await initDatabase();
  let spaces = await readExcel('parking_spaces');
  let sessions = await readExcel('parking_sessions');
  log('7.1', spaces.every((s) => s.space_status === 'free'), `9 ô ban đầu đều free (sessions: ${sessions.length} dòng)`);

  // --- 7.2 Mô phỏng quẹt thẻ (RFID A3B2C5D4) — tương đương ESP32 gate/request ---
  const entry = await parkingController.handleEntry(DEMO_RFID);
  log(
    '7.2',
    entry.success && entry.space?.space_status === 'occupied',
    entry.success
      ? `Quẹt thẻ ${DEMO_RFID} → cấp ô ${entry.space?.space_number}`
      : `Thất bại: ${entry.message || entry.error}`
  );

  // --- 7.4 Kiểm tra Excel sau quẹt thẻ ---
  spaces = await readExcel('parking_spaces');
  sessions = await readExcel('parking_sessions');
  const occupiedSpace = spaces.find((s) => s.space_status === 'occupied');
  const newSession = sessions.find((s) => s.user_id == 1 && !s.exit_time);

  log(
    '7.4a',
    !!occupiedSpace && occupiedSpace.space_status === 'occupied',
    occupiedSpace
      ? `parking_spaces: ô ${occupiedSpace.space_number} = "${occupiedSpace.space_status}"`
      : 'Không có ô occupied'
  );

  log(
    '7.4b',
    sessions.length === 1 && newSession?.entry_time,
    sessions.length
      ? `parking_sessions: +1 dòng (session_id=${newSession?.session_id}, entry_time=${newSession?.entry_time})`
      : 'parking_sessions trống'
  );

  // --- 7.3 API cho Web Dashboard (màu Xanh/Đỏ) ---
  const serverUp = await checkServer();
  if (serverUp) {
    const { data: apiSpaces } = await httpJson('GET', '/api/parking');
    const slot1 = apiSpaces.data?.find((s) => s.space_number === occupiedSpace?.space_number);
    log(
      '7.3',
      slot1?.space_status === 'occupied',
      `GET /api/parking → ô ${slot1?.space_number} space_status="${slot1?.space_status}" (Web: đỏ/occupied)`
    );
    console.log(`\n   👉 Mở trình duyệt: ${BASE}/ — ô ${occupiedSpace?.space_number} phải hiển thị màu Đỏ\n`);
  } else {
    log(
      '7.3',
      occupiedSpace != null,
      `Backend chưa chạy — dữ liệu Excel OK. Chạy "npm start" rồi mở ${BASE}/`
    );
  }

  // --- Tóm tắt ---
  const passed = results.filter((r) => r.ok).length;
  const total = results.length;
  console.log('----------------------------------------');
  console.log(`Kết quả: ${passed}/${total} bước PASS`);
  console.log('----------------------------------------\n');

  if (passed < total) process.exit(1);

  console.log('Sau khi test, mở database.xlsx để xác nhận trực quan:');
  console.log(`  ${require('path').join(__dirname, 'database', 'database.xlsx')}`);
  console.log('\nChạy "npm run simulate:exit" hoặc quẹt lại thẻ để test xe ra.\n');
}

run().catch((err) => {
  console.error('Lỗi test:', err.message);
  process.exit(1);
});
