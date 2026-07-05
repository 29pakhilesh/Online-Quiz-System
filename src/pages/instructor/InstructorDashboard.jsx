import { useEffect, useState } from "react";
import { apiClient } from "../../api/api.client.js";
import { downloadPdf } from "../../utils/pdf.utils.js";
import { Notice } from "../../components/common/Notice.jsx";
import { SystemNav } from "../../components/common/SystemNav.jsx";
import { WelcomeHero } from "../../components/common/WelcomeHero.jsx";
export function InstructorDashboard({ auth }) {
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
      const data = await apiClient("/api/instructor/quizzes", "GET", null, token);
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
      const data = await apiClient("/api/instructor/quizzes", "POST", payload, token);
      setCreatedQuizId(data.quizId);
      await loadMyQuizzes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function openQuizForEdit(quizId) {
    try {
      setError("");
      const data = await apiClient(`/api/instructor/quizzes/${quizId}`, "GET", null, token);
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
      await apiClient(`/api/instructor/quizzes/${editingQuizId}`, "PUT", payload, token);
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
      await apiClient(`/api/instructor/quizzes/${quizId}/close`, "PATCH", {}, token);
      await loadMyQuizzes();
    } catch (e) {
      setError(e.message);
    }
  }

  async function openQuiz(quizId, skipTimer = true) {
    try {
      setError("");
      const opensAt = openScheduleByQuiz[quizId] || "";
      await apiClient(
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
      const data = await apiClient(`/api/instructor/results/${searchId}`, "GET", null, token);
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
      const data = await apiClient(`/api/instructor/results/${quizId}`, "GET", null, token);
      setResults(data.results);
      setQuizInfo(data.quiz);
    } catch (e) {
      setError(e.message);
    }
  }

  async function downloadStudentReport(studentId) {
    const data = await apiClient(`/api/report/${searchId}/${studentId}`, "GET", null, token);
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
      const data = await apiClient(`/api/report/${searchId}/${studentId}`, "GET", null, token);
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
