export function SystemNav({ items = [] }) {
  return (
    <nav className="system-nav" aria-label="Dashboard navigation">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          className={item.active ? "active" : ""}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
