export function normalizeFaqInput(body: Record<string, unknown>) {
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";
  const answer = typeof body.answer === "string" ? body.answer.trim().slice(0, 5000) : "";
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0;
  const published = body.published !== false;
  return { question, answer, sortOrder, published };
}
