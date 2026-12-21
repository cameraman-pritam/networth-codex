import { useCurrency } from "../../context/useCurrency";
import { useTheme } from "../../context/useTheme";

export default function OutflowsDonut({ segments, totalUsd = 121.5 }) {
  const { formatAmount } = useCurrency();
  const { theme } = useTheme();
  const dark = theme === "dark";

  return (
    <div className="flex items-center justify-center py-gutter-xs">
      <svg
        viewBox="0 0 160 160"
        className="w-36 h-36"
        role="img"
        aria-label="Spending breakdown donut chart"
      >
        <circle
          cx="80"
          cy="80"
          r="56"
          fill="none"
          className="stroke-light-surface-container dark:stroke-dark-surface-container-high"
          strokeWidth="20"
        />
        {segments.map((seg) => (
          <circle
            key={seg.name}
            cx="80"
            cy="80"
            r="56"
            fill="none"
            stroke={dark ? seg.darkColor || seg.color : seg.color}
            strokeWidth="20"
            strokeDasharray={seg.dash}
            strokeDashoffset={seg.offset}
            transform="rotate(-90 80 80)"
          />
        ))}
        <text
          x="80"
          y="76"
          textAnchor="middle"
          className="fill-light-on-surface dark:fill-mocha-lavender font-title"
          fontSize="15"
          fontWeight="700"
        >
          {formatAmount(totalUsd, { decimals: 0 })}
        </text>
        <text
          x="80"
          y="94"
          textAnchor="middle"
          className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant font-body"
          fontSize="11"
          fontWeight="600"
        >
          Total spent
        </text>
      </svg>
    </div>
  );
}
