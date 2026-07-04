// Layout — the authenticated app shell (sidebar + top navbar).
//
// Wraps every protected page so the app has a consistent dashboard feel.
// The sidebar links to each feature; the navbar greets the user and holds
// a logout button. On mobile the sidebar collapses behind a hamburger.

import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import "../styles/layout.css";

// Sidebar navigation items (path + label + emoji icon).
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/analytics", label: "Analytics", icon: "analytics" },
  { to: "/income", label: "Income", icon: "income" },
  { to: "/expense", label: "Expense", icon: "expense" },
  { to: "/budget", label: "Budget", icon: "budget" },
  { to: "/goals", label: "Goals", icon: "goals" },
  { to: "/ai-chat", label: "AI Advisor", icon: "ai" },
];

// Monochrome line icons that inherit the link's text color (currentColor),
// so they match the theme — white on the active item, muted grey otherwise.
function NavIcon({ name }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (name) {
    case "dashboard":
      return <svg {...common}><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>;
    case "analytics":
      return <svg {...common}><path d="M3 3v18h18" /><path d="M7 14l3-3 3 3 5-6" /></svg>;
    case "income":
      return <svg {...common}><path d="M12 1v22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>;
    case "expense":
      return <svg {...common}><path d="M6 2h9l3 3v17l-3-2-3 2-3-2-3 2V2z" /><path d="M9 7h6M9 11h6M9 15h4" /></svg>;
    case "budget":
      return <svg {...common}><path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" /><rect x="12" y="8" width="3" height="10" /><rect x="17" y="4" width="3" height="14" /></svg>;
    case "goals":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg>;
    case "ai":
      return <svg {...common}><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M12 8V4M9 4h6" /><circle cx="9" cy="14" r="1" /><circle cx="15" cy="14" r="1" /></svg>;
    case "profile":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></svg>;
    default:
      return null;
  }
}

function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Mobile sidebar open/closed.
  const [open, setOpen] = useState(false);

  // Clear the session and return to login.
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="layout">
      {/* Mobile overlay — tap to close the sidebar. */}
      <div
        className={`layout-overlay ${open ? "show" : ""}`}
        onClick={() => setOpen(false)}
      />

      {/* ===================== SIDEBAR ===================== */}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          {/* Paper-plane logo mark (matches the auth pages). */}
          <span className="sidebar-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none"
                 xmlns="http://www.w3.org/2000/svg">
              <path d="M2 12l19-9-9 19-2-8-8-2z" fill="#10B981" />
            </svg>
          </span>
          <span>FinPilot <span className="accent">AI</span></span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              <span className="sidebar-ico"><NavIcon name={item.icon} /></span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={handleLogout}>
          <span className="sidebar-ico">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                 strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" /><path d="M21 12H9" />
            </svg>
          </span>
          Logout
        </button>

        {/* Copyright notice — shown on every authenticated page. */}
        <p className="sidebar-copyright">© 2026 Sudhanraja S</p>
      </aside>

      {/* ===================== MAIN AREA ===================== */}
      <div className="layout-main">
        {/* Top navbar */}
        <header className="topbar">
          <button
            className="topbar-toggle"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>

          {/* Greeting + avatar — click to open the Profile page. */}
          <button
            className="topbar-user"
            onClick={() => navigate("/profile")}
            aria-label="Open profile"
          >
            <span className="topbar-hi">Hi, {user?.fullName || "there"}</span>
            <span className="topbar-avatar">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="Profile" />
              ) : (
                (user?.fullName || "U").charAt(0).toUpperCase()
              )}
            </span>
          </button>
        </header>

        {/* Page content renders here */}
        <main className="layout-content">{children}</main>
      </div>
    </div>
  );
}

export default Layout;
