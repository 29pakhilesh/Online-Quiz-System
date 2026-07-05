import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../api/api.client.js";
import { AUTH_STORAGE_KEY } from "../../constants/storage.constants.js";
import { normalizeQuizEmail } from "../../utils/email.utils.js";
import { Notice } from "../../components/common/Notice.jsx";
export function AuthScreen({ onAuth, forcedRole, allowRegister = false }) {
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
      const data = await apiClient(endpoint, "POST", payload);
      // Persist normalized email for consistent future logins.
      setForm((f) => ({ ...f, email: normalizedEmail }));
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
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
      const data = await apiClient(`/api/public/rankings/${id}`, "GET");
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
