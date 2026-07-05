export function Notice({ type = "error", text }) {
  if (!text) return null;
  return <p className={`notice ${type}`}>{text}</p>;
}
