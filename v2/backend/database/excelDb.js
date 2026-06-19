const ExcelJS = require('exceljs');
const fs = require('fs').promises;
const path = require('path');
const moment = require('moment');

const FILE_PATH = path.join(__dirname, 'database.xlsx');
const TEMP_PATH = path.join(__dirname, 'database.tmp.xlsx');

function getHeaderKeys(worksheet) {
  const keys = [];
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    keys[colNumber - 1] = cell.value;
  });
  return keys;
}

function normalizeCellValue(cell) {
  if (!cell || cell.value == null) return null;

  let raw = cell.value;
  if (typeof raw === 'object' && raw.result !== undefined) {
    raw = raw.result;
  }
  if (raw instanceof Date) {
    return moment(raw).format('YYYY-MM-DD HH:mm:ss');
  }
  if (typeof raw === 'object' && raw.text !== undefined) {
    return raw.text;
  }
  return raw;
}

function isEmptyRow(rowData, headerKeys) {
  return headerKeys.every((key) => {
    const val = rowData[key];
    return val === null || val === undefined || val === '';
  });
}

/**
 * Mở database.xlsx, đọc sheet và trả về mảng object (tương tự kết quả MySQL query).
 * @param {string} sheetName
 * @returns {Promise<object[]>}
 */
async function readExcel(sheetName) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);

  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) {
    throw new Error(`Sheet "${sheetName}" không tồn tại trong database.xlsx`);
  }

  const headerKeys = getHeaderKeys(worksheet);
  const data = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const rowData = {};
    headerKeys.forEach((key, index) => {
      if (!key) return;
      rowData[key] = normalizeCellValue(row.getCell(index + 1));
    });

    if (!isEmptyRow(rowData, headerKeys)) {
      data.push(rowData);
    }
  });

  return data;
}

/**
 * Ghi đè toàn bộ dữ liệu sheet, lưu file an toàn qua file tạm.
 * @param {string} sheetName
 * @param {object[]} dataArray
 */
async function writeExcel(sheetName, dataArray) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);

  const oldSheet = workbook.getWorksheet(sheetName);
  if (!oldSheet) {
    throw new Error(`Sheet "${sheetName}" không tồn tại trong database.xlsx`);
  }

  const headerKeys = getHeaderKeys(oldSheet);
  const sheetOrder = oldSheet.orderNo;

  workbook.removeWorksheet(sheetName);
  const worksheet = workbook.addWorksheet(sheetName, { order: sheetOrder });

  worksheet.addRow(headerKeys);
  worksheet.getRow(1).font = { bold: true };

  dataArray.forEach((item) => {
    worksheet.addRow(headerKeys.map((key) => (item[key] !== undefined ? item[key] : null)));
  });

  await workbook.xlsx.writeFile(TEMP_PATH);
  try {
    await fs.unlink(FILE_PATH);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  await fs.rename(TEMP_PATH, FILE_PATH);
}

async function appendRow(sheetName, rowData) {
  const rows = await readExcel(sheetName);
  rows.push(rowData);
  await writeExcel(sheetName, rows);
  return rowData;
}

module.exports = { readExcel, writeExcel, appendRow, FILE_PATH };
