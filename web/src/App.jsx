import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import TicketsPage from "./pages/TicketsPage.jsx";
import { LoginForm } from "./auth/LoginForm.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { fetchTicketCount } from "./lib/api.js";
import { useAuth } from "./auth/authContext.js";
import "./App.css";

function App() {
  const [count, setCount] = useState(null);
  const { user, token, loading, signOut } = useAuth();

  const refreshCount = useCallback(() => {
    if (!token) return;
    fetchTicketCount(token)
      .then(({ count }) => setCount(count))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  if (loading) {
    return <p>Checking session…</p>;
  }

  return (
    <BrowserRouter>
      <main>
        <header className="app-header">
          <h1>Support Desk</h1>
          {token && (
            <button type="button" onClick={signOut}>
              Log out ({user?.name ?? user?.email})
            </button>
          )}
        </header>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" replace />} />
          <Route
            path="/login"
            element={token ? <Navigate to="/tickets" replace /> : <LoginForm />}
          />
          <Route
            path="/register"
            element={token ? <Navigate to="/tickets" replace /> : <RegisterPage />}
          />
          <Route
            path="/tickets"
            element={
              token ? (
                <TicketsPage onSessionExpired={signOut} onTicketsChanged={refreshCount} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        </Routes>
        {token && count != null && <footer>{count} open tickets</footer>}
      </main>
    </BrowserRouter>
  );
}

export default App;
