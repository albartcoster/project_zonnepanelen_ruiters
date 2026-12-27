const numberFormatters = new Map();

function numberFormatter(digits) {
  if (!numberFormatters.has(digits)) {
    numberFormatters.set(digits, new Intl.NumberFormat('nl-NL', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }));
  }
  return numberFormatters.get(digits);
}

const euroFormatters = new Map();
function euroFormatter(digits) {
  if (!euroFormatters.has(digits)) {
    euroFormatters.set(digits, new Intl.NumberFormat('nl-NL', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }));
  }
  return euroFormatters.get(digits);
}

export function formatNumber(value, digits = 0) {
  return numberFormatter(digits).format(Number(value) || 0);
}

export function formatEuro(value, digits = 0) {
  return euroFormatter(digits).format(Number(value) || 0);
}

export function formatPercent(value, digits = 1) {
  return `${formatNumber((Number(value) || 0) * 100, digits)}%`;
}

export function downloadCsv(filename, rows) {
  const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = rows.map((row) => row.map(escapeCell).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
