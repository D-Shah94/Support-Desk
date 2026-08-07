import { useCallback, useEffect, useState } from "react";
import TicketsPage from "./pages/TicketsPage.jsx";
import { LoginForm } from "./auth/LoginForm.jsx";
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

  // This three-way check is a UX convenience, not a security boundary - it only
  // controls what renders in the browser. It has no bearing on whether the API
  // will actually return data; that's enforced entirely server-side by
  // requireAuth and per-user scoped queries, regardless of what's on screen here.
  if (loading) {
    return <p role="status">Loading…</p>;
  }

  if (!user) {
    return <LoginForm />;
  }

  return (
    <main>
      <header className="app-header">
        <h1>Support Desk</h1>
        <button type="button" onClick={signOut}>
          Log out ({user?.name ?? user?.email})
        </button>
        {user?.last_login_at && (
          <p className="last-login">Last login: {new Date(user.last_login_at).toLocaleString()}</p>
        )}
      </header>
      <TicketsPage onSessionExpired={signOut} onTicketsChanged={refreshCount} />
      {count != null && <footer>{count} open tickets</footer>}
    </main>
  );
}

export default App;
