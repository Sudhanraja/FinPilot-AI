// Home (Welcome) page — FinPilot AI
//
// Premium, responsive landing page: sticky navbar (with mobile menu),
// split hero, feature cards, about section, and footer. UI only — no
// backend, Axios, or auth. Sections fade in on scroll via IntersectionObserver.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/home.css";

function Home() {
  // Mobile nav open/closed state.
  const [menuOpen, setMenuOpen] = useState(false);

  // Observe each `.reveal` section and add a "visible" class when it scrolls
  // into view. Elements are queried from the DOM inside the effect (rather
  // than collected via a render-time ref), which avoids mutating refs during
  // render.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    const revealEls = document.querySelectorAll(".reveal");
    revealEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Close the mobile menu after clicking a link.
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="home">
      {/* ===================== NAVBAR ===================== */}
      <header className="nav">
        <div className="nav-inner">
          {/* Logo + app name */}
          <Link to="/" className="nav-brand" onClick={closeMenu}>
            <span className="nav-logo">💸</span>
            <span className="nav-name">
              FinPilot <span className="accent">AI</span>
            </span>
          </Link>

          {/* Center links (collapses on mobile) */}
          <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#features" onClick={closeMenu}>Features</a>
            <a href="#about" onClick={closeMenu}>About</a>
            {/* Login shown inside the menu on mobile */}
            <Link to="/login" className="nav-login mobile-only" onClick={closeMenu}>
              Login
            </Link>
          </nav>

          {/* Right: Login button (desktop) */}
          <Link to="/login" className="nav-login desktop-only">
            Login
          </Link>

          {/* Hamburger toggle (mobile) */}
          <button
            className="nav-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </header>

      {/* ===================== HERO ===================== */}
      <section className="hero" id="home">
        <div className="hero-text">
          <span className="hero-badge">🚀 AI-Powered Finance</span>
          <h1 className="hero-title">
            Take Control of Your Money with <span className="accent">AI</span>
          </h1>
          <p className="hero-subtitle">
            Track expenses, manage budgets, create financial goals, and receive
            AI-powered financial insights with FinPilot AI.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary">Get Started</Link>
            <a href="#features" className="btn btn-secondary">Learn More</a>
          </div>
        </div>

        {/* Finance illustration (inline SVG) */}
        <div className="hero-illustration">
          <svg
            className="hero-svg"
            viewBox="0 0 420 340"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Finance dashboard illustration"
          >
            {/* Soft backdrop */}
            <circle cx="210" cy="170" r="160" fill="#ECFDF5" />

            {/* Dashboard card */}
            <rect x="70" y="70" width="220" height="150" rx="18" fill="#fff"
                  stroke="#E5E7EB" strokeWidth="2" />
            <rect x="90" y="92" width="90" height="14" rx="7" fill="#D1FAE5" />
            <rect x="90" y="116" width="56" height="22" rx="6" fill="#10B981" />

            {/* Growth bar chart */}
            <rect x="92" y="186" width="20" height="20" rx="4" fill="#A7F3D0" className="bar" />
            <rect x="120" y="170" width="20" height="36" rx="4" fill="#6EE7B7" className="bar" />
            <rect x="148" y="152" width="20" height="54" rx="4" fill="#34D399" className="bar" />
            <rect x="176" y="134" width="20" height="72" rx="4" fill="#10B981" className="bar" />

            {/* Growth trend line */}
            <polyline points="94,178 130,150 162,160 206,116" fill="none"
                      stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round"
                      strokeLinejoin="round" />

            {/* Coins (savings) */}
            <g className="float-a">
              <circle cx="330" cy="100" r="34" fill="#fff" stroke="#10B981" strokeWidth="3" />
              <text x="330" y="112" textAnchor="middle" fontSize="30" fontWeight="700"
                    fill="#10B981">$</text>
            </g>

            {/* AI spark badge */}
            <g className="float-b">
              <circle cx="96" cy="278" r="28" fill="#1E3A8A" />
              <path d="M96 264l4 9 9 4-9 4-4 9-4-9-9-4 9-4 4-9z" fill="#fff" />
            </g>

            {/* Wallet */}
            <g className="float-a">
              <rect x="300" y="240" width="74" height="50" rx="10" fill="#fff"
                    stroke="#1E3A8A" strokeWidth="2" />
              <circle cx="356" cy="265" r="6" fill="#10B981" />
            </g>
          </svg>
        </div>
      </section>

      {/* ===================== FEATURES ===================== */}
      <section className="features reveal" id="features">
        <div className="section-head">
          <span className="section-badge">Features</span>
          <h2 className="section-title">Everything you need to grow your money</h2>
          <p className="section-subtitle">
            Smart tools powered by AI to help you spend, save, and plan better.
          </p>
        </div>

        <div className="feature-grid">
          {/* Card 1 */}
          <article className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Smart Expense Tracking</h3>
            <p>
              Automatically categorize and monitor every transaction in real
              time, so you always know where your money goes.
            </p>
          </article>

          {/* Card 2 */}
          <article className="feature-card">
            <div className="feature-icon">🤖</div>
            <h3>AI Financial Insights</h3>
            <p>
              Get personalized, AI-driven advice that spots saving opportunities
              and warns you before you overspend.
            </p>
          </article>

          {/* Card 3 */}
          <article className="feature-card">
            <div className="feature-icon">🎯</div>
            <h3>Goal Based Savings</h3>
            <p>
              Set targets for what matters and watch your progress with smart,
              motivating milestones along the way.
            </p>
          </article>
        </div>
      </section>

      {/* ===================== ABOUT ===================== */}
      <section className="about reveal" id="about">
        <div className="about-content">
          <span className="section-badge">About</span>
          <h2 className="section-title">Your AI co-pilot for smarter money</h2>
          <p>
            FinPilot AI is a personal finance advisor that puts you firmly in the
            pilot's seat of your money. It brings your income, expenses, budgets,
            and goals together in one clean dashboard.
          </p>
          <p>
            By learning from your spending patterns, FinPilot AI delivers
            proactive, easy-to-understand insights — helping you cut waste, build
            savings, and reach your financial goals faster, with confidence.
          </p>
        </div>
      </section>

      {/* ===================== FOOTER ===================== */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="nav-logo">💸</span>
            <span className="nav-name">
              FinPilot <span className="accent">AI</span>
            </span>
          </div>

          <nav className="footer-links">
            <a href="#about">Privacy Policy</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
        <p className="footer-copy">
          © 2026 FinPilot AI. All Rights Reserved.
        </p>
      </footer>
    </div>
  );
}

export default Home;
