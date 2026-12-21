import { useTheme } from "../context/useTheme";
import Icon from "./Icon";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const lbl = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={lbl}
      title={lbl}
      className={`inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change cursor-pointer ${className}`}
    >
      <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} />
    </button>
  );
}
