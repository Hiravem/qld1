const ExcelJS = require('exceljs');
const path = require('path');

const FILE_PATH = path.join(__dirname, 'database.xlsx');

async function readExcel(sheetName) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);
  const worksheet = workbook.getWorksheet(sheetName);

  if (!worksheet) {
    throw new Error(`Sheet "${sheetName}" không tồn tại trong database.xlsx`);
  }

  const data = [];
  const headers = [];

  worksheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = cell.value;
  });

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const rowData = {};
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const key = headers[colNumber];
      if (key) {
        rowData[key] = cell.value && cell.value.result ? cell.value.result : cell.value;
      }
    });
    data.push(rowData);
  });

  return data;
}

async function writeExcel(sheetName, dataArray) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(FILE_PATH);
  const worksheet = workbook.getWorksheet(sheetName);

  if (!worksheet) {
    throw new Error(`Sheet "${sheetName}" không tồn tại trong database.xlsx`);
  }

  if (worksheet.rowCount > 1) {
    worksheet.spliceRows(2, worksheet.rowCount - 1);
  }

  const headers = [];
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = cell.value;
  });

  dataArray.forEach((item) => {
    const rowValues = [];
    for (let i = 1; i <= headers.length; i++) {
      const key = headers[i];
      rowValues[i] = item[key] !== undefined ? item[key] : null;
    }
    worksheet.addRow(rowValues);
  });

  await workbook.xlsx.writeFile(FILE_PATH);
}

async function appendRow(sheetName, rowData) {
  const rows = await readExcel(sheetName);
  rows.push(rowData);
  await writeExcel(sheetName, rows);
  return rowData;
}

module.exports = { readExcel, writeExcel, appendRow, FILE_PATH };
