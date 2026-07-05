import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient } from "../../api/api.client.js";
import { SystemNav } from "../../components/common/SystemNav.jsx";
import { Notice } from "../../components/common/Notice.jsx";
export function StudentResultPage({ auth }) {
  const { quizId } = useParams();
  const token = auth.token;
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiClient(`/api/report/${quizId}/${auth.user.id}`, "GET", null, token)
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
