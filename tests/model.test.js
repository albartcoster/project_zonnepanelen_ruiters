import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { buildModel, costBreakdown } from '../src/model.js';

const workbookPath = fileURLToPath(new URL('../Analyse BC.xlsx', import.meta.url));
const workbook = XLSX.readFile(workbookPath, { cellFormula: true });
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const columns = ['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD'];

function assertClose(actual, expected, message) {
  const tolerance = Math.max(0.000001, Math.abs(expected) * 1e-9);
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${message}: expected ${expected}, received ${actual}`,
  );
}

test('recalculates every yearly row like the Excel formulas', () => {
  const model = buildModel(worksheet);
  const checks = [
    ['outputKwh', 3],
    ['income', 6],
    ['beginningDebt', 9],
    ['repayment', 10],
    ['interest', 13],
    ['endingDebt', 11],
    ['netCashFlow', 22],
    ['cumulativeNetCashFlow', 24],
  ];

  assert.equal(model.years.length, 15);
  assert.equal(model.totals.investment, 52250);
  assertClose(model.inputs.capacityKwp, 98.55, 'installation capacity');
  for (let index = 0; index < model.years.length; index += 1) {
    for (const [key, excelRow] of checks) {
      const expected = Number(worksheet[`${columns[index]}${excelRow}`].v);
      assertClose(model.years[index][key], expected, `year ${index + 1} ${key}`);
    }
    assertClose(
      costBreakdown(model.years[index]).reduce((total, item) => total + item.value, 0),
      model.years[index].totalCosts,
      `year ${index + 1} cost breakdown`,
    );
  }
  assert.equal(model.years.at(-1).endingDebt, 0);
});

test('uses changed input cells instead of stale cached capacity', () => {
  const changedWorksheet = {
    ...worksheet,
    F5: { ...worksheet.F5, v: 100 },
  };
  const model = buildModel(changedWorksheet);

  assertClose(model.inputs.capacityKwp, 45, 'changed installation capacity');
  assertClose(model.inputs.grossKwh, 36000, 'changed gross output');
  assertClose(model.years[0].outputKwh, 27000, 'changed net output');
  assert.equal(model.totals.investment, 52250);
});

test('applies interactive assumption overrides to every year', () => {
  const model = buildModel(worksheet, {
    panelCount: 100,
    specificYield: 900,
    lossRate: 0.1,
    subsidyPerKwh: 0.2,
    degradationRate: 0.01,
    interestRate: 0.03,
    dc: 40000,
    defaultEnexis: 200,
    defaultInsurance: 800,
    defaultMaintenance: 300,
  });

  assertClose(model.inputs.capacityKwp, 45, 'overridden installation capacity');
  assertClose(model.inputs.grossKwh, 40500, 'overridden gross output');
  assertClose(model.inputs.netKwh, 36450, 'overridden net output');
  assertClose(model.years[0].outputKwh, 36450, 'first overridden output');
  assertClose(model.years[1].outputKwh, 36085.5, 'degradation override');
  assertClose(model.years[0].income, 7290, 'subsidy override');
  assert.equal(model.totals.investment, 49750);
  assertClose(model.years[0].repayment, 49750 / 15, 'repayment after cost override');
  assertClose(model.years[0].interest, 1492.5, 'interest override');
  assertClose(model.years[0].operatingCosts, 1300, 'annual cost overrides');
  assertClose(
    model.years[0].netCashFlow,
    7290 - (49750 / 15) - 1492.5 - 1300,
    'net cash flow after all overrides',
  );
  for (const year of model.years) {
    assert.equal(year.enexis, 200);
    assert.equal(year.insurance, 800);
    assert.equal(year.maintenance, 300);
  }
});

test('allows zeroed assumptions without falling back to cached Excel values', () => {
  const model = buildModel(worksheet, {
    dc: 0,
    ac: 0,
    connection: 0,
    inspection: 0,
    cooperative: 0,
    subsidyPerKwh: 0,
    defaultEnexis: 0,
    defaultInsurance: 0,
    defaultMaintenance: 0,
  });

  assert.equal(model.totals.investment, 0);
  assert.equal(model.totals.openingDebt, 0);
  assert.equal(model.years[0].income, 0);
  assert.equal(model.years[0].operatingCosts, 0);
  assert.equal(model.years[0].totalCosts, 0);
});
