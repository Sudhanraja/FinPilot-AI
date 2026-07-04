// App root — application routing configuration (React Router DOM v7).
//
// Public routes (/login, /register) render standalone. Protected routes are
// wrapped with ProtectedRoute and rendered inside the shared Layout. An
// unmatched wildcard route falls back to the NotFound page.

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Layout + route guard
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

// Public pages
import Login from "./pages/Login";
import Register from "./pages/Register";

// Protected pages
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Income from "./pages/Income";
import Expense from "./pages/Expense";
import Budget from "./pages/Budget";
import Goals from "./pages/Goals";
import AIChat from "./pages/AIChat";
import Profile from "./pages/Profile";

// Fallback page
import NotFound from "./pages/NotFound";

// Helper: wrap a page in ProtectedRoute + Layout so every protected page
// shares the same guard and shell. Keeps the route table below clean.
function Protected({ children }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Root redirects straight to the login page. */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected routes (guarded + inside Layout) */}
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/analytics" element={<Protected><Analytics /></Protected>} />
        <Route path="/income" element={<Protected><Income /></Protected>} />
        <Route path="/expense" element={<Protected><Expense /></Protected>} />
        <Route path="/budget" element={<Protected><Budget /></Protected>} />
        <Route path="/goals" element={<Protected><Goals /></Protected>} />
        <Route path="/ai-chat" element={<Protected><AIChat /></Protected>} />
        <Route path="/profile" element={<Protected><Profile /></Protected>} />

        {/* Wildcard fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
