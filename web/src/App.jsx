import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import TicketsPage from './pages/TicketsPage.jsx'
import TicketDetailPage from './pages/TicketDetailPage.jsx'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <main>
        <h1>Support Desk</h1>
        <Routes>
          <Route path="/" element={<Navigate to="/tickets" replace />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
