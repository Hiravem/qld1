/**
 * Script khởi tạo file database.xlsx với 3 sheet theo spec v2.
 * Chạy: npm run init-db (từ thư mục backend)
 */
const ExcelJS = require('exceljs');
const path = require('path');

const FILE_PATH = path.join(__dirname, 'database.xlsx');

const USERS = [
  {
    user_id: 1,
    rfid_card: 'A3B2C5D4',
    full_name: 'Nguyễn Văn A',
    vehicle_plate: '30A-123.45',
    is_active: 1,
  },
  {
    user_id: 2,
    rfid_card: 'B1C2D3E4',
    full_name: 'Trần Thị B',
    vehicle_plate: '29B-456.78',
    is_active: 1,
  },
  {
    user_id: 3,
    rfid_card: 'C5D6E7F8',
    full_name: 'Lê Văn C',
    vehicle_plate: '51F-789.01',
    is_active: 0,
  },
];

const PARKING_SPACES = Array.from({ length: 9 }, (_, i) => ({
  space_id: i + 1,
  space_number: i + 1,
  space_status: 'free',
  is_manual: 0,
  entry_time: null,
}));

const PARKING_SESSIONS_HEADERS = [
  'session_id',
  'user_id',
  'vehicle_plate',
  'space_id',
  'entry_time',
  'exit_time',
  'total_fee',
  'payment_status',
];

function addSheet(workbook, name, headers, rows) {
  const sheet = workbook.addWorksheet(name);
  sheet.addRow(headers);
  rows.forEach((row) => {
    sheet.addRow(headers.map((h) => (row[h] !== undefined ? row[h] : null)));
  });
  sheet.getRow(1).font = { bold: true };
  return sheet;
}

async function initDatabase() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Smart Parking System v2';
  workbook.created = new Date();

  addSheet(workbook, 'users', Object.keys(USERS[0]), USERS);
  addSheet(workbook, 'parking_spaces', Object.keys(PARKING_SPACES[0]), PARKING_SPACES);
  addSheet(workbook, 'parking_sessions', PARKING_SESSIONS_HEADERS, []);

  await workbook.xlsx.writeFile(FILE_PATH);
  console.log(`✓ Đã tạo ${FILE_PATH}`);
  console.log(`  - users: ${USERS.length} dòng`);
  console.log(`  - parking_spaces: ${PARKING_SPACES.length} dòng (tất cả free)`);
  console.log(`  - parking_sessions: 0 dòng (chỉ header)`);
}

module.exports = { initDatabase, FILE_PATH };

if (require.main === module) {
  initDatabase().catch((err) => {
    console.error('Lỗi khởi tạo database:', err.message);
    process.exit(1);
  });
}
