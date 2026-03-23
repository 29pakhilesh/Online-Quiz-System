import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const authKey = "oqs_auth";

async function api(path, method = "GET", body, token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });

    const raw = await res.text();
    const data = raw ? JSON.parse(raw) : {};
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Request timed out. Ensure backend server is running.");
    }
    if (err instanceof SyntaxError) {
      throw new Error("Unexpected server response. Please restart frontend/backend.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function downloadPdf(title, subtitle, rows) {
  const doc = new jsPDF();
  doc.setFillColor(35, 48, 68);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 15, 18);
  doc.setTextColor(80, 80, 80);
  doc.setFontSize(11);
  doc.text(subtitle, 15, 38);
  autoTable(doc, {
    startY: 46,
    theme: "grid",
    head: [["Question", "Selected", "Correct", "Status"]],
    body: rows,
    headStyles: { fillColor: [30, 144, 255] },
  });
  doc.save(`${title.replace(/\s+/g, "-").toLowerCase()}.pdf`);
}

function Notice({ type = "error", text }) {
  if (!text) return null;
  return <p className={`notice ${type}`}>{text}</p>;
}

function SystemNav({ items = [] }) {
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

function AnimatedThemeToggler({ theme, onToggle, className = "" }) {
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

function WelcomeHero({ role, name }) {
  const greetings = useMemo(
    () => [
      { text: "Hello", lang: "English" },
      { text: "Hola", lang: "Spanish" },
      { text: "Bonjour", lang: "French" },
      { text: "Ciao", lang: "Italian" },
      { text: "Namaste", lang: "Hindi" },
      { text: "Konnichiwa", lang: "Japanese" },
      { text: "Annyeong", lang: "Korean" },
      { text: "Guten Tag", lang: "German" },
      { text: "Sawasdee", lang: "Thai" },
      { text: "Salaam", lang: "Arabic" },
    ],
    []
  );
  const [selected, setSelected] = useState(greetings[0]);
  useEffect(() => {
    setSelected(greetings[Math.floor(Math.random() * greetings.length)]);
  }, [greetings]);
  const who = role === "admin" ? "Admin" : name || "User";
  return (
    <section className="welcome-hero card">
      <p className="welcome-lang">{selected.lang}</p>
      <h2 className="welcome-title">
        {selected.text}, {who}
      </h2>
      <p className="welcome-sub">Welcome back to your {role} dashboard.</p>
    </section>
  );
}

function normalizeQuizEmail(raw) {
  const email = String(raw || "").trim();
  if (!email) return email;
  const domain = "@quiz.com";
  const lower = email.toLowerCase();

  if (lower.endsWith(domain)) return lower;

  // Keep only the local part and force @quiz.com domain.
  const at = email.indexOf("@");
  const local = at >= 0 ? email.slice(0, at) : email;
  return local ? `${local}@quiz.com` : email;
}

function App() {
  const [auth, setAuth] = useState(() => {
    const raw = localStorage.getItem(authKey);
    return raw ? JSON.parse(raw) : null;
  });
  const [theme, setTheme] = useState(() => localStorage.getItem("oqs_theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("oqs_theme", theme);
  }, [theme]);

  const logout = () => {
    localStorage.removeItem(authKey);
    setAuth(null);
  };
  const location = useLocation();
  const isLoginRoute = location.pathname.startsWith("/login/");

  return (
    <div className={`app-shell ${isLoginRoute ? "login-shell" : ""}`}>
      {isLoginRoute ? (
        <AnimatedThemeToggler
          className="theme-float"
          theme={theme}
          onToggle={() => setTheme((v) => (v === "light" ? "dark" : "light"))}
        />
      ) : (
        <>
          <div className="bg-orb orb-a" />
          <div className="bg-orb orb-b" />
          <header className="topbar">
            <div className="topbar-brand">
              <img src="/project-logo.png" alt="Online Quiz System logo" className="topbar-logo" />
              <div>
              <h1>Online Quiz System</h1>
              <p>Secure assessments for Admin, Instructor, and Student</p>
              </div>
            </div>
            <div className="topbar-actions">
              <AnimatedThemeToggler
                theme={theme}
                onToggle={() => setTheme((v) => (v === "light" ? "dark" : "light"))}
              />
              {auth && <button onClick={logout}>Logout</button>}
            </div>
          </header>
        </>
      )}

      <Routes>
        <Route
          path="/"
          element={
            auth ? (
              <Navigate to={`/${auth.user.role}`} replace />
            ) : (
              <Navigate to="/login/student" replace />
            )
          }
        />
        <Route
          path="/login/student"
          element={<AuthScreen onAuth={setAuth} forcedRole="student" allowRegister />}
        />
        <Route
          path="/login/instructor"
          element={<AuthScreen onAuth={setAuth} forcedRole="instructor" />}
        />
        <Route
          path="/login/admin"
          element={<AuthScreen onAuth={setAuth} forcedRole="admin" />}
        />
        <Route
          path="/admin"
          element={
            <Protected auth={auth} role="admin">
              <AdminDashboard auth={auth} />
            </Protected>
          }
        />
        <Route
          path="/instructor"
          element={
            <Protected auth={auth} role="instructor">
              <InstructorDashboard auth={auth} />
            </Protected>
          }
        />
        <Route
          path="/student"
          element={
            <Protected auth={auth} role="student">
              <StudentDashboard auth={auth} />
            </Protected>
          }
        />
        <Route
          path="/student/attempt/:quizId"
          element={
            <Protected auth={auth} role="student">
              <AttemptQuiz auth={auth} />
            </Protected>
          }
        />
        <Route
          path="/student/result/:quizId"
          element={
            <Protected auth={auth} role="student">
              <StudentResultPage auth={auth} />
            </Protected>
          }
        />
      </Routes>
    </div>
  );
}

function Protected({ auth, role, children }) {
  if (!auth) return <Navigate to="/login/student" replace />;
  if (auth.user.role !== role) return <Navigate to={`/${auth.user.role}`} replace />;
  return children;
}

function AuthScreen({ onAuth, forcedRole, allowRegister = false }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [rankQuizId, setRankQuizId] = useState("");
  const [rankings, setRankings] = useState([]);
  const [rankingsError, setRankingsError] = useState("");
  const [rankingsQuiz, setRankingsQuiz] = useState(null);
  const [checkingRankings, setCheckingRankings] = useState(false);

  useEffect(() => {
    setMode("login");
  }, [forcedRole]);

  async function submit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const normalizedEmail = normalizeQuizEmail(form.email);
      if (!normalizedEmail) {
        setError("Email is required.");
        return;
      }
      if (!normalizedEmail.toLowerCase().endsWith("@quiz.com")) {
        setError("Email must end with @quiz.com");
        return;
      }
      const endpoint = mode === "register" ? "/api/auth/register-student" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { name: form.name, email: normalizedEmail, password: form.password }
          : { email: normalizedEmail, password: form.password, role: forcedRole };
      const data = await api(endpoint, "POST", payload);
      // Persist normalized email for consistent future logins.
      setForm((f) => ({ ...f, email: normalizedEmail }));
      localStorage.setItem(authKey, JSON.stringify(data));
      onAuth(data);
      // Move user straight to their protected dashboard after successful login/registration.
      if (data?.user?.role) navigate(`/${data.user.role}`);
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isStudentPage = forcedRole === "student";

  async function checkRankings() {
    const id = rankQuizId.trim().toUpperCase();
    if (!id) {
      setRankingsError("Enter quiz ID to check rankings.");
      return;
    }
    try {
      setCheckingRankings(true);
      setRankingsError("");
      const data = await api(`/api/public/rankings/${id}`, "GET");
      setRankings(data.rankings || []);
      setRankingsQuiz(data.quiz || null);
    } catch (e) {
      setRankingsQuiz(null);
      setRankings([]);
      setRankingsError(e.message);
    } finally {
      setCheckingRankings(false);
    }
  }

  return (
    <main className={`login-page ${isStudentPage ? "student-login-layout" : "solo-login-layout"}`}>
      {isStudentPage && (
        <section className="card student-info-card">
          <div className="student-info-head">
            <img src="/project-logo.png" alt="Online Quiz System logo" className="student-info-logo" />
            <div>
              <h3>Online Quiz System</h3>
              <p>
                Attempt quizzes securely, track your performance, and download your marksheet
                reports with role-based protection.
              </p>
            </div>
          </div>
          <div className="student-step-grid">
            <div className="student-step-item">
              <small>STEP 1</small>
              <strong>Login securely</strong>
              <span>Use your verified student credentials.</span>
            </div>
            <div className="student-step-item">
              <small>STEP 2</small>
              <strong>Attempt quiz</strong>
              <span>Start quiz with timer and anti-cheat monitoring.</span>
            </div>
            <div className="student-step-item">
              <small>STEP 3</small>
              <strong>View result</strong>
              <span>Download your marksheet PDF after submission.</span>
            </div>
          </div>
          <div className="student-track-box">
            <label>TRACK AN ATTEMPT</label>
            <div className="student-track-row">
              <input
                className="auth-input compact"
                placeholder="Enter Quiz ID"
                value={rankQuizId}
                onChange={(e) => setRankQuizId(e.target.value)}
              />
              <button type="button" onClick={checkRankings} disabled={checkingRankings}>
                {checkingRankings ? "Checking..." : "Check Rank"}
              </button>
            </div>
            {rankingsQuiz && (
              <p className="hint rank-title">
                Ranking for <b>{rankingsQuiz.quiz_id}</b> - {rankingsQuiz.title}
              </p>
            )}
            {!!rankings.length && (
              <div className="rankings-box">
                {rankings.slice(0, 8).map((r) => (
                  <div key={r.studentId} className="ranking-row">
                    <span>#{r.rank} {r.name}</span>
                    <span>{r.score}/{r.total}</span>
                  </div>
                ))}
              </div>
            )}
            <Notice type="error" text={rankingsError} />
          </div>
          <div className="student-extra-box">
            <label>WHY THIS PORTAL</label>
            <ul>
              <li>One-attempt integrity with anti-cheat warning monitoring</li>
              <li>Auto-submit on timer completion for fair evaluation</li>
              <li>Role-based access for Admin, Instructor, and Student</li>
              <li>Instant downloadable marksheet reports in PDF format</li>
            </ul>
          </div>
          <div className="student-badges">
            <span>Secure Login</span>
            <span>Timed Quizzes</span>
            <span>Result Analytics</span>
          </div>
        </section>
      )}

      <section className={`card login-card ${isStudentPage ? "" : "solo-login-card"}`}>
        <img src="/project-logo.png" alt="Online Quiz System logo" className="login-logo" />
        <h2>
          {mode === "register"
            ? "Student Registration"
            : `${forcedRole[0].toUpperCase() + forcedRole.slice(1)} Login`}
        </h2>
        <p className="hint">Online Quiz System</p>

        <form onSubmit={submit}>
          {mode === "register" && (
            <label>
              <span className="form-label">Full Name</span>
              <input
                className="auth-input"
                placeholder="Enter your name"
                value={form.name}
                required
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
          )}
          <label>
            <span className="form-label">Email Address</span>
            <input
              className="auth-input"
              placeholder="Enter your email"
              type="email"
              value={form.email}
              required
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            <span className="form-label">Password</span>
            <input
              className="auth-input"
              placeholder="Enter your password"
              type="password"
              value={form.password}
              required
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          <Notice type="error" text={error} />
          <button type="submit" className="primary" disabled={submitting}>
            {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Register"}
          </button>
        </form>
        {allowRegister && mode === "login" && (
          <button type="button" className="under-link" onClick={() => setMode("register")}>
            ← Not registered? Register now
          </button>
        )}
        {allowRegister && mode === "register" && (
          <button type="button" className="under-link" onClick={() => setMode("login")}>
            ← Back to login
          </button>
        )}
        {forcedRole === "admin" && <p className="hint">Default admin: admin@quiz.com / admin123</p>}
      </section>
    </main>
  );
}

function AdminDashboard({ auth }) {
  const [instructors, setInstructors] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", adminPassword: "" });
  const [adminPassForDelete, setAdminPassForDelete] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const token = auth.token;
  const navigate = useNavigate();

  const load = async () => {
    try {
      setError("");
      const [ins, q, l] = await Promise.all([
        api("/api/admin/instructors", "GET", null, token),
        api("/api/admin/quizzes", "GET", null, token),
        api("/api/admin/audit-logs", "GET", null, token),
      ]);
      setInstructors(ins.instructors);
      setQuizzes(q.quizzes);
      setLogs(l.logs);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function createInstructor(e) {
    e.preventDefault();
    try {
      setError("");
      const normalizedEmail = normalizeQuizEmail(form.email);
      if (!normalizedEmail.toLowerCase().endsWith("@quiz.com")) {
        setError("Email must end with @quiz.com");
        return;
      }
      await api("/api/admin/instructors", "POST", { ...form, email: normalizedEmail }, token);
      setForm({ name: "", email: "", password: "", adminPassword: "" });
      setMessage("Instructor account created securely.");
      load();
    } catch (e) {
      if (String(e.message).includes("Admin password confirmation failed")) {
        setError("Admin confirmation failed. Enter the SAME password you used to login as Admin.");
      } else {
        setError(e.message);
      }
    }
  }

  async function removeInstructor(id) {
    if (!adminPassForDelete) {
      setError("Enter admin password for delete operation.");
      return;
    }
    try {
      setError("");
      await api(`/api/admin/instructors/${id}`, "DELETE", { adminPassword: adminPassForDelete }, token);
      setMessage("Instructor deleted securely.");
      load();
    } catch (e) {
      if (String(e.message).includes("Admin password confirmation failed")) {
        setError("Admin confirmation failed. Enter the SAME password you used to login as Admin.");
      } else {
        setError(e.message);
      }
    }
  }

  return (
    <main className="grid two admin-grid">
      <section className="span-2">
        <WelcomeHero role="admin" name="Admin" />
      </section>
      <section className="card span-2">
        <SystemNav
          items={[
            { label: "Create Instructor", onClick: () => document.getElementById("admin-create")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
            { label: "Manage Instructors", onClick: () => document.getElementById("admin-manage")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
            { label: "Quiz Preview", onClick: () => document.getElementById("admin-preview")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
            { label: "Audit Trail", onClick: () => document.getElementById("admin-audit")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
            { label: "Go To Student Login", onClick: () => navigate("/login/student") },
          ]}
        />
      </section>
      <section className="card" id="admin-create">
        <h2>Secure Instructor Provisioning</h2>
        <p className="hint">Every admin action requires password confirmation and is audit logged.</p>
        <form onSubmit={createInstructor}>
          <label className="admin-field-shell">
            <span className="admin-field-label">Name</span>
            <input
              className="admin-input"
              placeholder="Enter instructor name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label className="admin-field-shell">
            <span className="admin-field-label">Email</span>
            <input
              className="admin-input"
              placeholder="Enter instructor email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label className="admin-field-shell">
            <span className="admin-field-label">Temporary Password</span>
            <input
              className="admin-input"
              placeholder="Set temporary password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
          <label className="admin-field-shell">
            <span className="admin-field-label">Confirm Admin Password</span>
            <input
              className="admin-input"
              placeholder="Confirm your admin password"
              type="password"
              value={form.adminPassword}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              required
            />
          </label>
          <p className="admin-confirm-hint">
            Enter your Admin login password to confirm this action.
          </p>
          <button className="primary" type="submit">Create Instructor</button>
        </form>
        <Notice type="success" text={message} />
        <Notice type="error" text={error} />
      </section>

      <section className="card" id="admin-manage">
        <h2>Manage Instructors</h2>
        <label className="admin-field-shell">
          <span className="admin-field-label">Admin password (required for delete)</span>
          <input
            className="admin-input"
            placeholder="Enter admin password to enable deletion"
            type="password"
            value={adminPassForDelete}
            onChange={(e) => setAdminPassForDelete(e.target.value)}
          />
        </label>
        {instructors.map((i) => (
          <div key={i.id} className="list-row">
            <span>{i.name} ({i.email})</span>
            <button onClick={() => removeInstructor(i.id)}>Delete</button>
          </div>
        ))}
      </section>

      <section className="card span-2" id="admin-preview">
        <h2>Quiz Preview</h2>
        {quizzes.map((q) => (
          <div key={q.quiz_id} className="list-row">
            <span>
              <strong>{q.quiz_id}</strong> - {q.title} ({q.duration_minutes} min) by {q.instructor_name}
            </span>
          </div>
        ))}
      </section>

      <section className="card span-2" id="admin-audit">
        <h2>Security Audit Trail</h2>
        {logs.map((log) => (
          <div key={log.id} className="list-row">
            <span>
              [{log.created_at}] {log.actor_name} - {log.action} {log.target_id ? `(Target: ${log.target_id})` : ""}
            </span>
          </div>
        ))}
      </section>
    </main>
  );
}

function InstructorDashboard({ auth }) {
  const token = auth.token;
  const [tab, setTab] = useState("create");
  const [searchId, setSearchId] = useState("");
  const [results, setResults] = useState([]);
  const [quizInfo, setQuizInfo] = useState(null);
  const [createdQuizId, setCreatedQuizId] = useState("");
  const [error, setError] = useState("");
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [descriptionTone, setDescriptionTone] = useState("formal");
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [editingQuizId, setEditingQuizId] = useState("");
  const [selectedStudentResult, setSelectedStudentResult] = useState(null);
  const [openScheduleByQuiz, setOpenScheduleByQuiz] = useState({});
  const [quiz, setQuiz] = useState({
    title: "",
    description: "",
    durationMinutes: 30,
    showMarksToStudents: true,
    restrictTabSwitch: true,
    allowMultipleSubmissions: false,
    maxSubmissions: "",
    opensAt: "",
    questions: [
      {
        id: null,
        prompt: "",
        options: { A: "", B: "", C: "", D: "" },
        correctOption: "A",
      },
    ],
  });

  function addQuestion() {
    setQuiz((q) => ({
      ...q,
      questions: [...q.questions, { id: null, prompt: "", options: { A: "", B: "", C: "", D: "" }, correctOption: "A" }],
    }));
  }

  function removeQuestion(qIdx) {
    setQuiz((q) => ({
      ...q,
      questions: q.questions.filter((_item, idx) => idx !== qIdx),
    }));
  }

  async function loadMyQuizzes() {
    try {
      const data = await api("/api/instructor/quizzes", "GET", null, token);
      setMyQuizzes(data.quizzes || []);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    loadMyQuizzes();
  }, []);

  function extractHintTopicsFromQuestions(items) {
    const words = new Set();
    const stop = new Set([
      "what",
      "which",
      "when",
      "where",
      "how",
      "why",
      "with",
      "from",
      "into",
      "that",
      "this",
      "these",
      "those",
      "option",
      "correct",
      "answer",
      "choose",
      "select",
      "true",
      "false",
      "quiz",
      "question",
      "weekly",
      "daily",
      "monthly",
      "test",
      "exam",
      "assessment",
    ]);
    for (const q of items || []) {
      const prompt = String(q.prompt || "").toLowerCase();
      const tokens = prompt.match(/[a-z]{4,}/g) || [];
      for (const t of tokens) {
        if (!stop.has(t)) words.add(t);
      }
    }
    return Array.from(words).slice(0, 3);
  }

  function isGenericQuizTitle(title) {
    const t = String(title || "").trim().toLowerCase();
    if (!t) return true;
    const genericPatterns = [
      /\bquiz\b/,
      /\btest\b/,
      /\bexam\b/,
      /\bassessment\b/,
      /\bweekly\b/,
      /\bdaily\b/,
      /\bmonthly\b/,
      /\bpractice\b/,
      /\bset\s*\d+\b/,
      /\bweek\s*\d+\b/,
    ];
    const hasGeneric = genericPatterns.some((rx) => rx.test(t));
    const alphaWords = (t.match(/[a-z]+/g) || []).length;
    return hasGeneric && alphaWords <= 3;
  }

  function titleSubjectPhrase(rawTitle, questions) {
    const cleanTitle = String(rawTitle || "").trim();
    if (!cleanTitle) return "this subject area";
    if (!isGenericQuizTitle(cleanTitle)) return cleanTitle;
    const hints = extractHintTopicsFromQuestions(questions);
    if (hints.length > 0) {
      return `${cleanTitle} covering ${hints.join(", ")}`;
    }
    return `${cleanTitle} for current course topics`;
  }

  function generateQuizDescriptionFromTitle(rawTitle, tone = "formal", ctx = {}) {
    const subject = titleSubjectPhrase(rawTitle, ctx.questions || []);
    const duration = Number(ctx.durationMinutes) > 0 ? Number(ctx.durationMinutes) : 30;
    const questionCount = Array.isArray(ctx.questions)
      ? ctx.questions.filter((q) => String(q.prompt || "").trim()).length
      : 0;
    const countLine = questionCount > 0 ? `${questionCount} question(s)` : "multiple questions";

    if (tone === "exam") {
      return [
        `This ${countLine} exam-style quiz is designed for ${subject}.`,
        `You have ${duration} minutes to complete all responses with accuracy and speed.`,
        "Each item is objective and should be attempted after carefully reading all options.",
        "Submit within time to ensure your final responses are evaluated correctly.",
      ].join(" ");
    }
    if (tone === "beginner") {
      return [
        `This ${countLine} beginner-friendly quiz supports learning in ${subject}.`,
        `The duration is ${duration} minutes, so you can focus on understanding without rushing.`,
        "Questions are structured to reinforce fundamentals through clear multiple-choice options.",
        "Stay calm, read each prompt slowly, and submit before the timer ends.",
      ].join(" ");
    }
    return [
      `This ${countLine} quiz evaluates understanding of ${subject}.`,
      `The assessment window is ${duration} minutes and focuses on conceptual clarity and applied accuracy.`,
      "Review each prompt carefully and choose the most appropriate option from A to D.",
      "Ensure stable connectivity and submit your responses before time expires.",
    ].join(" ");
  }

  function generateDescriptionWithAi() {
    const title = quiz.title.trim();
    if (!title) {
      setError("Enter a quiz title first to generate description.");
      return;
    }
    setError("");
    setGeneratingDescription(true);
    // Simulated AI generation for offline/local environments.
    setTimeout(() => {
      setQuiz((prev) => ({
        ...prev,
        description: generateQuizDescriptionFromTitle(title, descriptionTone, {
          questions: prev.questions,
          durationMinutes: prev.durationMinutes,
        }),
      }));
      setGeneratingDescription(false);
    }, 550);
  }

  async function createQuiz(e) {
    e.preventDefault();
    try {
      setError("");
      const parsedMaxSubmissions = quiz.allowMultipleSubmissions
        ? quiz.maxSubmissions.trim() === ""
          ? null
          : Number(quiz.maxSubmissions)
        : 1;
      if (quiz.allowMultipleSubmissions && quiz.maxSubmissions.trim() !== "") {
        if (!Number.isInteger(parsedMaxSubmissions) || parsedMaxSubmissions < 1) {
          setError("Max submissions must be a positive whole number.");
          return;
        }
      }
      const payload = {
        ...quiz,
        maxSubmissions: parsedMaxSubmissions,
        questions: quiz.questions.filter((q) => q.prompt.trim()),
      };
      const data = await api("/api/instructor/quizzes", "POST", payload, token);
      setCreatedQuizId(data.quizId);
      await loadMyQuizzes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function openQuizForEdit(quizId) {
    try {
      setError("");
      const data = await api(`/api/instructor/quizzes/${quizId}`, "GET", null, token);
      const q = data.quiz;
      const mappedQuestions = (data.questions || []).map((item) => ({
        id: item.id,
        prompt: item.prompt,
        options: {
          A: item.option_a,
          B: item.option_b,
          C: item.option_c,
          D: item.option_d,
        },
        correctOption: item.correct_option,
      }));
      setQuiz({
        title: q.title,
        description: q.description || "",
        durationMinutes: q.duration_minutes,
        showMarksToStudents: q.show_marks_to_students === 1,
        restrictTabSwitch: q.restrict_tab_switch === 1,
        allowMultipleSubmissions: q.max_submissions === null || Number(q.max_submissions) > 1,
        maxSubmissions: q.max_submissions === null ? "" : String(q.max_submissions),
        opensAt: q.opens_at ? q.opens_at.slice(0, 16) : "",
        questions: mappedQuestions.length
          ? mappedQuestions
          : [{ id: null, prompt: "", options: { A: "", B: "", C: "", D: "" }, correctOption: "A" }],
      });
      setEditingQuizId(quizId);
      setCreatedQuizId("");
      setTab("create");
    } catch (e) {
      setError(e.message);
    }
  }

  async function updateQuiz(e) {
    e.preventDefault();
    if (!editingQuizId) return;
    try {
      setError("");
      const parsedMaxSubmissions = quiz.allowMultipleSubmissions
        ? quiz.maxSubmissions.trim() === ""
          ? null
          : Number(quiz.maxSubmissions)
        : 1;
      if (quiz.allowMultipleSubmissions && quiz.maxSubmissions.trim() !== "") {
        if (!Number.isInteger(parsedMaxSubmissions) || parsedMaxSubmissions < 1) {
          setError("Max submissions must be a positive whole number.");
          return;
        }
      }
      const payload = {
        ...quiz,
        maxSubmissions: parsedMaxSubmissions,
        questions: quiz.questions.filter((q) => q.prompt.trim()),
      };
      await api(`/api/instructor/quizzes/${editingQuizId}`, "PUT", payload, token);
      setCreatedQuizId(`Updated: ${editingQuizId}`);
      setEditingQuizId("");
      await loadMyQuizzes();
      setTab("manage");
    } catch (e) {
      setError(e.message);
    }
  }

  async function closeQuiz(quizId) {
    try {
      setError("");
      await api(`/api/instructor/quizzes/${quizId}/close`, "PATCH", {}, token);
      await loadMyQuizzes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function openQuiz(quizId, skipTimer = true) {
    try {
      setError("");
      const opensAt = openScheduleByQuiz[quizId] || "";
      await api(
        `/api/instructor/quizzes/${quizId}/open`,
        "PATCH",
        { skipTimer, opensAt: skipTimer ? null : opensAt || null },
        token
      );
      await loadMyQuizzes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function fetchResults(e) {
    e.preventDefault();
    try {
      setError("");
      const data = await api(`/api/instructor/results/${searchId}`, "GET", null, token);
      setResults(data.results);
      setQuizInfo(data.quiz);
    } catch (e) {
      setError(e.message);
    }
  }

  async function openResultsForQuiz(quizId) {
    setSearchId(quizId);
    setTab("search");
    setSelectedStudentResult(null);
    try {
      setError("");
      const data = await api(`/api/instructor/results/${quizId}`, "GET", null, token);
      setResults(data.results);
      setQuizInfo(data.quiz);
    } catch (e) {
      setError(e.message);
    }
  }

  async function downloadStudentReport(studentId) {
    const data = await api(`/api/report/${searchId}/${studentId}`, "GET", null, token);
    const rows = data.detailed.map((d) => [d.prompt, d.selected_option || "-", d.correct_option, d.is_correct ? "Right" : "Wrong"]);
    downloadPdf(
      `Instructor Report ${searchId}`,
      `${data.attempt.student_name} - ${data.attempt.score}/${data.attempt.total}`,
      rows
    );
  }

  async function viewStudentResult(studentId) {
    try {
      setError("");
      const data = await api(`/api/report/${searchId}/${studentId}`, "GET", null, token);
      setSelectedStudentResult(data);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="forms-shell">
      <div className="forms-paper">
        <WelcomeHero role="instructor" name={auth?.user?.name} />
        <SystemNav
          items={[
            { label: "Create Quiz", active: tab === "create", onClick: () => setTab("create") },
            { label: "Results", active: tab === "search", onClick: () => setTab("search") },
            { label: "My Quizzes", active: tab === "manage", onClick: () => setTab("manage") },
          ]}
        />
        <header className="forms-header">
          <div>
            <h2 className="forms-h2">Instructor Dashboard</h2>
            <p className="forms-sub">
              Build quizzes with a clean structure and fetch results by <b>Quiz ID</b>.
            </p>
          </div>

          <div className="forms-tabs" role="tablist" aria-label="Instructor tabs">
            <button
              type="button"
              className={tab === "create" ? "active" : ""}
              onClick={() => setTab("create")}
            >
              Create Quiz
            </button>
            <button
              type="button"
              className={tab === "search" ? "active" : ""}
              onClick={() => setTab("search")}
            >
              Results
            </button>
            <button
              type="button"
              className={tab === "manage" ? "active" : ""}
              onClick={() => setTab("manage")}
            >
              My Quizzes
            </button>
          </div>
        </header>

        {tab === "create" && (
          <>
          {createdQuizId && !editingQuizId ? (
            <section className="forms-card publish-success-card">
              <h3 className="forms-card-title">Quiz Created Successfully</h3>
              <p className="forms-muted">
                Your quiz is created in closed mode. Quiz ID: <b>{createdQuizId}</b>
              </p>
              <div className="g-form-footer">
                <button type="button" className="g-ghost" onClick={() => setTab("manage")}>
                  Go To My Quizzes
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    setCreatedQuizId("");
                    setQuiz({
                      title: "",
                      description: "",
                      durationMinutes: 30,
                      showMarksToStudents: true,
                      restrictTabSwitch: true,
                      allowMultipleSubmissions: false,
                      maxSubmissions: "",
                      opensAt: "",
                      questions: [
                        {
                          id: null,
                          prompt: "",
                          options: { A: "", B: "", C: "", D: "" },
                          correctOption: "A",
                        },
                      ],
                    });
                  }}
                >
                  Create Another Quiz
                </button>
              </div>
            </section>
          ) : (
          <form className="forms-form" onSubmit={editingQuizId ? updateQuiz : createQuiz}>
            <section className="forms-card">
              <h3 className="forms-card-title">Quiz Settings</h3>
              <div className="forms-grid two">
                <label className="g-label">
                  Quiz Title
                  <input
                    className="g-input"
                    placeholder="e.g. Weekly Online Quiz"
                    value={quiz.title}
                    onChange={(e) => setQuiz({ ...quiz, title: e.target.value })}
                  />
                </label>
                <label className="g-label">
                  Duration (Minutes)
                  <input
                    className="g-input"
                    type="number"
                    min="1"
                    value={quiz.durationMinutes}
                    onChange={(e) => setQuiz({ ...quiz, durationMinutes: Number(e.target.value) })}
                  />
                </label>
              </div>

              <label className="g-label">
                Description
                <div className="ai-tone-row" role="group" aria-label="AI description style">
                  <button
                    type="button"
                    className={descriptionTone === "formal" ? "chip active" : "chip"}
                    onClick={() => setDescriptionTone("formal")}
                  >
                    Formal
                  </button>
                  <button
                    type="button"
                    className={descriptionTone === "exam" ? "chip active" : "chip"}
                    onClick={() => setDescriptionTone("exam")}
                  >
                    Exam-focused
                  </button>
                  <button
                    type="button"
                    className={descriptionTone === "beginner" ? "chip active" : "chip"}
                    onClick={() => setDescriptionTone("beginner")}
                  >
                    Beginner-friendly
                  </button>
                </div>
                <div className="g-inline-action">
                  <button
                    type="button"
                    className="g-ghost ai-generate-btn"
                    onClick={generateDescriptionWithAi}
                    disabled={generatingDescription || !quiz.title.trim()}
                  >
                    {generatingDescription ? "Generating..." : "AI Generate Description"}
                  </button>
                </div>
                <textarea
                  className="g-textarea"
                  placeholder="Optional: add instructions for students"
                  value={quiz.description}
                  onChange={(e) => setQuiz({ ...quiz, description: e.target.value })}
                />
              </label>

              <div className="forms-row">
                <label className="g-toggle">
                  <input
                    type="checkbox"
                    checked={quiz.showMarksToStudents}
                    onChange={(e) => setQuiz({ ...quiz, showMarksToStudents: e.target.checked })}
                  />
                  <span>Show marks to student after submission</span>
                </label>
              </div>

              <div className="forms-row">
                <label className="g-toggle">
                  <input
                    type="checkbox"
                    checked={quiz.restrictTabSwitch}
                    onChange={(e) => setQuiz({ ...quiz, restrictTabSwitch: e.target.checked })}
                  />
                  <span>Restrict tab/window switching (strict anti-cheat)</span>
                </label>
              </div>

              <div className="forms-row">
                <label className="g-toggle">
                  <input
                    type="checkbox"
                    checked={quiz.allowMultipleSubmissions}
                    onChange={(e) =>
                      setQuiz({
                        ...quiz,
                        allowMultipleSubmissions: e.target.checked,
                        maxSubmissions: e.target.checked ? quiz.maxSubmissions : "",
                      })
                    }
                  />
                  <span>Allow more than one submission</span>
                </label>
              </div>

              {quiz.allowMultipleSubmissions && (
                <label className="g-label">
                  Maximum submissions (leave blank for unlimited)
                  <input
                    className="g-input"
                    type="number"
                    min="1"
                    placeholder="e.g. 3 (blank = unlimited)"
                    value={quiz.maxSubmissions}
                    onChange={(e) => setQuiz({ ...quiz, maxSubmissions: e.target.value })}
                  />
                </label>
              )}

              <label className="g-label">
                Quiz Open Time (optional)
                <input
                  className="g-input"
                  type="datetime-local"
                  value={quiz.opensAt}
                  onChange={(e) => setQuiz({ ...quiz, opensAt: e.target.value })}
                />
              </label>
            </section>

            <section className="forms-card">
              <h3 className="forms-card-title">Questions</h3>

              {quiz.questions.map((q, idx) => (
                <div key={idx} className="g-question">
                  <div className="g-question-top">
                    <div className="g-qnum">{idx + 1}</div>
                    <div className="g-q-actions">
                      {quiz.questions.length > 1 && (
                        <button
                          type="button"
                          className="g-ghost"
                          onClick={() => removeQuestion(idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <label className="g-label">
                    Question
                    <input
                      className="g-input"
                      placeholder="Type the question statement"
                      value={q.prompt}
                      onChange={(e) => {
                        const questions = [...quiz.questions];
                        questions[idx].prompt = e.target.value;
                        setQuiz({ ...quiz, questions });
                      }}
                    />
                  </label>

                  <div className="g-options-grid">
                    {["A", "B", "C", "D"].map((k) => (
                      <label key={k} className="g-option">
                        <span className="g-option-label">Option {k}</span>
                        <input
                          className="g-input"
                          placeholder={`Enter option ${k}`}
                          value={q.options[k]}
                          onChange={(e) => {
                            const questions = [...quiz.questions];
                            questions[idx].options[k] = e.target.value;
                            setQuiz({ ...quiz, questions });
                          }}
                        />
                      </label>
                    ))}
                  </div>

                  <div className="g-correct">
                    <span className="g-correct-label">Correct Option</span>
                    <div className="g-correct-chips">
                      {["A", "B", "C", "D"].map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={q.correctOption === option ? "chip active" : "chip"}
                          onClick={() => {
                            const questions = [...quiz.questions];
                            questions[idx].correctOption = option;
                            setQuiz({ ...quiz, questions });
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="g-question-preview">
                    <div className="g-question-preview-title">Question Preview</div>
                    <div className="g-question-preview-prompt">
                      {q.prompt.trim() ? q.prompt : <span className="g-muted">Type a question to preview.</span>}
                    </div>
                    <div className="g-question-preview-options">
                      {["A", "B", "C", "D"].map((opt) => {
                        const isCorrect = q.correctOption === opt;
                        return (
                          <div key={opt} className={isCorrect ? "g-qv-option correct" : "g-qv-option"}>
                            <span className="g-qv-label">{opt}</span>
                            <span className="g-qv-text">{q.options[opt] || "—"}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}

              <div className="g-form-footer">
                <button type="button" className="g-ghost" onClick={addQuestion}>
                  + Add Question
                </button>
                <button className="primary g-publish" type="submit">
                  {editingQuizId ? "Save Quiz Changes" : "Publish Quiz"}
                </button>
                {editingQuizId && (
                  <button
                    type="button"
                    className="g-ghost"
                    onClick={() => {
                      setEditingQuizId("");
                      setQuiz({
                        title: "",
                        description: "",
                        durationMinutes: 30,
                        showMarksToStudents: true,
                        restrictTabSwitch: true,
                        allowMultipleSubmissions: false,
                        maxSubmissions: "",
                        opensAt: "",
                        questions: [
                          {
                            id: null,
                            prompt: "",
                            options: { A: "", B: "", C: "", D: "" },
                            correctOption: "A",
                          },
                        ],
                      });
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {createdQuizId && editingQuizId && (
                <p className="success g-success">
                  {createdQuizId}
                </p>
              )}
              <Notice type="error" text={error} />
            </section>
          </form>
          )}
          </>
        )}

        {tab === "search" && (
          <section className="forms-form">
            <form className="forms-search" onSubmit={fetchResults}>
              <label className="g-label">
                Quiz ID
                <input
                  className="g-input g-input-lg"
                  placeholder="Enter QUIZ ID (e.g. QZ-ABC1234)"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                />
              </label>
              <button className="primary" type="submit">
                View Results
              </button>
            </form>

            {quizInfo && (
              <div className="forms-card forms-quiz-info">
                <div className="forms-quiz-info-left">
                  <h3 className="forms-card-title">{quizInfo.title}</h3>
                  <p className="forms-muted">
                    Quiz ID: <b>{quizInfo.quiz_id}</b> • Duration: {quizInfo.duration_minutes} min
                  </p>
                </div>
              </div>
            )}

            <div className="results-list">
              {results.map((r) => (
                <div key={r.id} className="result-card">
                  <div className="result-top">
                    <div>
                      <div className="result-name">
                        {r.name} <span className="result-email">({r.email})</span>
                      </div>
                      <div className="result-meta">
                        Score: {r.score}/{r.total} • Warnings: {r.warning_count}
                      </div>
                    </div>
                    <button className="g-ghost" onClick={() => downloadStudentReport(r.student_id)}>
                      Download PDF
                    </button>
                    <button className="g-ghost" onClick={() => viewStudentResult(r.student_id)}>
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {selectedStudentResult && (
              <section className="forms-card">
                <h3 className="forms-card-title">
                  {selectedStudentResult.attempt.student_name} - Detailed Result
                </h3>
                <p className="forms-muted">
                  Score: {selectedStudentResult.attempt.score}/{selectedStudentResult.attempt.total} • Warnings:{" "}
                  {selectedStudentResult.attempt.warning_count || 0}
                </p>
                <div className="results-list">
                  {selectedStudentResult.detailed.map((d, idx) => (
                    <div key={`${d.prompt}-${idx}`} className="result-card">
                      <div className="result-top">
                        <div>
                          <div className="result-name">{idx + 1}. {d.prompt}</div>
                          <div className="result-meta">
                            Selected: {d.selected_option || "-"} • Correct: {d.correct_option}
                          </div>
                        </div>
                        <div className={d.is_correct ? "success" : "notice error"} style={{ padding: "6px 10px", borderRadius: "10px" }}>
                          {d.is_correct ? "Correct" : "Wrong"}
                        </div>
                      </div>
                      <div className="result-options-grid">
                        {[
                          ["A", d.option_a],
                          ["B", d.option_b],
                          ["C", d.option_c],
                          ["D", d.option_d],
                        ].map(([opt, text]) => {
                          const isSelected = d.selected_option === opt;
                          const isCorrectOption = d.correct_option === opt;
                          let cls = "result-option";
                          if (d.is_correct && isSelected) cls += " selected-correct";
                          else if (!d.is_correct && isSelected) cls += " selected-wrong";
                          else if (!d.is_correct && isCorrectOption) cls += " correct-answer";
                          return (
                            <div key={`${idx}-${opt}`} className={cls}>
                              <span className="result-option-key">{opt}</span>
                              <span className="result-option-text">{text}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <Notice type="error" text={error} />
          </section>
        )}

        {tab === "manage" && (
          <section className="forms-form">
            <section className="forms-card">
              <h3 className="forms-card-title">Manage Published Quizzes</h3>
              {myQuizzes.map((qz) => (
                <div key={qz.quiz_id} className="result-card">
                  <div className="result-top">
                    <div>
                      <div className="result-name">{qz.title}</div>
                      <div className="result-meta">
                        {qz.quiz_id} • {qz.duration_minutes} min • {qz.published ? "Open" : "Closed"}
                        {qz.opens_at ? ` • Opens At: ${new Date(qz.opens_at).toLocaleString()}` : ""}
                      </div>
                    </div>
                    <div className="row">
                      <button className="g-ghost" onClick={() => openResultsForQuiz(qz.quiz_id)}>
                        View Results
                      </button>
                      <button className="g-ghost" onClick={() => openQuizForEdit(qz.quiz_id)}>
                        Edit
                      </button>
                      {qz.published === 1 ? (
                        <button className="g-ghost" onClick={() => closeQuiz(qz.quiz_id)}>
                          Close Quiz
                        </button>
                      ) : (
                        <>
                          <button className="g-ghost" onClick={() => openQuiz(qz.quiz_id, true)}>
                            Open Now (Skip Timer)
                          </button>
                          <input
                            className="g-input"
                            type="datetime-local"
                            value={openScheduleByQuiz[qz.quiz_id] || ""}
                            onChange={(e) =>
                              setOpenScheduleByQuiz((p) => ({
                                ...p,
                                [qz.quiz_id]: e.target.value,
                              }))
                            }
                          />
                          <button className="g-ghost" onClick={() => openQuiz(qz.quiz_id, false)}>
                            Open With Timer
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {myQuizzes.length === 0 && <p className="forms-muted">No quizzes created yet.</p>}
              <Notice type="error" text={error} />
            </section>
          </section>
        )}
      </div>
    </main>
  );
}

function StudentDashboard({ auth }) {
  const token = auth.token;
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [error, setError] = useState("");
  const [studentSection, setStudentSection] = useState("available");
  const [nowTs, setNowTs] = useState(0);

  const load = async () => {
    try {
      setError("");
      const [q, r] = await Promise.all([
        api("/api/student/quizzes", "GET", null, token),
        api("/api/student/results", "GET", null, token),
      ]);
      setQuizzes(q.quizzes);
      setAttempts(r.attempts);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setNowTs(Date.now());
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  function formatOpensIn(opensAt) {
    if (!opensAt) return "";
    const diff = new Date(opensAt).getTime() - nowTs;
    if (diff <= 0) return "Open now";
    const sec = Math.floor(diff / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (d > 0) return `${d}d ${h}h ${m}m ${s}s`;
    return `${h}h ${m}m ${s}s`;
  }

  async function downloadMyReport(a) {
    try {
      setError("");
      const data = await api(`/api/report/${a.quiz_id}/${auth.user.id}`, "GET", null, token);
      const rows = data.detailed.map((d) => [d.prompt, d.selected_option || "-", d.correct_option, d.is_correct ? "Right" : "Wrong"]);
      downloadPdf(`Student Report ${a.quiz_id}`, `${auth.user.name} - ${a.score}/${a.total}`, rows);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="forms-shell">
      <div className="forms-paper student-advanced">
      <WelcomeHero role="student" name={auth?.user?.name} />
      <section className="forms-card">
        <SystemNav
          items={[
            { label: "Available Quizzes", active: studentSection === "available", onClick: () => setStudentSection("available") },
            { label: "My Results", active: studentSection === "results", onClick: () => setStudentSection("results") },
          ]}
        />
      </section>

      <section className="forms-card student-summary-grid">
        <div className="stat-box">
          <strong>{quizzes.length}</strong>
          <span>Available Quizzes</span>
        </div>
        <div className="stat-box">
          <strong>{attempts.length}</strong>
          <span>Submitted Attempts</span>
        </div>
        <div className="stat-box">
          <strong>{attempts.length ? Math.max(...attempts.map((a) => Number(a.score || 0))) : 0}</strong>
          <span>Best Score</span>
        </div>
      </section>

      <main className="grid">
      {studentSection === "available" && (
      <section className="card student-card" id="student-available">
        <h2>Available Quizzes</h2>
        {quizzes.map((q) => (
          <div className="list-row" key={q.quiz_id}>
            <span>
              <strong>{q.quiz_id}</strong> - {q.title} ({q.duration_minutes} min)
              {" • "}
              {q.max_submissions === null ? "Unlimited submissions" : `Max ${q.max_submissions} submissions`}
              {q.opens_at ? ` • Quiz opens in: ${formatOpensIn(q.opens_at)}` : ""}
            </span>
            <button
              disabled={q.opens_at && new Date(q.opens_at).getTime() > nowTs}
              onClick={() => navigate(`/student/attempt/${q.quiz_id}`)}
            >
              {q.opens_at && new Date(q.opens_at).getTime() > nowTs ? "Not Open Yet" : "Attempt"}
            </button>
          </div>
        ))}
        {quizzes.length === 0 && <p className="forms-muted">No quizzes are available right now.</p>}
      </section>
      )}
      {studentSection === "results" && (
      <section className="card student-card" id="student-results">
        <h2>My Results</h2>
        {attempts.map((a) => (
          <div className="list-row" key={a.id}>
            <span>
              {a.quiz_id} - {a.title} - {a.show_marks_to_students ? `${a.score}/${a.total}` : "Hidden by instructor"}
            </span>
            <div className="row">
              <button onClick={() => navigate(`/student/result/${a.quiz_id}`)}>View Result</button>
              <button onClick={() => downloadMyReport(a)}>Download Marksheet PDF</button>
            </div>
          </div>
        ))}
        {attempts.length === 0 && <p className="forms-muted">You have not submitted any quiz yet.</p>}
      </section>
      )}
      </main>
      <Notice type="error" text={error} />
      </div>
    </main>
  );
}

function AttemptQuiz({ auth }) {
  const { quizId } = useParams();
  const token = auth.token;
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [warnings, setWarnings] = useState(0);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api(`/api/student/quiz/${quizId}`, "GET", null, token)
      .then((data) => {
        setQuiz(data.quiz);
        setQuestions(data.questions);
        setTimeLeft(data.quiz.duration_minutes * 60);
      })
      .catch((e) => setMessage(e.message));
  }, [quizId]);

  const submit = async (autoSubmitted = false) => {
    if (submitted) return;
    setSubmitted(true);
    const data = await api(`/api/student/submit/${quizId}`, "POST", { answers, autoSubmitted }, token);
    setMessage(
      data.visibleToStudent
        ? `Submitted. Score: ${data.score}/${data.total}`
        : "Submitted. Instructor has hidden marks for this quiz."
    );
    setTimeout(() => navigate(`/student/result/${quizId}`), 900);
  };

  useEffect(() => {
    if (!quiz || submitted) return undefined;
    if (timeLeft <= 0) {
      submit(true);
      return undefined;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, quiz, submitted]);

  useEffect(() => {
    async function onVisibility() {
      if (document.hidden && !submitted) {
        const data = await api(`/api/student/attempt/${quizId}/warning`, "POST", {}, token);
        setWarnings(data.warningCount);
        setMessage(`Warning ${data.warningCount}/3: Tab switch detected.`);
        if (data.forceSubmit) await submit(true);
      }
    }
    // Strict anti-cheat: only monitor tab/window switching when enabled by instructor.
    if (quiz?.restrict_tab_switch === 1) {
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    }
    // When instructor allows switching, we do not listen and warnings remain at 0.
    setWarnings(0);
    return undefined;
  }, [quiz, quizId, submitted, answers]);

  const mmss = useMemo(() => `${String(Math.floor(timeLeft / 60)).padStart(2, "0")}:${String(timeLeft % 60).padStart(2, "0")}`, [timeLeft]);

  if (!quiz) return <main className="card"><p>{message || "Loading quiz..."}</p></main>;

  const strictAntiCheat = quiz?.restrict_tab_switch === 1;

  return (
    <main className="card">
      <SystemNav
        items={[
          { label: "Back To Dashboard", onClick: () => navigate("/student") },
        ]}
      />
      <h2>{quiz.title} ({quiz.quiz_id})</h2>
      <p className="warning-banner">
        Time Left: {mmss} | {strictAntiCheat ? `Warnings: ${warnings}/3` : "Tab switching allowed"}
      </p>
      <p className="hint">
        {strictAntiCheat ? "Do not switch tabs/windows. After 3 warnings, quiz auto-submits." : "Tab/window switching is allowed for this quiz."}
      </p>
      {questions.map((q, idx) => (
        <div className="question-box" key={q.id}>
          <h4>{idx + 1}. {q.prompt}</h4>
          {[
            ["A", q.option_a],
            ["B", q.option_b],
            ["C", q.option_c],
            ["D", q.option_d],
          ].map(([k, text]) => (
            <label key={k} className="option-row">
              <input
                type="radio"
                name={`q_${q.id}`}
                checked={answers[q.id] === k}
                onChange={() => setAnswers({ ...answers, [q.id]: k })}
              />
              {k}. {text}
            </label>
          ))}
        </div>
      ))}
      <button className="primary" onClick={() => submit(false)}>Submit Quiz</button>
      {message && <p className="success">{message}</p>}
    </main>
  );
}

function StudentResultPage({ auth }) {
  const { quizId } = useParams();
  const token = auth.token;
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/report/${quizId}/${auth.user.id}`, "GET", null, token)
      .then((data) => setReport(data))
      .catch((e) => setError(e.message));
  }, [quizId]);

  if (error) return <main className="card"><Notice type="error" text={error} /></main>;
  if (!report) return <main className="card"><p>Loading result...</p></main>;

  const attempt = report.attempt;
  const accuracy = attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0;

  return (
    <main className="forms-shell">
      <div className="forms-paper result-advanced">
        <SystemNav
          items={[
            { label: "Back To Dashboard", onClick: () => navigate("/student") },
            { label: "Re-attempt List", onClick: () => navigate("/student") },
          ]}
        />
        <section className="forms-card">
          <h2 className="forms-h2">Quiz Result</h2>
          <p className="forms-sub">
            {attempt.title} • {quizId}
          </p>
          <div className="student-summary-grid">
            <div className="stat-box">
              <strong>{attempt.score}/{attempt.total}</strong>
              <span>Score</span>
            </div>
            <div className="stat-box">
              <strong>{accuracy}%</strong>
              <span>Accuracy</span>
            </div>
            <div className="stat-box">
              <strong>{attempt.warning_count || 0}</strong>
              <span>Warnings</span>
            </div>
          </div>
        </section>

        <section className="forms-card">
          <h3 className="forms-card-title">Question-wise Analysis</h3>
          <div className="results-list">
            {report.detailed.map((d, idx) => (
              <div key={`${d.prompt}-${idx}`} className="result-card">
                <div className="result-top">
                  <div>
                    <div className="result-name">{idx + 1}. {d.prompt}</div>
                    <div className="result-meta">
                      Your Answer: {d.selected_option || "-"} • Correct: {d.correct_option}
                    </div>
                  </div>
                  <div className={d.is_correct ? "success" : "notice error"} style={{ padding: "6px 10px", borderRadius: "10px" }}>
                    {d.is_correct ? "Correct" : "Wrong"}
                  </div>
                </div>
                <div className="result-options-grid">
                  {[
                    ["A", d.option_a],
                    ["B", d.option_b],
                    ["C", d.option_c],
                    ["D", d.option_d],
                  ].map(([opt, text]) => {
                    const isSelected = d.selected_option === opt;
                    const isCorrectOption = d.correct_option === opt;
                    let cls = "result-option";
                    if (d.is_correct && isSelected) {
                      cls += " selected-correct";
                    } else if (!d.is_correct && isSelected) {
                      cls += " selected-wrong";
                    } else if (!d.is_correct && isCorrectOption) {
                      cls += " correct-answer";
                    }
                    return (
                      <div key={`${idx}-${opt}`} className={cls}>
                        <span className="result-option-key">{opt}</span>
                        <span className="result-option-text">{text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="row">
            <button className="g-ghost" onClick={() => navigate("/student")}>Back To Dashboard</button>
          </div>
        </section>
      </div>
    </main>
  );
}

export default App;
