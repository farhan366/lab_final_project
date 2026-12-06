import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import AuthPage from './pages/AuthPage.jsx'; // Member 1
import ProfilePage from './pages/ProfilePage.jsx'; // Member 1
import ExpensesPage from './pages/ExpensesPage.jsx'; // Member 2
import SummaryPage from './pages/SummaryPage.jsx'; // Member 3

export default function App() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl p-4">
        <Routes>
          <Route path="/" element={<Navigate to="/expenses" replace />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/summary" element={<SummaryPage />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
