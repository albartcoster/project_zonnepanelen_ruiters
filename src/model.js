import { max, sum } from 'd3';

// The workbook uses P:AD for its fifteen yearly columns.
const FIRST_YEAR_COLUMN = 16; // P, one-indexed
const LAST_YEAR_COLUMN = 30; // AD, one-indexed
const DEFAULT_SPECIFIC_YIELD = 800; // kWh per kWp, derived from F9 / F7
const DEFAULT_DEGRADATION_RATE = 0.005;
const DEFAULT_INTEREST_RATE = 0.045;

export function columnName(columnNumber) {
  let name = '';
  let number = columnNumber;
  while (number > 0) {
    const remainder = (number - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    number = Math.floor((number - 1) / 26);
  }
  return name;
}

export function cellNumber(worksheet, address, fallback = 0) {
  const rawValue = worksheet[address]?.v;
  if (rawValue === null || rawValue === undefined || rawValue === '') return fallback;
  const value = Number(rawValue);
  return Number.isFinite(value) ? value : fallback;
}

export function cellText(worksheet, address, fallback = '') {
  const value = worksheet[address]?.v;
  return value === null || value === undefined ? fallback : String(value);
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function readSeries(worksheet, row, count, fallback) {
  const values = Array.from({ length: count }, (_, index) =>
    cellNumber(worksheet, `${columnName(FIRST_YEAR_COLUMN + index)}${row}`, Number.NaN),
  );
  return values.every((value) => Number.isFinite(value))
    ? values
    : Array.from({ length: count }, () => fallback);
}

function readYearLabels(worksheet) {
  const labels = [];
  for (let column = FIRST_YEAR_COLUMN; column <= LAST_YEAR_COLUMN; column += 1) {
    const value = cellNumber(worksheet, `${columnName(column)}2`, Number.NaN);
    if (Number.isFinite(value)) labels.push(value);
  }
  return labels;
}

function readInstallationCosts(worksheet) {
  return [
    { key: 'dc', label: cellText(worksheet, 'I4', 'PV-installatie DC'), value: cellNumber(worksheet, 'L4') },
    { key: 'ac', label: cellText(worksheet, 'I6', 'PV-installatie AC'), value: cellNumber(worksheet, 'L6') },
    { key: 'connection', label: cellText(worksheet, 'I8', 'Kosten Enexis 3*80A'), value: cellNumber(worksheet, 'L8') },
    { key: 'inspection', label: cellText(worksheet, 'I10', 'Scope-12 keuring'), value: cellNumber(worksheet, 'L10') },
    { key: 'cooperative', label: cellText(worksheet, 'I12', 'Oprichting coöperatie'), value: cellNumber(worksheet, 'L12') },
  ];
}

/**
 * Recreate the workbook's yearly model from its input cells.
 *
 * SheetJS reads cached formula results, but recalculating here keeps the
 * dashboard useful when a workbook is edited outside Excel as well. D3's
 * array helpers are used for the aggregations; arithmetic follows the formulas
 * in Blad1 (F7, F9, F13, F17, L14 and P:AD rows 3–24).
 * Optional overrides come from the interactive dashboard and do not modify the workbook.
 */
export function buildModel(worksheet, overrides = {}) {
  if (!worksheet) throw new Error('Het Excelblad is leeg.');

  const hasOverride = (key) => {
    const value = overrides[key];
    return value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value));
  };
  const inputValue = (key, fallback) => hasOverride(key) ? Number(overrides[key]) : fallback;

  const yearLabels = readYearLabels(worksheet);
  const yearCount = yearLabels.length || LAST_YEAR_COLUMN - FIRST_YEAR_COLUMN + 1;
  const yearsAsLabels = Array.from(
    { length: yearCount },
    (_, index) => yearLabels[index] ?? index + 1,
  );

  const panelWatt = inputValue('panelWatt', cellNumber(worksheet, 'F4'));
  const panelCount = inputValue('panelCount', cellNumber(worksheet, 'F5'));
  const cachedCapacity = cellNumber(worksheet, 'F7');
  const capacityInputsChanged = hasOverride('panelWatt') || hasOverride('panelCount');
  const capacityKwp = (panelWatt > 0 && panelCount > 0) || capacityInputsChanged
    ? (panelWatt * panelCount) / 1000
    : cachedCapacity;

  const cachedGrossKwh = cellNumber(worksheet, 'F9');
  const cachedSpecificYield = cachedCapacity > 0 && cachedGrossKwh > 0
    ? cachedGrossKwh / cachedCapacity
    : DEFAULT_SPECIFIC_YIELD;
  const specificYield = inputValue('specificYield', cachedSpecificYield);
  const grossKwh = capacityKwp * specificYield;
  const lossRate = clamp(inputValue('lossRate', cellNumber(worksheet, 'F11')), 0, 1);
  const netKwh = grossKwh * (1 - lossRate);
  const subsidyPerKwh = inputValue('subsidyPerKwh', cellNumber(worksheet, 'F15'));

  const firstOutput = cellNumber(worksheet, 'P3', Number.NaN);
  const secondOutput = cellNumber(worksheet, 'Q3', Number.NaN);
  const cachedDegradationRate = firstOutput > 0 && Number.isFinite(secondOutput)
    ? clamp(1 - secondOutput / firstOutput, 0, 0.5)
    : DEFAULT_DEGRADATION_RATE;
  const degradationRate = clamp(inputValue('degradationRate', cachedDegradationRate), 0, 0.5);

  const cachedOpeningDebt = cellNumber(worksheet, 'P9');
  const cachedInterest = cellNumber(worksheet, 'P13');
  const cachedInterestRate = cachedOpeningDebt > 0 && cachedInterest > 0
    ? clamp(cachedInterest / cachedOpeningDebt, 0, 1)
    : DEFAULT_INTEREST_RATE;
  const interestRate = clamp(inputValue('interestRate', cachedInterestRate), 0, 1);

  const installationCosts = readInstallationCosts(worksheet).map((cost) => ({
    ...cost,
    value: inputValue(cost.key, cost.value),
  }));
  const cachedInvestment = cellNumber(worksheet, 'L14');
  const calculatedInvestment = sum(installationCosts, (cost) => cost.value);
  const hasInvestmentOverride = installationCosts.some((cost) => hasOverride(cost.key));
  const investment = calculatedInvestment || (!hasInvestmentOverride ? cachedInvestment : 0);
  const openingDebt = hasInvestmentOverride ? investment : (investment || cachedOpeningDebt);
  const annualRepayment = yearCount > 0 ? openingDebt / yearCount : 0;

  const defaultEnexis = inputValue('defaultEnexis', cellNumber(worksheet, 'F24', cellNumber(worksheet, 'P15')));
  const defaultInsurance = inputValue('defaultInsurance', cellNumber(worksheet, 'F26', cellNumber(worksheet, 'P17')));
  const defaultMaintenance = inputValue('defaultMaintenance', cellNumber(worksheet, 'F28', cellNumber(worksheet, 'P19')));
  const enexisSeries = readSeries(worksheet, 15, yearCount, defaultEnexis);
  const insuranceSeries = readSeries(worksheet, 17, yearCount, defaultInsurance);
  const maintenanceSeries = readSeries(worksheet, 19, yearCount, defaultMaintenance);

  // Summary inputs are authoritative for constant rows. An explicit dashboard
  // override applies the assumption to every analysis year.
  const enexisValues = hasOverride('defaultEnexis') || enexisSeries.every((value) => value === enexisSeries[0])
    ? Array.from({ length: yearCount }, () => defaultEnexis)
    : enexisSeries;
  const insuranceValues = hasOverride('defaultInsurance') || insuranceSeries.every((value) => value === insuranceSeries[0])
    ? Array.from({ length: yearCount }, () => defaultInsurance)
    : insuranceSeries;
  const maintenanceValues = hasOverride('defaultMaintenance') || maintenanceSeries.every((value) => value === maintenanceSeries[0])
    ? Array.from({ length: yearCount }, () => defaultMaintenance)
    : maintenanceSeries;

  let beginningDebt = openingDebt;
  let cumulativeNetCashFlow = 0;
  const years = yearsAsLabels.map((year, index) => {
    const outputKwh = netKwh * (1 - degradationRate) ** index;
    const income = outputKwh * subsidyPerKwh;
    const repayment = annualRepayment;
    const interest = beginningDebt * interestRate;
    const enexis = enexisValues[index] ?? defaultEnexis;
    const insurance = insuranceValues[index] ?? defaultInsurance;
    const maintenance = maintenanceValues[index] ?? defaultMaintenance;
    const operatingCosts = sum([enexis, insurance, maintenance], (value) => value);
    const totalCosts = sum([repayment, interest, operatingCosts], (value) => value);
    const netCashFlow = income - totalCosts;
    const endingDebt = Math.max(0, beginningDebt - repayment);
    cumulativeNetCashFlow += netCashFlow;

    const row = {
      year,
      yearIndex: index + 1,
      outputKwh,
      income,
      beginningDebt,
      repayment,
      interest,
      enexis,
      insurance,
      maintenance,
      operatingCosts,
      totalCosts,
      netCashFlow,
      endingDebt,
      cumulativeNetCashFlow,
    };
    beginningDebt = endingDebt;
    return row;
  });

  const totals = {
    investment,
    openingDebt,
    totalIncome: sum(years, (year) => year.income),
    totalOperatingCosts: sum(years, (year) => year.operatingCosts),
    totalInterest: sum(years, (year) => year.interest),
    totalRepayment: sum(years, (year) => year.repayment),
    totalCosts: sum(years, (year) => year.totalCosts),
    netCashFlow: sum(years, (year) => year.netCashFlow),
    averageAnnualNetCashFlow: yearCount > 0
      ? sum(years, (year) => year.netCashFlow) / yearCount
      : 0,
  };

  return {
    inputs: {
      panelWatt,
      panelCount,
      capacityKwp,
      specificYield,
      grossKwh,
      lossRate,
      netKwh,
      subsidyPerKwh,
      degradationRate,
      interestRate,
      defaultEnexis,
      defaultInsurance,
      defaultMaintenance,
    },
    installationCosts,
    years,
    totals,
    // Useful for consumers that want to show the highest yearly value.
    maxAnnualIncome: max(years, (year) => year.income) ?? 0,
  };
}

export function costBreakdown(year) {
  if (!year) return [];
  return [
    { key: 'repayment', label: 'Aflossing', value: year.repayment },
    { key: 'interest', label: 'Rente', value: year.interest },
    { key: 'enexis', label: 'Enexis', value: year.enexis },
    { key: 'insurance', label: 'Verzekering', value: year.insurance },
    { key: 'maintenance', label: 'Onderhoud', value: year.maintenance },
  ].filter((item) => item.value > 0);
}
