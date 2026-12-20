import { useCurrency } from "../../context/useCurrency";

export default function RunwayBurnChart() {
  const { formatAmount } = useCurrency();

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 600 220"
        className="w-full h-52"
        role="img"
        aria-label="Runway spend trend chart"
      >
        <line
          x1="60"
          y1="30"
          x2="580"
          y2="30"
          className="stroke-light-primary dark:stroke-dark-primary"
          strokeDasharray="5 5"
          strokeWidth="1.5"
        />
        <text
          x="66"
          y="23"
          className="fill-light-primary dark:fill-dark-primary font-mono"
          fontSize="11"
          fontWeight="600"
        >
          Daily ceiling {formatAmount(14.06)}/day
        </text>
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
        <text
          x="4"
          y="34"
          className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
          fontSize="11"
          fontWeight="600"
        >
          {formatAmount(60, { decimals: 0 })}
        </text>
        <text
          x="4"
          y="84"
          className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
          fontSize="11"
          fontWeight="600"
        >
          {formatAmount(40, { decimals: 0 })}
        </text>
        <text
          x="4"
          y="134"
          className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
          fontSize="11"
          fontWeight="600"
        >
          {formatAmount(20, { decimals: 0 })}
        </text>
        <text
          x="4"
          y="184"
          className="fill-light-on-surface dark:fill-dark-on-surface font-mono"
          fontSize="11"
          fontWeight="600"
        >
          {formatAmount(0, { decimals: 0 })}
        </text>
        <polygon
          points="90,180 90,95 245,68 400,105 540,85 540,180"
          className="fill-light-secondary-container dark:fill-dark-secondary-container"
          opacity="0.7"
        />
        <polyline
          points="90,95 245,68 400,105 540,85"
          fill="none"
          className="stroke-light-primary dark:stroke-dark-primary"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="90"
          cy="95"
          r="5"
          className="fill-light-primary dark:fill-dark-primary"
        />
        <circle
          cx="245"
          cy="68"
          r="5"
          className="fill-light-primary dark:fill-dark-primary"
        />
        <circle
          cx="400"
          cy="105"
          r="5"
          className="fill-light-primary dark:fill-dark-primary"
        />
        <circle
          cx="540"
          cy="85"
          r="5"
          className="fill-light-primary dark:fill-dark-primary"
        />
        <text
          x="74"
          y="202"
          className="fill-light-on-surface dark:fill-dark-on-surface font-body"
          fontSize="12"
          fontWeight="600"
        >
          Week 1
        </text>
        <text
          x="227"
          y="202"
          className="fill-light-on-surface dark:fill-dark-on-surface font-body"
          fontSize="12"
          fontWeight="600"
        >
          Week 2
        </text>
        <text
          x="382"
          y="202"
          className="fill-light-on-surface dark:fill-dark-on-surface font-body"
          fontSize="12"
          fontWeight="600"
        >
          Week 3
        </text>
        <text
          x="518"
          y="202"
          className="fill-light-on-surface dark:fill-dark-on-surface font-body"
          fontSize="12"
          fontWeight="600"
        >
          This Wk
        </text>
      </svg>
    </div>
  );
}
