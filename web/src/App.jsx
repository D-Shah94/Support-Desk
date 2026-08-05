import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import TicketsPage from "./pages/TicketsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { fetchTicketCount, fetchCurrentUser } from "./lib/api.js";
import { getToken, getUser, setSession, clearSession } from "./lib/auth.js";
import "./App.css";

function App() {
  const [count, setCount] = useState(null);
  const [authed, setAuthed] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    fetchCurrentUser(token)
      .then(({ user }) => {
        setSession({ user, token });
        setAuthed(true);
      })
      .catch(() => {
        clearSession();
        setAuthed(false);
      })
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    if (!authed) return;
    fetchTicketCount(getToken())
      .then(({ count }) => setCount(count))
      .catch(() => {});
  }, [authed]);

  function handleLogout() {
    clearSession();
    setAuthed(false);
  }

  if (checkingSession) {
    return <p>Checking session…</p>;
  }

  return (
    <BrowserRouter>
      <main>
        <header className="app-header">
          <h1>Support Desk</h1>
          {authed && (
            <button type="button" onClick={handleLogout}>
              Log out ({getUser()?.name ?? getUser()?.email})
            </button>
          )}
        </header>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" replace />} />
          <Route path="/login" element={<LoginPage onLogin={() => setAuthed(true)} />} />
          <Route path="/register" element={<RegisterPage onRegister={() => setAuthed(true)} />} />
          <Route
            path="/tickets"
            element={
              authed ? (
                <TicketsPage onSessionExpired={handleLogout} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        </Routes>
        {authed && count != null && <footer>{count} open tickets</footer>}
      </main>
    </BrowserRouter>
  );
}

export default App;
