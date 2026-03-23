import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { all, get, run, transaction } from "./db.js";
import { authRequired, createToken, roleRequired } from "./auth.js";

const app = express();
const PORT = 4000;

app.use(cors());
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many auth requests. Please try again later." },
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many admin requests. Please try again later." },
});

async function writeAuditLog(actorId, actorRole, action, targetId = null, details = "") {
  await run(
    "INSERT INTO audit_logs (actor_id, actor_role, action, target_id, details) VALUES (?, ?, ?, ?, ?)",
    [actorId, actorRole, action, targetId, details]
  );
}

async function verifyAdminPassword(adminId, providedPassword) {
  if (!providedPassword) return false;
  const admin = await get("SELECT password_hash FROM users WHERE id = ? AND role = 'admin'", [adminId]);
  if (!admin) return false;
  return bcrypt.compareSync(providedPassword, admin.password_hash);
}

async function recomputeQuizScores(quizId) {
  const questions = await all("SELECT id, correct_option FROM questions WHERE quiz_id = ?", [quizId]);
  const questionMap = new Map(questions.map((q) => [Number(q.id), q.correct_option]));
  const attempts = await all(
    "SELECT id FROM attempts WHERE quiz_id = ? AND submitted_at IS NOT NULL",
    [quizId]
  );
  await transaction(async (tx) => {
    for (const a of attempts) {
      const rows = await tx.all(
        "SELECT id, question_id, selected_option FROM attempt_answers WHERE attempt_id = ?",
        [a.id]
      );
      let score = 0;
      for (const row of rows) {
        const correct = questionMap.get(Number(row.question_id));
        const isCorrect = correct && row.selected_option === correct ? 1 : 0;
        score += isCorrect;
        await tx.run("UPDATE attempt_answers SET is_correct = ? WHERE id = ?", [isCorrect, row.id]);
      }
      await tx.run("UPDATE attempts SET score = ?, total = ? WHERE id = ?", [
        score,
        questions.length,
        a.id,
      ]);
    }
  });
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post("/api/auth/register-student", authLimiter, async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "All fields are required." });
  if (!String(email).toLowerCase().endsWith("@quiz.com")) return res.status(400).json({ error: "Email must end with @quiz.com" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "Invalid email format." });

  const existing = await get("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) return res.status(400).json({ error: "Email already exists." });

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = await run(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'student')",
    [name, email, passwordHash]
  );
  const user = await get("SELECT id, name, email, role FROM users WHERE id = ?", [result.insertId]);
  return res.json({ token: createToken(user), user });
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
  const { email, password, role } = req.body;
  const user = await get("SELECT * FROM users WHERE email = ? AND role = ?", [email, role]);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid credentials." });
  }
  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  return res.json({ token: createToken(safeUser), user: safeUser });
});

app.get("/api/auth/me", authRequired, async (req, res) => {
  const user = await get("SELECT id, name, email, role FROM users WHERE id = ?", [req.user.id]);
  return res.json({ user });
});

app.post("/api/admin/instructors", authRequired, roleRequired("admin"), adminLimiter, async (req, res) => {
  const { name, email, password, adminPassword } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "All fields are required." });
  if (!String(email).toLowerCase().endsWith("@quiz.com")) return res.status(400).json({ error: "Email must end with @quiz.com" });
  if (!(await verifyAdminPassword(req.user.id, adminPassword))) {
    return res.status(401).json({ error: "Admin password confirmation failed." });
  }
  const existing = await get("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) return res.status(400).json({ error: "Email already exists." });

  const hash = bcrypt.hashSync(password, 10);
  const result = await run(
    "INSERT INTO users (name, email, password_hash, role, created_by) VALUES (?, ?, ?, 'instructor', ?)",
    [name, email, hash, req.user.id]
  );
  await writeAuditLog(req.user.id, req.user.role, "CREATE_INSTRUCTOR", String(result.insertId), `Instructor email: ${email}`);
  return res.json({ message: "Instructor created." });
});

app.delete("/api/admin/instructors/:id", authRequired, roleRequired("admin"), adminLimiter, async (req, res) => {
  const { adminPassword } = req.body;
  if (!(await verifyAdminPassword(req.user.id, adminPassword))) {
    return res.status(401).json({ error: "Admin password confirmation failed." });
  }
  await run("DELETE FROM users WHERE id = ? AND role = 'instructor'", [req.params.id]);
  await writeAuditLog(req.user.id, req.user.role, "DELETE_INSTRUCTOR", String(req.params.id), "");
  return res.json({ message: "Instructor deleted." });
});

app.get("/api/admin/instructors", authRequired, roleRequired("admin"), async (_req, res) => {
  const instructors = await all("SELECT id, name, email, created_at FROM users WHERE role = 'instructor'");
  return res.json({ instructors });
});

app.get("/api/admin/quizzes", authRequired, roleRequired("admin"), async (_req, res) => {
  const quizzes = await all(
    "SELECT q.*, u.name AS instructor_name FROM quizzes q JOIN users u ON u.id = q.instructor_id ORDER BY q.created_at DESC"
  );
  return res.json({ quizzes });
});

app.get("/api/admin/audit-logs", authRequired, roleRequired("admin"), async (_req, res) => {
  const logs = await all(
    `SELECT a.*, u.name AS actor_name
     FROM audit_logs a
     JOIN users u ON u.id = a.actor_id
     ORDER BY a.created_at DESC
     LIMIT 50`
  );
  return res.json({ logs });
});

app.post("/api/instructor/quizzes", authRequired, roleRequired("instructor"), async (req, res) => {
  const { title, description, durationMinutes, showMarksToStudents, restrictTabSwitch, maxSubmissions, opensAt, questions } = req.body;
  if (!title || !durationMinutes || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: "Invalid quiz payload." });
  }

  let parsedMaxSubmissions = null;
  if (maxSubmissions !== null && maxSubmissions !== undefined && maxSubmissions !== "") {
    parsedMaxSubmissions = Number(maxSubmissions);
    if (!Number.isInteger(parsedMaxSubmissions) || parsedMaxSubmissions < 1) {
      return res.status(400).json({ error: "maxSubmissions must be a positive integer." });
    }
  }
  let parsedOpensAt = null;
  if (opensAt) {
    const d = new Date(opensAt);
    if (Number.isNaN(d.getTime())) return res.status(400).json({ error: "Invalid opensAt timestamp." });
    parsedOpensAt = d.toISOString().slice(0, 19).replace("T", " ");
  }

  const quizId = `QZ-${nanoid(7).toUpperCase()}`;
  await transaction(async (tx) => {
    await tx.run(
      "INSERT INTO quizzes (quiz_id, title, description, instructor_id, duration_minutes, show_marks_to_students, restrict_tab_switch, max_submissions, opens_at, published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)",
      [quizId, title, description || "", req.user.id, Number(durationMinutes), showMarksToStudents ? 1 : 0, restrictTabSwitch === false ? 0 : 1, parsedMaxSubmissions, parsedOpensAt]
    );
    for (const q of questions) {
      await tx.run(
        "INSERT INTO questions (quiz_id, prompt, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [quizId, q.prompt, q.options.A, q.options.B, q.options.C, q.options.D, q.correctOption]
      );
    }
  });

  return res.json({ message: "Quiz created.", quizId });
});

app.get("/api/instructor/quizzes", authRequired, roleRequired("instructor"), async (req, res) => {
  const quizzes = await all("SELECT * FROM quizzes WHERE instructor_id = ? ORDER BY created_at DESC", [req.user.id]);
  return res.json({ quizzes });
});

app.get("/api/instructor/quizzes/:quizId", authRequired, roleRequired("instructor"), async (req, res) => {
  const quiz = await get("SELECT * FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  const questions = await all(
    "SELECT id, prompt, option_a, option_b, option_c, option_d, correct_option FROM questions WHERE quiz_id = ?",
    [req.params.quizId]
  );
  return res.json({ quiz, questions });
});

app.put("/api/instructor/quizzes/:quizId", authRequired, roleRequired("instructor"), async (req, res) => {
  const existing = await get("SELECT * FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  if (!existing) return res.status(404).json({ error: "Quiz not found." });
  const { title, description, durationMinutes, showMarksToStudents, restrictTabSwitch, maxSubmissions, opensAt, questions } = req.body;
  if (!title || !durationMinutes || !Array.isArray(questions) || questions.length === 0) return res.status(400).json({ error: "Invalid quiz payload." });

  let parsedMaxSubmissions = null;
  if (maxSubmissions !== null && maxSubmissions !== undefined && maxSubmissions !== "") {
    parsedMaxSubmissions = Number(maxSubmissions);
    if (!Number.isInteger(parsedMaxSubmissions) || parsedMaxSubmissions < 1) return res.status(400).json({ error: "maxSubmissions must be a positive integer." });
  }
  let parsedOpensAt = null;
  if (opensAt) {
    const d = new Date(opensAt);
    if (Number.isNaN(d.getTime())) return res.status(400).json({ error: "Invalid opensAt timestamp." });
    parsedOpensAt = d.toISOString().slice(0, 19).replace("T", " ");
  }

  const existingQuestions = await all(
    "SELECT id, prompt, option_a, option_b, option_c, option_d FROM questions WHERE quiz_id = ?",
    [req.params.quizId]
  );
  const hasSubmittedAttempts = (await get(
    "SELECT COUNT(*) AS total FROM attempts WHERE quiz_id = ? AND submitted_at IS NOT NULL",
    [req.params.quizId]
  )).total > 0;
  const existingIds = new Set(existingQuestions.map((q) => Number(q.id)));
  const incomingIds = new Set(questions.filter((q) => q.id).map((q) => Number(q.id)));

  if (hasSubmittedAttempts) {
    if (questions.length !== existingQuestions.length) {
      return res.status(400).json({ error: "After students submit, you can only update correct options. Adding or removing questions is blocked." });
    }
    for (const q of questions) {
      const current = existingQuestions.find((x) => Number(x.id) === Number(q.id));
      if (!current) return res.status(400).json({ error: "After students submit, you can only update correct options for existing questions." });
      if (current.prompt !== q.prompt || current.option_a !== q.options.A || current.option_b !== q.options.B || current.option_c !== q.options.C || current.option_d !== q.options.D) {
        return res.status(400).json({ error: "After students submit, question text/options cannot be changed. Only correct option is editable." });
      }
    }
  }

  await transaction(async (tx) => {
    await tx.run(
      `UPDATE quizzes
       SET title = ?, description = ?, duration_minutes = ?, show_marks_to_students = ?, restrict_tab_switch = ?, max_submissions = ?, opens_at = ?
       WHERE quiz_id = ? AND instructor_id = ?`,
      [title, description || "", Number(durationMinutes), showMarksToStudents ? 1 : 0, restrictTabSwitch === false ? 0 : 1, parsedMaxSubmissions, parsedOpensAt, req.params.quizId, req.user.id]
    );
    for (const q of questions) {
      if (q.id && existingIds.has(Number(q.id))) {
        await tx.run(
          `UPDATE questions
           SET prompt = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_option = ?
           WHERE id = ? AND quiz_id = ?`,
          [q.prompt, q.options.A, q.options.B, q.options.C, q.options.D, q.correctOption, Number(q.id), req.params.quizId]
        );
      } else {
        await tx.run(
          "INSERT INTO questions (quiz_id, prompt, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [req.params.quizId, q.prompt, q.options.A, q.options.B, q.options.C, q.options.D, q.correctOption]
        );
      }
    }
    if (!hasSubmittedAttempts) {
      for (const id of existingIds) {
        if (!incomingIds.has(id)) await tx.run("DELETE FROM questions WHERE id = ? AND quiz_id = ?", [id, req.params.quizId]);
      }
    }
  });

  await recomputeQuizScores(req.params.quizId);
  return res.json({ message: "Quiz updated successfully." });
});

app.patch("/api/instructor/quizzes/:quizId/open", authRequired, roleRequired("instructor"), async (req, res) => {
  const { skipTimer = false, opensAt = null } = req.body || {};
  const quiz = await get("SELECT quiz_id FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  let parsedOpensAt = null;
  if (!skipTimer && opensAt) {
    const d = new Date(opensAt);
    if (Number.isNaN(d.getTime())) return res.status(400).json({ error: "Invalid open time." });
    parsedOpensAt = d.toISOString().slice(0, 19).replace("T", " ");
  }
  if (!skipTimer && !parsedOpensAt) return res.status(400).json({ error: "Select an open time or use Skip Timer." });
  if (skipTimer) parsedOpensAt = new Date().toISOString().slice(0, 19).replace("T", " ");

  await run("UPDATE quizzes SET published = 1, opens_at = ? WHERE quiz_id = ? AND instructor_id = ?", [parsedOpensAt, req.params.quizId, req.user.id]);
  return res.json({ message: skipTimer ? "Quiz opened immediately." : "Quiz opened with configured timer.", opensAt: parsedOpensAt });
});

app.patch("/api/instructor/quizzes/:quizId/close", authRequired, roleRequired("instructor"), async (req, res) => {
  const quiz = await get("SELECT quiz_id FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  await run("UPDATE quizzes SET published = 0 WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  return res.json({ message: "Quiz closed. It is no longer visible to students." });
});

app.get("/api/instructor/results/:quizId", authRequired, roleRequired("instructor"), async (req, res) => {
  const quiz = await get("SELECT * FROM quizzes WHERE quiz_id = ? AND instructor_id = ?", [req.params.quizId, req.user.id]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  await recomputeQuizScores(req.params.quizId);
  const results = await all(
    `SELECT a.*, u.name, u.email
     FROM attempts a
     JOIN users u ON u.id = a.student_id
     WHERE a.quiz_id = ? AND a.submitted_at IS NOT NULL
     ORDER BY a.score DESC`,
    [req.params.quizId]
  );
  return res.json({ quiz, results });
});

app.get("/api/student/quizzes", authRequired, roleRequired("student"), async (_req, res) => {
  const quizzes = await all(
    `SELECT q.quiz_id, q.title, q.description, q.duration_minutes, q.show_marks_to_students, q.max_submissions, q.opens_at, u.name AS instructor_name
     FROM quizzes q JOIN users u ON u.id = q.instructor_id
     WHERE q.published = 1
     ORDER BY q.created_at DESC`
  );
  return res.json({ quizzes });
});

app.get("/api/student/quiz/:quizId", authRequired, roleRequired("student"), async (req, res) => {
  const quiz = await get("SELECT * FROM quizzes WHERE quiz_id = ?", [req.params.quizId]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  if (quiz.published !== 1) return res.status(400).json({ error: "Quiz is currently closed by instructor." });
  if (quiz.opens_at && new Date(quiz.opens_at).getTime() > Date.now()) {
    return res.status(400).json({ error: "Quiz is not open yet.", opensAt: quiz.opens_at });
  }

  const activeAttempt = await get(
    "SELECT id FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NULL ORDER BY started_at DESC LIMIT 1",
    [req.params.quizId, req.user.id]
  );
  if (!activeAttempt) {
    const submittedCount = (await get(
      "SELECT COUNT(*) AS total FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NOT NULL",
      [req.params.quizId, req.user.id]
    )).total;
    if (quiz.max_submissions !== null && submittedCount >= Number(quiz.max_submissions)) {
      return res.status(400).json({ error: "Maximum submission attempts reached for this quiz." });
    }
    await run("INSERT INTO attempts (quiz_id, student_id) VALUES (?, ?)", [req.params.quizId, req.user.id]);
  }

  const questions = await all(
    "SELECT id, prompt, option_a, option_b, option_c, option_d FROM questions WHERE quiz_id = ?",
    [req.params.quizId]
  );
  return res.json({ quiz, questions });
});

app.post("/api/student/attempt/:quizId/warning", authRequired, roleRequired("student"), async (req, res) => {
  const quiz = await get("SELECT restrict_tab_switch FROM quizzes WHERE quiz_id = ?", [req.params.quizId]);
  const attempt = await get(
    "SELECT * FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NULL ORDER BY started_at DESC LIMIT 1",
    [req.params.quizId, req.user.id]
  );
  if (!attempt) return res.status(400).json({ error: "Attempt is not active." });
  if (!quiz || Number(quiz.restrict_tab_switch) === 0) {
    return res.json({ warningCount: attempt.warning_count, forceSubmit: false });
  }
  const warningCount = Math.min(3, Number(attempt.warning_count) + 1);
  await run("UPDATE attempts SET warning_count = ? WHERE id = ?", [warningCount, attempt.id]);
  return res.json({ warningCount, forceSubmit: warningCount >= 3 });
});

app.post("/api/student/submit/:quizId", authRequired, roleRequired("student"), async (req, res) => {
  const { answers = {}, autoSubmitted = false } = req.body;
  const attempt = await get(
    "SELECT * FROM attempts WHERE quiz_id = ? AND student_id = ? AND submitted_at IS NULL ORDER BY started_at DESC LIMIT 1",
    [req.params.quizId, req.user.id]
  );
  if (!attempt) return res.status(404).json({ error: "Attempt not found." });

  const questions = await all("SELECT id, correct_option FROM questions WHERE quiz_id = ?", [req.params.quizId]);
  let score = 0;
  await transaction(async (tx) => {
    for (const q of questions) {
      const selected = answers[q.id] || null;
      const isCorrect = selected && selected === q.correct_option ? 1 : 0;
      score += isCorrect;
      await tx.run(
        "INSERT INTO attempt_answers (attempt_id, question_id, selected_option, is_correct) VALUES (?, ?, ?, ?)",
        [attempt.id, q.id, selected, isCorrect]
      );
    }
    await tx.run(
      "UPDATE attempts SET submitted_at = NOW(), score = ?, total = ?, auto_submitted = ? WHERE id = ?",
      [score, questions.length, autoSubmitted ? 1 : 0, attempt.id]
    );
  });

  const quiz = await get("SELECT show_marks_to_students FROM quizzes WHERE quiz_id = ?", [req.params.quizId]);
  return res.json({
    submitted: true,
    attemptId: attempt.id,
    quizId: req.params.quizId,
    score,
    total: questions.length,
    visibleToStudent: Boolean(quiz.show_marks_to_students),
  });
});

app.get("/api/student/results", authRequired, roleRequired("student"), async (req, res) => {
  const quizRows = await all(
    `SELECT DISTINCT a.quiz_id
     FROM attempts a
     WHERE a.student_id = ? AND a.submitted_at IS NOT NULL`,
    [req.user.id]
  );
  for (const q of quizRows) await recomputeQuizScores(q.quiz_id);
  const attempts = await all(
    `SELECT a.*, q.title, q.show_marks_to_students
     FROM attempts a JOIN quizzes q ON q.quiz_id = a.quiz_id
     WHERE a.student_id = ? AND a.submitted_at IS NOT NULL
     ORDER BY a.submitted_at DESC`,
    [req.user.id]
  );
  return res.json({ attempts });
});

app.get("/api/report/:quizId/:studentId", authRequired, async (req, res) => {
  const { quizId, studentId } = req.params;
  await recomputeQuizScores(quizId);
  const attempt = await get(
    `SELECT a.*, q.title, u.name AS student_name
     FROM attempts a
     JOIN quizzes q ON q.quiz_id = a.quiz_id
     JOIN users u ON u.id = a.student_id
     WHERE a.quiz_id = ? AND a.student_id = ? AND a.submitted_at IS NOT NULL
     ORDER BY a.submitted_at DESC
     LIMIT 1`,
    [quizId, studentId]
  );
  if (!attempt) return res.status(404).json({ error: "Result not found." });
  if (req.user.role === "student" && Number(studentId) !== Number(req.user.id)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (req.user.role === "instructor") {
    const quiz = await get("SELECT instructor_id FROM quizzes WHERE quiz_id = ?", [quizId]);
    if (!quiz || Number(quiz.instructor_id) !== Number(req.user.id)) {
      return res.status(403).json({ error: "Forbidden" });
    }
  }
  const detailed = await all(
    `SELECT q.prompt, q.correct_option, q.option_a, q.option_b, q.option_c, q.option_d, aa.selected_option, aa.is_correct
     FROM attempt_answers aa
     JOIN questions q ON q.id = aa.question_id
     WHERE aa.attempt_id = ?`,
    [attempt.id]
  );
  return res.json({ attempt, detailed });
});

app.get("/api/public/rankings/:quizId", async (req, res) => {
  await recomputeQuizScores(req.params.quizId);
  const quiz = await get("SELECT quiz_id, title FROM quizzes WHERE quiz_id = ?", [req.params.quizId]);
  if (!quiz) return res.status(404).json({ error: "Quiz not found." });
  const rows = await all(
    `SELECT u.id AS student_id, u.name, MAX(a.score) AS best_score, MAX(a.total) AS total
     FROM attempts a
     JOIN users u ON u.id = a.student_id
     WHERE a.quiz_id = ? AND a.submitted_at IS NOT NULL
     GROUP BY u.id, u.name
     ORDER BY best_score DESC, u.name ASC`,
    [req.params.quizId]
  );
  const rankings = rows.map((r, idx) => ({
    rank: idx + 1,
    studentId: r.student_id,
    name: r.name,
    score: r.best_score,
    total: r.total,
  }));
  return res.json({ quiz, rankings });
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  console.log("Default admin login: admin@quiz.com / admin123");
});
