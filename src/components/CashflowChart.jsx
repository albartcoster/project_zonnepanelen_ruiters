import { useRef } from 'react';
import { max, min, scaleBand, scaleLinear } from 'd3';
import { useDimensions } from '../hooks/useDimensions';
import { formatEuro, formatNumber } from '../format';
import { AxisBottom, AxisLeft } from './Axes';

const MARGIN = { top: 20, right: 18, bottom: 58, left: 72 };
const SERIES = [
  { key: 'income', label: 'Inkomsten', color: '#2f9e79' },
  { key: 'netCashFlow', label: 'Netto kasstroom', color: '#315b7d' },
];

function CashflowChart({ data, width, height, selectedYear, onSelectYear }) {
  const boundsWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const boundsHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom);
  const xScale = scaleBand()
    .domain(data.map((row) => String(row.year)))
    .range([0, boundsWidth])
    .padding(0.22);
  const seriesScale = scaleBand()
    .domain(SERIES.map((series) => series.key))
    .range([0, xScale.bandwidth()])
    .padding(0.08);
  const values = data.flatMap((row) => SERIES.map((series) => row[series.key]));
  const lower = Math.min(0, min(values) ?? 0);
  const upper = Math.max(0, max(values) ?? 0);
  const yScale = scaleLinear()
    .domain([lower, upper || 1])
    .nice()
    .range([boundsHeight, 0]);
  const zeroY = yScale(0);

  const selectWithKeyboard = (event, year) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectYear(year);
    }
  };

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label="Grafiek van inkomsten en netto kasstroom per jaar"
    >
      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        <g transform={`translate(0, ${boundsHeight})`}>
          <AxisBottom
            xScale={xScale}
            boundsHeight={boundsHeight}
            tickValues={data.map((row) => String(row.year))}
            formatValue={(year) => `Jaar ${year}`}
            label="Analysejaar"
          />
        </g>
        <AxisLeft
          yScale={yScale}
          boundsWidth={boundsWidth}
          formatValue={(value) => formatNumber(value)}
          label="Euro"
        />
        <line x1={0} x2={boundsWidth} y1={zeroY} y2={zeroY} className="zero-line" />
        {data.map((row) => {
          const groupX = xScale(String(row.year));
          const selected = String(row.year) === String(selectedYear);
          return (
            <g
              key={row.year}
              role="button"
              tabIndex={0}
              aria-label={`Selecteer jaar ${row.year}`}
              aria-pressed={selected}
              onClick={() => onSelectYear(row.year)}
              onKeyDown={(event) => selectWithKeyboard(event, row.year)}
              className="chart-selectable"
            >
              {selected && (
                <rect
                  x={groupX - 3}
                  y={0}
                  width={xScale.bandwidth() + 6}
                  height={boundsHeight}
                  className="selected-year-band"
                />
              )}
              <rect
                x={groupX}
                y={0}
                width={xScale.bandwidth()}
                height={boundsHeight}
                fill="transparent"
              />
              {SERIES.map((series) => {
                const value = row[series.key];
                const barX = groupX + seriesScale(series.key);
                const barY = value >= 0 ? yScale(value) : zeroY;
                const barHeight = Math.max(1, Math.abs(yScale(value) - zeroY));
                return (
                  <rect
                    key={series.key}
                    x={barX}
                    y={barY}
                    width={Math.max(1, seriesScale.bandwidth())}
                    height={barHeight}
                    rx={3}
                    fill={series.color}
                    opacity={selected ? 1 : 0.72}
                  >
                    <title>{`${series.label} · jaar ${row.year}: ${formatEuro(value)}`}</title>
                  </rect>
                );
              })}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export default function ResponsiveCashflowChart({ compact = false, ...props }) {
  const chartRef = useRef(null);
  const { width } = useDimensions(chartRef);
  const height = compact ? 230 : 320;

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-hidden="true">
        {SERIES.map((series) => (
          <span key={series.key}>
            <i style={{ backgroundColor: series.color }} />
            {series.label}
          </span>
        ))}
      </div>
      <div ref={chartRef} className="chart-canvas" style={{ height }}>
        {width > 0 && (
          <CashflowChart
            {...props}
            width={width}
            height={height}
          />
        )}
      </div>
    </div>
  );
}
