export function parseMaxSubmissions(maxSubmissions) {
  if (maxSubmissions === null || maxSubmissions === undefined || maxSubmissions === "") {
    return { value: null, error: null };
  }
  const parsed = Number(maxSubmissions);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return { value: null, error: "maxSubmissions must be a positive integer." };
  }
  return { value: parsed, error: null };
}

export function parseOpensAt(opensAt) {
  if (!opensAt) return { value: null, error: null };
  const date = new Date(opensAt);
  if (Number.isNaN(date.getTime())) return { value: null, error: "Invalid opensAt timestamp." };
  return { value: date.toISOString().slice(0, 19).replace("T", " "), error: null };
}

export function validateQuizPayload({ title, durationMinutes, questions }) {
  if (!title || !durationMinutes || !Array.isArray(questions) || questions.length === 0) {
    return "Invalid quiz payload.";
  }
  return null;
}

export function validateQuizUpdateAfterSubmissions(existingQuestions, questions) {
  if (questions.length !== existingQuestions.length) {
    return "After students submit, you can only update correct options. Adding or removing questions is blocked.";
  }
  for (const question of questions) {
    const current = existingQuestions.find((item) => Number(item.id) === Number(question.id));
    if (!current) {
      return "After students submit, you can only update correct options for existing questions.";
    }
    if (
      current.prompt !== question.prompt ||
      current.option_a !== question.options.A ||
      current.option_b !== question.options.B ||
      current.option_c !== question.options.C ||
      current.option_d !== question.options.D
    ) {
      return "After students submit, question text/options cannot be changed. Only correct option is editable.";
    }
  }
  return null;
}
