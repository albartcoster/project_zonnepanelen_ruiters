import { useEffect, useMemo, useRef, useState } from 'react';
import ResponsiveCashflowChart from './components/CashflowChart';
import ResponsiveDebtChart from './components/DebtChart';
import ResponsiveCostDonut from './components/CostDonut';
import {
  Assumptions,
  KpiCard,
  PanelHeader,
  YearDetails,
  YearSelector,
  YearsTable,
} from './components/DashboardParts';
import { downloadCsv, formatEuro, formatNumber } from './format';
import { buildModel } from './model';
import { loadDefaultWorkbook, loadWorkbookFile } from './workbook';
import './styles.css';

function messageFor(error) {
  return error instanceof Error ? error.message : 'Er is een onverwachte fout opgetreden.';
}

export default function App() {
  const presentationMode = new URLSearchParams(window.location.search).get('presentation') === '1';
  const [source, setSource] = useState(null);
  const [overrides, setOverrides] = useState({});
  const [assumptionsOpen, setAssumptionsOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    loadDefaultWorkbook()
      .then((result) => {
        if (!active) return;
        setOverrides({});
        setSource(result);
        setSelectedYear(result.model.years[0]?.year ?? 1);
      })
      .catch((loadError) => {
        if (active) setError(messageFor(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const result = await loadWorkbookFile(file);
      setOverrides({});
      setSource(result);
      setSelectedYear(result.model.years[0]?.year ?? 1);
    } catch (uploadError) {
      setError(messageFor(uploadError));
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const model = useMemo(
    () => source?.worksheet ? buildModel(source.worksheet, overrides) : source?.model,
    [source, overrides],
  );
  const years = model?.years ?? [];
  const selectedRow = years.find((row) => String(row.year) === String(selectedYear)) ?? years[0];
  const hasAssumptionOverrides = Object.keys(overrides).length > 0;

  const handleAssumptionChange = (key, value) => {
    setOverrides((current) => ({ ...current, [key]: value }));
  };

  const handleResetAssumptions = () => setOverrides({});

  const handleDownload = () => {
    if (!model) return;
    const rows = [
      ['Jaar', 'Opbrengst (kWh)', 'Inkomsten (EUR)', 'Aflossing (EUR)', 'Rente (EUR)', 'Lasten (EUR)', 'Netto kasstroom (EUR)', 'Eindschuld (EUR)'],
      ...model.years.map((row) => [
        row.year,
        row.outputKwh.toFixed(2),
        row.income.toFixed(2),
        row.repayment.toFixed(2),
        row.interest.toFixed(2),
        row.totalCosts.toFixed(2),
        row.netCashFlow.toFixed(2),
        row.endingDebt.toFixed(2),
      ]),
    ];
    downloadCsv('analyse-rendement-zonnepanelen-jaarwaarden.csv', rows);
  };

  const kpis = model && selectedRow ? [
    {
      label: 'Investering',
      value: formatEuro(model.totals.investment),
      detail: 'totale installatiekosten',
    },
    {
      label: 'Installatievermogen',
      value: `${formatNumber(model.inputs.capacityKwp, 2)} kWp`,
      detail: `${formatNumber(model.inputs.panelCount)} panelen × ${formatNumber(model.inputs.panelWatt)} Wp`,
    },
    {
      label: `Netto kasstroom · jaar ${selectedRow.year}`,
      value: formatEuro(selectedRow.netCashFlow),
      detail: `${formatEuro(selectedRow.income)} inkomsten`,
      tone: selectedRow.netCashFlow < 0 ? 'negative' : 'positive',
    },
    {
      label: 'Cumulatieve kasstroom',
      value: formatEuro(model.totals.netCashFlow),
      detail: `na ${years.length} analysejaren`,
    },
  ] : [];

  return (
    <div className={`app-shell${presentationMode ? ' presentation-mode' : ''}${presentationMode && assumptionsOpen ? ' assumptions-open' : ''}`}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="Analyse rendement zonnepanelen home">
          <span className="brand-mark">AR</span>
          <span>
            <span className="brand-name">Analyse rendement zonnepanelen</span>
            <span className="brand-subtitle">Zon-PV coöperatie</span>
          </span>
        </a>
        <div className="topbar-actions">
          <span className="tech-label">React · D3 · Excel</span>
          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="button button-primary"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
          >
            {loading ? 'Laden…' : 'Excel uploaden'}
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="presentation-heading">
          <div>
            <p className="eyebrow">PROJECT ZONNEPANELEN VJENNERUITERS</p>
            <h1>Analyse rendement zonnepanelen</h1>
          </div>
          <div className="presentation-heading-meta">
            <span>{source?.fileName ?? 'Analyse BC.xlsx'} · {years.length || 15} analysejaren</span>
            <button
              type="button"
              className="button button-small presentation-assumptions-toggle"
              aria-pressed={assumptionsOpen}
              onClick={() => setAssumptionsOpen((open) => !open)}
            >
              {assumptionsOpen ? 'Overzicht' : 'Aannames & uitkomst'}
            </button>
          </div>
        </div>
        <section className="hero">
          <div>
            <p className="eyebrow">FINANCIEEL DASHBOARD</p>
            <h1>Van zonnepaneel tot kasstroom.</h1>
            <p className="hero-description">
              Een interactief overzicht van opbrengst, investeringskosten en schuldafbouw over de analyseperiode.
            </p>
          </div>
          <div className="source-badge">
            <span className="status-dot" />
            <div>
              <strong>{source?.fileName ?? 'Analyse BC.xlsx'}</strong>
              <span>{source ? `Blad: ${source.sheetName}` : 'Excelbridge laden'}</span>
            </div>
          </div>
        </section>

        {loading && (
          <div className="loading-state" role="status">
            <span className="spinner" />
            Excelbridge en berekeningen laden…
          </div>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <strong>De werkmap kon niet worden verwerkt.</strong>
            <span>{error} Upload een werkmap met dezelfde indeling als Analyse BC.xlsx.</span>
          </div>
        )}

        {model && selectedRow && (
          <>
            <YearSelector
              years={years}
              selectedYear={selectedRow.year}
              onSelectYear={setSelectedYear}
            />

            <section className="kpi-grid" aria-label="Kerncijfers">
              {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
            </section>

            <div className="dashboard-grid">
              <article className="panel panel-cashflow">
                <PanelHeader
                  eyebrow="KASSTROOM"
                  title="Inkomsten en netto kasstroom"
                  description="Klik op een jaar om alle detailkaarten bij te werken."
                />
                <ResponsiveCashflowChart
                  compact={presentationMode}
                  data={years}
                  selectedYear={selectedRow.year}
                  onSelectYear={setSelectedYear}
                />
              </article>

              <article className="panel panel-cost">
                <PanelHeader
                  eyebrow="KOSTENVERDELING"
                  title="Waar gaat het geld heen?"
                  description={`Jaar ${selectedRow.year} · ${formatEuro(selectedRow.totalCosts)} totale lasten`}
                />
                <ResponsiveCostDonut year={selectedRow} />
              </article>

              <article className="panel panel-debt">
                <PanelHeader
                  eyebrow="SCHULDAFBOUW"
                  title="Schuldafbouw over de jaren"
                  description="De rode lijn toont de eindschuld; klik in de grafiek om te selecteren."
                />
                <ResponsiveDebtChart
                  compact={presentationMode}
                  data={years}
                  selectedYear={selectedRow.year}
                  onSelectYear={setSelectedYear}
                />
              </article>

              <article className="panel panel-details">
                <PanelHeader
                  eyebrow="DETAIL"
                  title={`Jaar ${selectedRow.year}`}
                  description="De berekening van dit analysejaar."
                />
                <YearDetails year={selectedRow} />
              </article>
            </div>

            <Assumptions
              model={model}
              onChange={handleAssumptionChange}
              onReset={handleResetAssumptions}
              isModified={hasAssumptionOverrides}
            />
            <YearsTable
              model={model}
              selectedYear={selectedRow.year}
              onSelectYear={setSelectedYear}
              onDownload={handleDownload}
            />
          </>
        )}

        {!source && !loading && !error && (
          <div className="empty-state">Geen gegevens beschikbaar. Upload de Excelbridge om te starten.</div>
        )}
      </main>

      <footer className="footer">
        <span>Bron: Analyse BC.xlsx · Blad1</span>
        <span>Berekeningen met D3 · weergave met React</span>
      </footer>
    </div>
  );
}
