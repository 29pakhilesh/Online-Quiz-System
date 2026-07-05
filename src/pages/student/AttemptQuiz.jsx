import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiClient } from "../../api/api.client.js";
import { SystemNav } from "../../components/common/SystemNav.jsx";
export function AttemptQuiz({ auth }) {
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
    apiClient(`/api/student/quiz/${quizId}`, "GET", null, token)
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
    const data = await apiClient(`/api/student/submit/${quizId}`, "POST", { answers, autoSubmitted }, token);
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
        const data = await apiClient(`/api/student/attempt/${quizId}/warning`, "POST", {}, token);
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
