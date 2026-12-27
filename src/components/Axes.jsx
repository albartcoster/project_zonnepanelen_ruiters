const TICK_LENGTH = 6;

export function AxisBottom({
  xScale,
  pixelsPerTick = 60,
  boundsHeight,
  label,
  tickValues,
  formatValue,
}) {
  const range = xScale.range();
  const width = range[1] - range[0];
  const isBand = typeof xScale.bandwidth === 'function';
  const values = tickValues ?? (isBand
    ? xScale.domain()
    : xScale.ticks(Math.max(1, Math.floor(width / pixelsPerTick))));
  const position = (value) => isBand
    ? xScale(value) + xScale.bandwidth() / 2
    : xScale(value);

  return (
    <g className="axis axis-bottom">
      <line x1={range[0]} x2={range[1]} y1={0} y2={0} />
      {values.map((value) => (
        <g key={value} transform={`translate(${position(value)}, 0)`}>
          <line y1={0} y2={-boundsHeight} className="axis-grid" />
          <line y2={TICK_LENGTH} />
          <text y={22} textAnchor="middle">
            {formatValue ? formatValue(value) : value}
          </text>
        </g>
      ))}
      {label && (
        <text x={width / 2} y={44} textAnchor="middle" className="axis-label">
          {label}
        </text>
      )}
    </g>
  );
}

export function AxisLeft({
  yScale,
  pixelsPerTick = 60,
  boundsWidth,
  label,
  tickValues,
  formatValue,
}) {
  const range = yScale.range();
  const height = range[0] - range[1];
  const values = tickValues ?? yScale.ticks(Math.max(1, Math.floor(height / pixelsPerTick)));

  return (
    <g className="axis axis-left">
      <path d={`M 0 ${range[0]} L 0 ${range[1]}`} fill="none" />
      {values.map((value) => (
        <g key={value} transform={`translate(0, ${yScale(value)})`}>
          <line x1={0} x2={boundsWidth} className="axis-grid" />
          <line x2={-TICK_LENGTH} />
          <text x={-12} textAnchor="end" dominantBaseline="middle">
            {formatValue ? formatValue(value) : value}
          </text>
        </g>
      ))}
      {label && (
        <text
          transform={`translate(-48, ${height / 2}) rotate(-90)`}
          textAnchor="middle"
          className="axis-label"
        >
          {label}
        </text>
      )}
    </g>
  );
}
