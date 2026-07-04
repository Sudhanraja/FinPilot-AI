// AuthBranding — shared left-hand branding panel for the auth screens.
//
// Emerald gradient panel with the FinPilot AI logo, a finance dashboard
// illustration (bars, trend line, $ badge, sparkle, pie), and the
// "Start Your Financial Journey" message. Reused by Login and Register so
// the branding side is identical. Hidden on mobile via CSS.

function AuthBranding() {
  return (
    <aside className="auth-brand">
      {/* Logo + name */}
      <div className="auth-brand-logo">
        <span className="auth-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none"
               xmlns="http://www.w3.org/2000/svg">
            <path d="M2 12l19-9-9 19-2-8-8-2z" fill="#fff" />
          </svg>
        </span>
        <span>FinPilot AI</span>
      </div>

      {/* Finance dashboard illustration */}
      <div className="auth-illustration" aria-hidden="true">
        <svg
          className="auth-float"
          viewBox="0 0 360 300"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Finance dashboard illustration"
        >
          {/* Soft concentric backdrop */}
          <circle cx="180" cy="150" r="135" fill="rgba(255,255,255,0.08)" />
          <circle cx="180" cy="150" r="100" fill="rgba(255,255,255,0.06)" />

          {/* Dashboard card */}
          <rect x="95" y="95" width="150" height="110" rx="14" fill="#fff" />
          <rect x="112" y="112" width="64" height="14" rx="7" fill="#D1FAE5" />
          <rect x="112" y="134" width="42" height="18" rx="6" fill="#10B981" />

          {/* Bar chart */}
          <rect x="114" y="176" width="14" height="16" rx="3" fill="#A7F3D0" />
          <rect x="134" y="166" width="14" height="26" rx="3" fill="#6EE7B7" />
          <rect x="154" y="154" width="14" height="38" rx="3" fill="#34D399" />
          <rect x="174" y="142" width="14" height="50" rx="3" fill="#10B981" />

          {/* Trend line */}
          <polyline points="116,170 150,150 175,158 215,128" fill="none"
                    stroke="#10B981" strokeWidth="3" strokeLinecap="round"
                    strokeLinejoin="round" />

          {/* Floating $ badge */}
          <g className="float-a">
            <circle cx="270" cy="110" r="30" fill="#fff" />
            <text x="270" y="121" textAnchor="middle" fontSize="28"
                  fontWeight="700" fill="#10B981">$</text>
          </g>

          {/* Sparkle badge */}
          <g className="float-b">
            <circle cx="120" cy="230" r="24" fill="rgba(255,255,255,0.22)" />
            <path d="M120 218l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" fill="#fff" />
          </g>

          {/* Pie chart badge */}
          <g className="float-a">
            <circle cx="260" cy="220" r="26" fill="#fff" />
            <path d="M260 220 L260 194 A26 26 0 0 1 284 230 Z" fill="#10B981" />
          </g>
        </svg>
      </div>

      {/* Headline + subtitle */}
      <h2 className="auth-brand-title">Start Your Financial Journey</h2>
      <p className="auth-brand-subtitle">
        Create your account and let AI help you build smarter financial habits.
      </p>
    </aside>
  );
}

export default AuthBranding;
