import { useCurrency } from "../../context/useCurrency";

const SAMPLE_POINTS = [
  { label: "Week 1", amountUsd: 34 },
  { label: "Week 2", amountUsd: 44.8 },
  { label: "Week 3", amountUsd: 30 },
  { label: "This Wk", amountUsd: 38 },
];

export default function RunwayBurnChart({
  points = SAMPLE_POINTS,
  ceilingUsd = 14.06,
}) {
  const { formatAmount } = useCurrency();
  const pts = points.length > 0 ? points : SAMPLE_POINTS;
  const maxY = Math.max(
    10,
    ceilingUsd || 0,
    ...pts.map((p) => p.amountUsd || 0),
  );
  const topVal = Math.ceil(maxY * 1.15);

  const xs =
    pts.length === 1
      ? [315]
      : pts.map((_, i) => 90 + (i * (540 - 90)) / (pts.length - 1));
  const toY = (v) => 180 - (Math.max(0, v) / topVal) * 145;

  const coords = pts.map((p, i) => ({
    x: xs[i],
    y: toY(p.amountUsd || 0),
    label: p.label,
  }));
  const poly = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");
  const area = `${coords[0].x.toFixed(1)},180 ${poly} ${coords[coords.length - 1].x.toFixed(1)},180`;
  const ceilY = ceilingUsd !== null ? toY(ceilingUsd) : null;
  const dotCls = [
    "fill-light-primary dark:fill-mocha-blue",
    "fill-light-primary dark:fill-mocha-mauve",
    "fill-light-primary dark:fill-mocha-pink",
    "fill-light-primary dark:fill-mocha-teal",
  ];

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 600 220"
        className="w-full h-52"
        role="img"
        aria-label="Runway spend trend chart"
      >
        {ceilY !== null ? (
          <>
            <line
              x1="60"
              y1={ceilY}
              x2="580"
              y2={ceilY}
              className="stroke-light-primary dark:stroke-mocha-teal"
              strokeDasharray="5 5"
              strokeWidth="1.5"
            />
            <text
              x="66"
              y={Math.max(14, ceilY - 7)}
              className="fill-light-primary dark:fill-mocha-teal font-mono"
              fontSize="11"
              fontWeight="600"
            >
              Daily ceiling {formatAmount(ceilingUsd)}/day
            </text>
          </>
        ) : null}

        <line
          x1="60"
          y1="80"
          x2="580"
          y2="80"
          className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
          strokeDasharray="4 4"
        />
        <line
          x1="60"
          y1="130"
          x2="580"
          y2="130"
          className="stroke-light-outline-variant dark:stroke-dark-outline-variant"
          strokeDasharray="4 4"
        />
        <line
          x1="60"
          y1="180"
          x2="580"
          y2="180"
          className="stroke-light-outline dark:stroke-dark-outline"
          strokeWidth="1.5"
        />

        {[1, 0.66, 0.33, 0].map((f, idx) => (
          <text
            key={f}
            x="4"
            y={34 + idx * 50}
            className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
            fontSize="11"
            fontWeight="600"
          >
            {formatAmount(topVal * f, { decimals: 0 })}
          </text>
        ))}

        {coords.length > 1 ? (
          <>
            <polygon
              points={area}
              className="fill-light-secondary-container dark:fill-dark-secondary-container"
              opacity="0.7"
            />
            <polyline
              points={poly}
              fill="none"
              className="stroke-light-primary dark:stroke-dark-primary"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : null}

        {coords.map((c, i) => (
          <g key={`${c.label}-${i}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r="5"
              className={dotCls[i % dotCls.length]}
            />
            <text
              x={c.x}
              y="202"
              textAnchor="middle"
              className="fill-light-on-surface dark:fill-dark-on-surface font-body"
              fontSize="11"
              fontWeight="600"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
