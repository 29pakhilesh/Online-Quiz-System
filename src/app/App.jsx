import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AUTH_STORAGE_KEY, THEME_STORAGE_KEY } from "../constants/storage.constants.js";
import { AnimatedThemeToggler } from "../components/common/AnimatedThemeToggler.jsx";
import { ProtectedRoute } from "../components/auth/ProtectedRoute.jsx";
import { AuthScreen } from "../pages/auth/AuthScreen.jsx";
import { AdminDashboard } from "../pages/admin/AdminDashboard.jsx";
import { InstructorDashboard } from "../pages/instructor/InstructorDashboard.jsx";
import { StudentDashboard } from "../pages/student/StudentDashboard.jsx";
import { AttemptQuiz } from "../pages/student/AttemptQuiz.jsx";
import { StudentResultPage } from "../pages/student/StudentResultPage.jsx";
import "../App.css";
export default function App() {
  const [auth, setAuth] = useState(() => {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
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
            <ProtectedRoute auth={auth} role="admin">
              <AdminDashboard auth={auth} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor"
          element={
            <ProtectedRoute auth={auth} role="instructor">
              <InstructorDashboard auth={auth} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student"
          element={
            <ProtectedRoute auth={auth} role="student">
              <StudentDashboard auth={auth} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/attempt/:quizId"
          element={
            <ProtectedRoute auth={auth} role="student">
              <AttemptQuiz auth={auth} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/result/:quizId"
          element={
            <ProtectedRoute auth={auth} role="student">
              <StudentResultPage auth={auth} />
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}
