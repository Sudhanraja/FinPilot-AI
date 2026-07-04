// PageHeader — the shared heading block for every authenticated page.
//
// Gives all screens (Dashboard, Analytics, Budget, Income, Expense, Goals,
// Profile) an identical title/subtitle treatment and spacing, so headers
// line up consistently under the top bar. An optional `right` slot holds
// per-page extras like a running total.
//
// Usage:
//   <PageHeader title="Analytics" subtitle="Visual insights into your trends." />
//   <PageHeader title="Income" subtitle="…" right={<TotalBadge …/>} />

function PageHeader({ title, subtitle, right }) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {right && <div className="page-header-right">{right}</div>}
    </header>
  );
}

export default PageHeader;
