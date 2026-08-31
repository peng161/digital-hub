<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Plan Annual Business Plan headcount and appointment-mix scenarios for Digital Hub.">
  <title>Headcount Planner | Digital Hub</title>
  <script>
    try { const saved = localStorage.getItem("digital-hub-theme"); const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; document.documentElement.dataset.theme = saved === "dark" || saved === "light" ? saved : device; } catch (_) { document.documentElement.dataset.theme = "light"; }
  </script>
  <link rel="stylesheet" href="assets/styles.css?v=20260830-3">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <header class="hub-bar">
    <a id="hub-home" class="hub-brand" href="../../index.aspx"><img src="../../assets/mascots/digital-hub-monkey-icon.png" alt=""><span><strong>Digital Hub</strong><small>Your guide to getting things done</small></span></a>
    <nav aria-label="Breadcrumb"><a id="tools-home" href="../../index.aspx">Tools &amp; systems</a><span>/</span><strong>Headcount Planner</strong></nav>
    <button id="theme-toggle" class="theme-toggle" type="button" role="switch" aria-checked="false" aria-label="Use dark theme">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      <strong id="theme-label">Light theme</strong><span class="switch" aria-hidden="true"><i></i></span>
    </button>
  </header>

  <main id="main-content">
    <section class="hero">
      <div>
        <p class="eyebrow">Administrator workspace</p>
        <h1>Annual Business Plan<br>Headcount Planner</h1>
        <p>Test whether approved headcount can support projected demand, distinguish vacancies from new posts, and build the proposed ABP appointment mix.</p>
      </div>
      <div class="hero-controls">
        <label><span>Planning year</span><input id="planning-year" type="text" value="FY2027" maxlength="20"></label>
        <label><span>Scenario name</span><input id="scenario-name" type="text" value="Base plan" maxlength="50"></label>
        <div><button id="clear-plan" class="button secondary" type="button">Clear imported data</button><button id="export-scenario" class="button primary" type="button">Export plan</button></div>
        <small id="save-status" role="status" aria-live="polite">Nothing is stored. Import the two source files each time you open the planner.</small>
      </div>
    </section>

    <nav class="section-nav" aria-label="Planner sections">
      <a href="#decision-summary">Decision summary</a><a href="#current-workforce">Current workforce</a><a href="#workforce-plan">Demand &amp; capacity</a><a href="#appointment-plan">ABP appointment mix</a><a href="#assumptions">Assumptions</a>
    </nav>

    <section id="decision-summary" class="page-section summary-section">
      <div class="section-heading"><div><p class="eyebrow">Decision summary</p><h2>What does the plan suggest?</h2><p>Vacancy filling and additional establishment are shown separately so the request is clear.</p></div><span id="overall-status" class="status-badge">Reviewing plan</span></div>
      <div class="kpi-grid">
        <article><span class="icon blue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7l8-4 8 4v7M8 11V5h8v6M9 21v-4h6v4"/></svg></span><small>Approved establishment</small><strong id="kpi-establishment">0</strong><p>Current approved posts</p></article>
        <article><span class="icon teal"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 21c.5-4 2.5-6 6-6s5.5 2 6 6M17 9h4M19 7v4"/></svg></span><small>Projected filled HC</small><strong id="kpi-projected">0</strong><p>After confirmed joins and exits</p></article>
        <article><span class="icon violet"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V9M10 19V5M16 19v-8M22 19H2M15 7l3-3 3 3M18 4v7"/></svg></span><small>Required capacity</small><strong id="kpi-required">0</strong><p>Demand adjusted for utilisation</p></article>
        <article class="attention"><span class="icon amber"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M7 8l5-5 5 5M5 21h14"/></svg></span><small>Additional posts to consider</small><strong id="kpi-request">0</strong><p>Above current establishment</p></article>
      </div>
      <div class="decision-grid">
        <article class="decision-card"><div><span class="decision-number" id="decision-vacancies">0</span><div><small>Existing posts</small><h3>Vacancies to fill</h3></div></div><p id="decision-vacancies-copy">Add workforce rows to calculate.</p></article>
        <article class="decision-card"><div><span class="decision-number" id="decision-new-posts">0</span><div><small>Establishment growth</small><h3>New posts to consider</h3></div></div><p id="decision-new-posts-copy">Add workforce rows to calculate.</p></article>
        <article class="decision-card"><div><span class="decision-number" id="decision-tier-reviews">0</span><div><small>Appointment mix</small><h3>Possible tier conversions</h3></div></div><p id="decision-tier-copy">Change the proposed ABP mix to show tier conversions.</p></article>
      </div>
      <div class="driver-panel"><div class="panel-heading"><div><h3>Where is the pressure?</h3><p>Required capacity compared with approved establishment.</p></div><span>Gap by team</span></div><div id="pressure-chart" class="pressure-chart"></div></div>
    </section>

    <section id="current-workforce" class="page-section">
      <div class="section-heading"><div><p class="eyebrow">Current workforce source</p><h2>Start from who is in the organisation today.</h2><p>Import the current staff Excel extract. Named staff are grouped using <strong>Appointment (Appt)</strong>, with <strong>Appointment Job (Appt)</strong> used as a fallback, then applied to Filled HC in the ABP appointment table.</p></div><label class="file-button">Import current staff Excel<input id="staff-import" type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"></label></div>
      <div class="staff-source-note"><strong>Expected columns</strong><span>Org Unit (Org Code), Position - Key, Position, Job - Key, Job, Manpower Indicator, Name, Employee Group, Appointment (Appt), Appointment Job (Appt), REMARKS</span></div>
      <div class="mix-summary staff-summary">
        <article><small>Rows read</small><strong id="staff-rows">0</strong></article>
        <article><small>Named staff counted</small><strong id="staff-named">0</strong></article>
        <article><small>Organisation units</small><strong id="staff-orgs">0</strong></article>
        <article><small>Appointments to review</small><strong id="staff-unmatched">0</strong></article>
      </div>
      <div id="staff-import-status" class="reconciliation-banner neutral">No current workforce file imported. The sample Filled HC figures remain in use.</div>
      <div class="staff-analysis-grid"><article><h3>Staff by ABP appointment row</h3><div id="staff-appt-breakdown" class="staff-breakdown"><small>Import the workforce file to populate this view.</small></div></article><article><h3>Items to review</h3><div id="staff-review-list" class="staff-breakdown"><small>Unmatched appointments and blank names will appear here.</small></div></article></div>
      <p class="table-note"><strong>Local processing:</strong> the imported workforce file and staff names are not uploaded or saved by this tool. Only the resulting Filled HC counts are retained if you save the scenario.</p>
    </section>

    <section id="workforce-plan" class="page-section">
      <div class="section-heading"><div><p class="eyebrow">Demand &amp; capacity</p><h2>Build the workforce case team by team.</h2><p>Enter FTE demand rather than a desired headcount. The planner converts demand into required capacity using the target utilisation assumption.</p></div><div class="heading-actions"><label class="file-button">Import CSV<input id="csv-import" type="file" accept=".csv,text/csv"></label><button id="add-row" class="button secondary" type="button">Add team</button></div></div>
      <div class="table-shell"><table class="demand-table"><thead><tr><th>Team / function</th><th title="Current approved establishment">Approved posts</th><th>Filled HC</th><th>Confirmed joins</th><th>Expected exits</th><th>BAU demand</th><th>Committed growth</th><th>Probable growth</th><th>Target utilisation</th><th>Required HC</th><th>Gap</th><th></th></tr></thead><tbody id="workforce-body"></tbody></table></div>
      <p class="table-note"><strong>How it counts:</strong> probable growth is discounted by the probability assumption. Required HC is rounded up after dividing total effective demand by target utilisation.</p>
    </section>

    <section id="appointment-plan" class="page-section">
      <div class="section-heading"><div><p class="eyebrow">ABP appointment mix</p><h2>Start with the approved HC limits by appointment.</h2><p>Import the ABP establishment Excel first. It supplies the appointment categories and current HC limit. The warm-bodies file supplies Filled HC separately.</p></div><div class="heading-actions"><label class="file-button">Import ABP HC limits Excel<input id="appointment-import" type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"></label></div></div>
      <div id="limit-import-status" class="reconciliation-banner neutral">No ABP HC-limit file imported. Current approved and proposed figures start at zero.</div>
      <div class="mix-summary" aria-live="polite">
        <article><small>Current approved posts</small><strong id="mix-current">0</strong></article>
        <article><small>Proposed ABP posts</small><strong id="mix-proposed">0</strong></article>
        <article><small>Net HC change</small><strong id="mix-net">0</strong></article>
        <article><small>Possible tier conversions</small><strong id="mix-conversions">0</strong></article>
      </div>
      <div id="mix-reconciliation" class="reconciliation-banner">Enter the proposed appointment mix to reconcile it with required capacity.</div>
      <div class="table-shell"><table class="appointment-table"><thead><tr><th>ABP appointment row</th><th>Current approved</th><th>Filled HC</th><th>Proposed ABP</th><th>Change</th><th>Vacancies after proposal</th><th>Planning rationale</th></tr></thead><tbody id="appointment-body"></tbody></table></div>
      <div class="movement-grid"><article><h3>Rows reducing</h3><p>Potential source posts for a tier or appointment-mix conversion.</p><div id="mix-decreases"></div></article><article><h3>Rows increasing</h3><p>Growth and destination rows that require justification.</p><div id="mix-increases"></div></article></div>
      <div class="tier-guidance"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/></svg><div><strong>Example: upgrading one PE post to PE() should be entered as PE −1 and PE() +1.</strong><p>The net HC change is zero. Explain the sustained change in role scope, accountability and demand, then apply the approved HR and establishment criteria before making a formal proposal.</p></div></div>
    </section>

    <section id="assumptions" class="page-section assumptions-section">
      <div class="section-heading"><div><p class="eyebrow">Assumptions</p><h2>Make the model explainable.</h2><p>These values affect every row. Adjust them to match the planning guidance agreed for the exercise.</p></div></div>
      <div class="assumption-grid compact">
        <label><span>Probability applied to probable growth</span><div><input id="probable-weight" type="range" min="0" max="100" step="5" value="50"><output id="probable-weight-output">50%</output></div><small>Committed work counts fully. Probable work is weighted.</small></label>
        <div class="assumption-card"><span>Capacity rounding</span><strong>Round up to a whole post</strong><small>Required HC is calculated after demand is divided by target utilisation.</small></div>
        <div class="assumption-card"><span>Tier and appointment changes</span><strong>Redistribute, then justify</strong><small>A post moved between appointment rows is kept separate from net HC growth.</small></div>
      </div>
      <div class="method-note"><strong>Planning sequence</strong><span>1. Forecast demand by team. 2. Determine required total HC. 3. Fill approved vacancies. 4. Allocate any additional posts. 5. Propose appointment or tier conversions separately.</span></div>
    </section>
  </main>

  <footer><div><strong>Digital Hub</strong><p>Annual Business Plan decision support for authorised administrators.</p></div><small>All calculations run locally in this browser. Validate proposals against approved manpower, HR and finance guidance.</small></footer>
  <script src="assets/app.js?v=20260830-4"></script>
</body>
</html>
