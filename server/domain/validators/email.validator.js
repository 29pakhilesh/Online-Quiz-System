export function validateQuizEmail(email) {
  if (!email) return "All fields are required.";
  if (!String(email).toLowerCase().endsWith("@quiz.com")) return "Email must end with @quiz.com";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Invalid email format.";
  return null;
}

export function validateRequiredFields(fields) {
  for (const value of fields) {
    if (!value) return "All fields are required.";
  }
  return null;
}
