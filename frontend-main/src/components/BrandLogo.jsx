import { Link } from "react-router";
import Icon from "./Icon";

export default function BrandLogo({ subtitle = "No-Ask Runway & Vaults" }) {
  return (
    <Link to="/" className="flex items-center gap-gutter-sm">
      <div className="w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
        <Icon name="account_balance_wallet" className="text-[20px]" />
      </div>
      <div>
        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
          NetWorth
        </p>
        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {subtitle}
        </p>
      </div>
    </Link>
  );
}
