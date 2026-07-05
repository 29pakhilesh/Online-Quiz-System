export function normalizeQuizEmail(raw) {
  const email = String(raw || "").trim();
  if (!email) return email;
  const domain = "@quiz.com";
  const lower = email.toLowerCase();

  if (lower.endsWith(domain)) return lower;

  const at = email.indexOf("@");
  const local = at >= 0 ? email.slice(0, at) : email;
  return local ? `${local}@quiz.com` : email;
}
