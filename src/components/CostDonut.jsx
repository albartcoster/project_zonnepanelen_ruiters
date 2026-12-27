import { useRef } from 'react';
import { arc, pie, scaleOrdinal } from 'd3';
import { useDimensions } from '../hooks/useDimensions';
import { costBreakdown } from '../model';
import { formatEuro } from '../format';

const colorScale = scaleOrdinal()
  .domain(['repayment', 'interest', 'enexis', 'insurance', 'maintenance'])
  .range(['#315b7d', '#d18b47', '#2f9e79', '#7c6aae', '#c65f68']);

function CostDonut({ year, width, height }) {
  const items = costBreakdown(year);
  const radius = Math.max(0, Math.min(width, height) * 0.34);
  const pieGenerator = pie().value((item) => item.value).sort(null);
  const arcGenerator = arc().innerRadius(radius * 0.62).outerRadius(radius);
  const arcs = pieGenerator(items);

  if (items.length === 0) {
    return <div className="empty-chart">Geen kosten in dit jaar.</div>;
  }

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label={`Kostenverdeling in jaar ${year.year}`}
    >
      <g transform={`translate(${width / 2}, ${height / 2})`}>
        {arcs.map((entry) => (
          <path
            key={entry.data.key}
            d={arcGenerator(entry)}
            fill={colorScale(entry.data.key)}
            stroke="var(--panel)"
            strokeWidth={2}
          >
            <title>{`${entry.data.label}: ${formatEuro(entry.data.value)}`}</title>
          </path>
        ))}
        <text textAnchor="middle" y={-4} className="donut-value">
          {formatEuro(year.totalCosts)}
        </text>
        <text textAnchor="middle" y={16} className="donut-label">
          totale lasten
        </text>
      </g>
    </svg>
  );
}

export default function ResponsiveCostDonut({ year }) {
  const chartRef = useRef(null);
  const { width } = useDimensions(chartRef);
  const height = 220;
  const items = costBreakdown(year);

  return (
    <div className="donut-wrap">
      <div ref={chartRef} className="chart-canvas donut-canvas" style={{ height }}>
        {width > 0 && <CostDonut year={year} width={width} height={height} />}
      </div>
      <ul className="cost-legend">
        {items.map((item) => (
          <li key={item.key}>
            <span><i style={{ backgroundColor: colorScale(item.key) }} />{item.label}</span>
            <strong>{formatEuro(item.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
