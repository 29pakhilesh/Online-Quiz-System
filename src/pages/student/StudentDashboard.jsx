import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../api/api.client.js";
import { downloadPdf } from "../../utils/pdf.utils.js";
import { Notice } from "../../components/common/Notice.jsx";
import { SystemNav } from "../../components/common/SystemNav.jsx";
import { WelcomeHero } from "../../components/common/WelcomeHero.jsx";
export function StudentDashboard({ auth }) {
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
        apiClient("/api/student/quizzes", "GET", null, token),
        apiClient("/api/student/results", "GET", null, token),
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
      const data = await apiClient(`/api/report/${a.quiz_id}/${auth.user.id}`, "GET", null, token);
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
