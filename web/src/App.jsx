<<<<<<< HEAD
import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import TicketsPage from './pages/TicketsPage.jsx'
import './App.css'

function App() {
=======
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import TicketsPage from "./pages/TicketsPage.jsx";
import { fetchOpenTicketCount } from "./lib/api.js";
import "./App.css";

function App() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    fetchOpenTicketCount()
      .then(({ count }) => setCount(count))
      .catch(() => {});
  }, []);

>>>>>>> 0bd2f0a (Provided clarity on ticket counter for open tickets specifically)
  return (
    <BrowserRouter>
      <main>
        <h1>Support Desk</h1>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" replace />} />
          <Route path="/tickets" element={<TicketsPage />} />
        </Routes>
<<<<<<< HEAD
=======
        {count != null && <footer>{count} open tickets</footer>}
>>>>>>> 0bd2f0a (Provided clarity on ticket counter for open tickets specifically)
      </main>
    </BrowserRouter>
  );
}

export default App;
