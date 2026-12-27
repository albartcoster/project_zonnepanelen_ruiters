import { useEffect, useRef, useState } from 'react';
import { formatEuro, formatNumber } from '../format';

export function PanelHeader({ eyebrow, title, description, action }) {
  return (
    <div className="panel-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p className="panel-description">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function KpiCard({ label, value, detail, tone = 'default' }) {
  return (
    <article className={`kpi-card kpi-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

export function YearSelector({ years, selectedYear, onSelectYear }) {
  const selectedIndex = Math.max(
    0,
    years.findIndex((row) => String(row.year) === String(selectedYear)),
  );
  const selectedRow = years[selectedIndex];
  if (!selectedRow) return null;

  const selectIndex = (index) => {
    const row = years[Math.max(0, Math.min(years.length - 1, index))];
    if (row) onSelectYear(row.year);
  };

  return (
    <section className="year-selector" aria-label="Jaarselectie">
      <div className="year-selector-title">
        <span className="eyebrow">SELECTEER JAAR</span>
        <strong>Jaar {selectedRow.year}</strong>
      </div>
      <div className="year-selector-controls">
        <button
          type="button"
          className="icon-button"
          aria-label="Vorig jaar"
          disabled={selectedIndex === 0}
          onClick={() => selectIndex(selectedIndex - 1)}
        >
          ←
        </button>
        <input
          type="range"
          min="0"
          max={Math.max(0, years.length - 1)}
          step="1"
          value={selectedIndex}
          aria-label="Analysejaar"
          onChange={(event) => selectIndex(Number(event.target.value))}
        />
        <button
          type="button"
          className="icon-button"
          aria-label="Volgend jaar"
          disabled={selectedIndex === years.length - 1}
          onClick={() => selectIndex(selectedIndex + 1)}
        >
          →
        </button>
      </div>
      <span className="year-counter">{selectedIndex + 1} / {years.length}</span>
    </section>
  );
}

export function YearDetails({ year }) {
  if (!year) return null;
  const details = [
    { label: 'Opbrengst', value: `${formatNumber(year.outputKwh)} kWh` },
    { label: 'Inkomsten', value: formatEuro(year.income) },
    { label: 'Aflossing', value: formatEuro(year.repayment) },
    { label: 'Rente', value: formatEuro(year.interest) },
    { label: 'Bedrijfslasten', value: formatEuro(year.operatingCosts) },
    { label: 'Netto kasstroom', value: formatEuro(year.netCashFlow), tone: year.netCashFlow < 0 ? 'negative' : 'positive' },
    { label: 'Eindschuld', value: formatEuro(year.endingDebt) },
    { label: 'Cumulatieve kasstroom', value: formatEuro(year.cumulativeNetCashFlow) },
  ];

  return (
    <div className="year-details">
      <dl>
        {details.map((detail) => (
          <div key={detail.label} className={detail.tone ? `detail-${detail.tone}` : ''}>
            <dt>{detail.label}</dt>
            <dd>{detail.value}</dd>
          </div>
        ))}
      </dl>
      <p className="formula-note">
        Netto kasstroom = inkomsten − aflossing − rente − jaarlijkse lasten.
      </p>
    </div>
  );
}

function draftValue(value, scale) {
  return String(Number((value * scale).toFixed(6)));
}

function EditableNumber({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 'any',
  scale = 1,
  suffix,
}) {
  const [draft, setDraft] = useState(() => draftValue(value, scale));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setDraft(draftValue(value, scale));
  }, [value, scale]);

  const parse = (raw) => {
    if (raw.trim() === '') return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return null;
    return Math.max(min, Math.min(max ?? Number.POSITIVE_INFINITY, parsed));
  };

  return (
    <label className="assumption-field">
      <span className="assumption-label">{label}</span>
      <span className="assumption-control">
        <input
          type="number"
          value={draft}
          min={min}
          max={max}
          step={step}
          onFocus={() => { focused.current = true; }}
          onChange={(event) => {
            const raw = event.target.value;
            setDraft(raw);
            const parsed = parse(raw);
            if (parsed !== null) onChange(parsed / scale);
          }}
          onBlur={() => {
            focused.current = false;
            const parsed = parse(draft);
            if (parsed === null) {
              setDraft(draftValue(value, scale));
            } else {
              onChange(parsed / scale);
              setDraft(draftValue(parsed / scale, scale));
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {suffix && <span className="assumption-suffix">{suffix}</span>}
      </span>
    </label>
  );
}

function OutcomeSummary({ model }) {
  const { inputs, totals } = model;
  const firstYear = model.years[0];
  const lastYear = model.years[model.years.length - 1];
  const cards = [
    {
      label: 'Netto kasstroom · jaar 1',
      value: formatEuro(firstYear?.netCashFlow ?? 0),
      tone: (firstYear?.netCashFlow ?? 0) < 0 ? 'negative' : 'positive',
    },
    {
      label: `Cumulatief · ${model.years.length} jaar`,
      value: formatEuro(totals.netCashFlow),
      tone: totals.netCashFlow < 0 ? 'negative' : 'positive',
    },
    {
      label: 'Totale inkomsten',
      value: formatEuro(totals.totalIncome),
    },
    {
      label: 'Totale lasten',
      value: formatEuro(totals.totalCosts),
    },
    {
      label: 'Eindschuld',
      value: formatEuro(lastYear?.endingDebt ?? 0),
    },
  ];

  return (
    <section className="outcome-summary" aria-label="Live uitkomst van het rekenmodel">
      <div className="outcome-summary-header">
        <h3>Uitkomst van het model</h3>
        <span>Live uit de huidige aannames</span>
      </div>
      <div className="outcome-grid" aria-live="polite">
        {cards.map((card) => (
          <article key={card.label} className={card.tone ? `outcome-card ${card.tone}` : 'outcome-card'}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </article>
        ))}
      </div>
      <p className="outcome-formula">
        {formatNumber(inputs.netKwh)} kWh netto × {formatEuro(inputs.subsidyPerKwh, 3)}/kWh;
        netto kasstroom = inkomsten − aflossing − rente − jaarlijkse lasten.
      </p>
    </section>
  );
}

export function Assumptions({ model, onChange, onReset, isModified = false }) {
  const { inputs, installationCosts, totals } = model;
  const calculatedRows = [
    ['Installatievermogen', `${formatNumber(inputs.capacityKwp, 2)} kWp`],
    ['Bruto opbrengst', `${formatNumber(inputs.grossKwh)} kWh/jaar`],
    ['Netto opbrengst', `${formatNumber(inputs.netKwh)} kWh/jaar`],
  ];

  return (
    <section className="panel assumptions-panel">
      <PanelHeader
        eyebrow="INTERACTIEVE AANNAMES & UITKOMST"
        title="Aannames en uitkomst"
        description="Pas de aannames aan; de uitkomsten en alle grafieken herberekenen direct. De wijzigingen blijven lokaal in dit dashboard."
        action={(
          <div className="assumption-actions">
            {isModified && <span className="modified-badge">Aangepast</span>}
            <button
              type="button"
              className="button button-small"
              onClick={onReset}
              disabled={!isModified}
            >
              Herstel Excelwaarden
            </button>
          </div>
        )}
      />
      <OutcomeSummary model={model} />
      <div className="assumptions-grid">
        <div>
          <h3>Installatie en opbrengst</h3>
          <div className="assumption-fields">
            <EditableNumber
              label="Vermogen per paneel"
              value={inputs.panelWatt}
              onChange={(value) => onChange('panelWatt', value)}
              suffix="Wp"
              step={1}
            />
            <EditableNumber
              label="Aantal panelen"
              value={inputs.panelCount}
              onChange={(value) => onChange('panelCount', value)}
              suffix="panelen"
              step={1}
            />
            <EditableNumber
              label="Specifieke opbrengst"
              value={inputs.specificYield}
              onChange={(value) => onChange('specificYield', value)}
              suffix="kWh/kWp"
              step={10}
            />
            <EditableNumber
              label="Verlies negatieve prijzen"
              value={inputs.lossRate}
              onChange={(value) => onChange('lossRate', value)}
              suffix="%"
              scale={100}
              max={100}
              step={0.1}
            />
            <EditableNumber
              label="SCE-subsidie"
              value={inputs.subsidyPerKwh}
              onChange={(value) => onChange('subsidyPerKwh', value)}
              suffix="€/kWh"
              step={0.001}
            />
          </div>
          <dl className="compact-list calculated-list">
            {calculatedRows.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
        <div>
          <h3>Investering</h3>
          <div className="assumption-fields">
            {installationCosts.map((cost) => (
              <EditableNumber
                key={cost.key}
                label={cost.label}
                value={cost.value}
                onChange={(value) => onChange(cost.key, value)}
                suffix="€"
                step={1}
              />
            ))}
          </div>
          <dl className="compact-list calculated-list">
            <div className="list-total"><dt>Totaal investering</dt><dd>{formatEuro(totals.investment)}</dd></div>
          </dl>
        </div>
        <div>
          <h3>Financiële aannames</h3>
          <div className="assumption-fields">
            <EditableNumber
              label="Opbrengstdaling"
              value={inputs.degradationRate}
              onChange={(value) => onChange('degradationRate', value)}
              suffix="% per jaar"
              scale={100}
              max={50}
              step={0.1}
            />
            <EditableNumber
              label="Rente"
              value={inputs.interestRate}
              onChange={(value) => onChange('interestRate', value)}
              suffix="%"
              scale={100}
              max={100}
              step={0.1}
            />
            <EditableNumber
              label="Enexis per jaar"
              value={inputs.defaultEnexis}
              onChange={(value) => onChange('defaultEnexis', value)}
              suffix="€"
              step={1}
            />
            <EditableNumber
              label="Verzekering per jaar"
              value={inputs.defaultInsurance}
              onChange={(value) => onChange('defaultInsurance', value)}
              suffix="€"
              step={1}
            />
            <EditableNumber
              label="Onderhoud per jaar"
              value={inputs.defaultMaintenance}
              onChange={(value) => onChange('defaultMaintenance', value)}
              suffix="€"
              step={1}
            />
          </div>
          <dl className="compact-list calculated-list">
            <div><dt>Beginschuld</dt><dd>{formatEuro(totals.openingDebt)}</dd></div>
            <div><dt>Aflossing per jaar</dt><dd>{formatEuro(model.years[0]?.repayment ?? 0)}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}

export function YearsTable({ model, selectedYear, onSelectYear, onDownload }) {
  const rows = model.years;
  return (
    <section className="panel table-panel">
      <PanelHeader
        eyebrow="JAARWAARDEEN"
        title="Alle jaren op een rij"
        description="Klik op een rij om het detailpaneel bij te werken."
        action={(
          <button type="button" className="button button-small" onClick={onDownload}>
            Download CSV
          </button>
        )}
      />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Jaar</th>
              <th>Opbrengst (kWh)</th>
              <th>Inkomsten</th>
              <th>Aflossing</th>
              <th>Rente</th>
              <th>Lasten</th>
              <th>Netto kasstroom</th>
              <th>Eindschuld</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.year}
                className={String(row.year) === String(selectedYear) ? 'selected-row' : ''}
                onClick={() => onSelectYear(row.year)}
              >
                <th scope="row">Jaar {row.year}</th>
                <td>{formatNumber(row.outputKwh)}</td>
                <td>{formatEuro(row.income)}</td>
                <td>{formatEuro(row.repayment)}</td>
                <td>{formatEuro(row.interest)}</td>
                <td>{formatEuro(row.totalCosts)}</td>
                <td className={row.netCashFlow < 0 ? 'negative' : 'positive'}>{formatEuro(row.netCashFlow)}</td>
                <td>{formatEuro(row.endingDebt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
