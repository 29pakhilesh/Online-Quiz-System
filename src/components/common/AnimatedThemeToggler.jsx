export function AnimatedThemeToggler({ theme, onToggle, className = "" }) {
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      className={`animated-theme-toggler ${className}`.trim()}
      onClick={onToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className={`att-track ${isDark ? "dark" : "light"}`}>
        <span className="att-decor left">{isDark ? "✦" : "☁"}</span>
        <span className="att-decor right">{isDark ? "✧" : "☁"}</span>
        <span className="att-decor mid-a">{isDark ? "✦" : "☁"}</span>
        <span className={`att-knob ${isDark ? "dark" : "light"}`}>
          <span className="att-icon">{isDark ? "☾" : "☀"}</span>
        </span>
      </span>
    </button>
  );
}
