import * as XLSX from 'xlsx';
import defaultWorkbookUrl from '../Analyse BC.xlsx?url';
import { buildModel } from './model';

export async function parseWorkbook(buffer, fileName = 'Analyse BC.xlsx') {
  const workbook = XLSX.read(new Uint8Array(buffer), {
    type: 'array',
    cellFormula: true,
  });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('De werkmap bevat geen blad.');
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) throw new Error(`Blad ${sheetName} kon niet worden gelezen.`);

  return {
    fileName,
    sheetName,
    worksheet,
    model: buildModel(worksheet),
  };
}

export async function loadDefaultWorkbook() {
  const response = await fetch(defaultWorkbookUrl);
  if (!response.ok) {
    throw new Error(`De Excelbridge kon niet worden geladen (${response.status}).`);
  }
  return parseWorkbook(await response.arrayBuffer());
}

export async function loadWorkbookFile(file) {
  if (!file) throw new Error('Kies een Excelbestand.');
  return parseWorkbook(await file.arrayBuffer(), file.name);
}
