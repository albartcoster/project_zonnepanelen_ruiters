import { useRef } from 'react';
import {
  area,
  bisectCenter,
  curveMonotoneX,
  line,
  max,
  min,
  pointer,
  scaleLinear,
} from 'd3';
import { useDimensions } from '../hooks/useDimensions';
import { formatEuro, formatNumber } from '../format';
import { AxisBottom, AxisLeft } from './Axes';

const MARGIN = { top: 20, right: 22, bottom: 58, left: 72 };

function DebtChart({ data, width, height, selectedYear, onSelectYear, compact = false }) {
  const boundsWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const boundsHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom);
  const years = data.map((row) => row.year);
  const tickValues = compact
    ? years.filter((_, index) => index % 3 === 0 || index === years.length - 1)
    : years;
  const firstYear = min(years) ?? 0;
  const lastYear = max(years) ?? 1;
  const xScale = scaleLinear()
    .domain(firstYear === lastYear ? [firstYear - 0.5, lastYear + 0.5] : [firstYear, lastYear])
    .range([0, boundsWidth]);
  const yScale = scaleLinear()
    .domain([0, max(data, (row) => Math.max(row.beginningDebt, row.endingDebt)) || 1])
    .nice()
    .range([boundsHeight, 0]);
  const endingDebtLine = line()
    .x((row) => xScale(row.year))
    .y((row) => yScale(row.endingDebt))
    .curve(curveMonotoneX);
  const beginningDebtLine = line()
    .x((row) => xScale(row.year))
    .y((row) => yScale(row.beginningDebt))
    .curve(curveMonotoneX);
  const endingDebtArea = area()
    .x((row) => xScale(row.year))
    .y0(boundsHeight)
    .y1((row) => yScale(row.endingDebt))
    .curve(curveMonotoneX);
  const selectedRow = data.find((row) => String(row.year) === String(selectedYear)) ?? data[0];

  const handleClick = (event) => {
    if (data.length === 0) return;
    const [x] = pointer(event.nativeEvent, event.currentTarget);
    const plotX = Math.max(0, Math.min(boundsWidth, x - MARGIN.left));
    const yearIndex = bisectCenter(years, xScale.invert(plotX));
    const nearestIndex = Math.max(0, Math.min(data.length - 1, yearIndex));
    onSelectYear(data[nearestIndex].year);
  };

  return (
    <svg
      width={width}
      height={height}
      role="img"
      aria-label="Grafiek van de schuld over de analysejaren"
      onClick={handleClick}
      className="debt-chart"
    >
      <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        <g transform={`translate(0, ${boundsHeight})`}>
          <AxisBottom
            xScale={xScale}
            boundsHeight={boundsHeight}
            tickValues={tickValues}
            formatValue={(year) => `Jaar ${year}`}
            label="Analysejaar"
          />
        </g>
        <AxisLeft
          yScale={yScale}
          boundsWidth={boundsWidth}
          formatValue={(value) => formatNumber(value)}
          label="Schuld (euro)"
        />
        <path d={endingDebtArea(data) ?? ''} className="debt-area" />
        <path d={beginningDebtLine(data) ?? ''} className="debt-line debt-line-beginning" />
        <path d={endingDebtLine(data) ?? ''} className="debt-line debt-line-ending" />
        {selectedRow && (
          <g className="selected-debt-point">
            <line
              x1={xScale(selectedRow.year)}
              x2={xScale(selectedRow.year)}
              y1={0}
              y2={boundsHeight}
            />
            <circle
              cx={xScale(selectedRow.year)}
              cy={yScale(selectedRow.endingDebt)}
              r={5}
            >
              <title>{`Eindschuld jaar ${selectedRow.year}: ${formatEuro(selectedRow.endingDebt)}`}</title>
            </circle>
          </g>
        )}
      </g>
    </svg>
  );
}

export default function ResponsiveDebtChart({ compact = false, ...props }) {
  const chartRef = useRef(null);
  const { width } = useDimensions(chartRef);
  const height = compact ? 230 : 300;

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-hidden="true">
        <span><i className="legend-line beginning" />Beginschuld</span>
        <span><i className="legend-line ending" />Eindschuld</span>
        <span className="chart-hint">Klik op de grafiek om een jaar te kiezen</span>
      </div>
      <div ref={chartRef} className="chart-canvas" style={{ height }}>
        {width > 0 && <DebtChart {...props} compact={compact} width={width} height={height} />}
      </div>
    </div>
  );
}
