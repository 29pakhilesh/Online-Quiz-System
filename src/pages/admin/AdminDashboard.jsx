import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../../api/api.client.js";
import { normalizeQuizEmail } from "../../utils/email.utils.js";
import { Notice } from "../../components/common/Notice.jsx";
import { SystemNav } from "../../components/common/SystemNav.jsx";
import { WelcomeHero } from "../../components/common/WelcomeHero.jsx";
export function AdminDashboard({ auth }) {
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
        apiClient("/api/admin/instructors", "GET", null, token),
        apiClient("/api/admin/quizzes", "GET", null, token),
        apiClient("/api/admin/audit-logs", "GET", null, token),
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
      await apiClient("/api/admin/instructors", "POST", { ...form, email: normalizedEmail }, token);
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
      await apiClient(`/api/admin/instructors/${id}`, "DELETE", { adminPassword: adminPassForDelete }, token);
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
