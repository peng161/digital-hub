<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Plan SEM actions and forecast training budgets from two local CSV files.">
  <title>SEM &amp; Training Planning Workspace</title>
  <script>
    // Apply the saved theme before CSS renders to avoid a light-theme flash.
    try { const saved = localStorage.getItem("digital-hub-theme") || localStorage.getItem("sem-theme"); const device = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; document.documentElement.dataset.theme = saved === "dark" || saved === "light" ? saved : device; } catch (_) { document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
  </script>
  <link rel="preload" href="assets/css/styles.min.css?v=20260817-2" as="style">
  <link rel="stylesheet" href="assets/css/styles.min.css?v=20260817-2">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <div class="hub-context-bar">
    <a class="hub-context-brand" href="../../index.aspx" aria-label="Return to Digital Hub home">
      <span class="hub-brand-monkey" aria-hidden="true"><img src="../../assets/mascots/digital-hub-monkey-icon.png" alt=""></span>
      <span class="hub-brand-copy"><strong>Digital Hub</strong><small>Your guide to getting things done</small></span>
    </a>
    <nav aria-label="Breadcrumb"><a href="../../index.aspx">Home</a><span>/</span><a href="../../index.aspx">Tools &amp; systems</a><span>/</span><strong>Training Planner</strong></nav>
    <button id="theme-toggle" class="theme-toggle header-theme-toggle" type="button" role="switch" aria-checked="false" aria-label="Use dark theme">
      <svg class="sidebar-icon theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></svg>
      <svg class="sidebar-icon theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
      <span><strong id="theme-toggle-label">Light theme</strong></span>
      <span class="theme-switch" aria-hidden="true"><span></span></span>
    </button>
    <a class="hub-context-help" href="../../index.aspx">Hub home</a>
  </div>

  <header class="app-header">
    <div class="header-inner">
      <a class="brand" href="index.aspx" aria-label="SEM and Training Planning Workspace home">
        <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m3 10 9-5 9 5-9 5-9-5Z"/><path d="M7 12.5V17c3 2.4 7 2.4 10 0v-4.5M21 10v6"/></svg></span>
        <span>
          <span class="brand-eyebrow">Administrator workspace</span>
          <span class="brand-name">Training Planner</span>
        </span>
      </a>
      <button id="sidebar-toggle" class="sidebar-toggle" type="button" aria-expanded="false" aria-controls="primary-sidebar-nav" aria-label="Open navigation menu"><span class="menu-lines" aria-hidden="true"></span></button>
      <nav id="primary-sidebar-nav" class="sidebar-nav" aria-label="Primary navigation">
        <span class="sidebar-label sidebar-label-primary">Workspaces</span>
        <button id="budget-tab" class="sidebar-link" type="button" aria-controls="budget-view" aria-selected="false"><svg class="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2M15 7l3-3 3 3M18 4v6"/></svg>Training budget forecast</button>
        <div id="budget-subnav" class="sidebar-subnav" aria-label="Training Budget Forecast sections" hidden>
          <span class="sidebar-label">Within training budget</span>
          <a class="sidebar-sublink" href="#training-utilisation">Training utilisation &amp; reports</a>
          <a class="sidebar-sublink" href="#budget-detail-panel">Course planning detail</a>
        </div>
        <button id="sem-tab" class="sidebar-link is-active" type="button" aria-controls="sem-view" aria-selected="true"><svg class="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M21 12h-3M12 21v-3M3 12h3"/></svg>SEM-P progress</button>
        <div id="sem-subnav" class="sidebar-subnav" aria-label="SEM Focus sections">
          <span class="sidebar-label">Within SEM-P progress</span>
          <a class="sidebar-sublink" href="#semp-dashboard">Progress dashboard</a>
          <a class="sidebar-sublink" href="#semp-course-chart">Outstanding courses</a>
          <a class="sidebar-sublink" href="#semp-action-body">Staff action list</a>
        </div>
      </nav>
      <div class="sidebar-footer">
        <div><svg class="sidebar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span><small>Last updated</small><strong id="sidebar-last-updated">Not loaded</strong></span></div>
        <div><span class="profile-avatar" aria-hidden="true">A</span><span><strong>SEM Administrator</strong><small>Internal user</small></span></div>
      </div>
      <span class="environment-badge">Internal application</span>
    </div>
  </header>

  <main id="main-content" class="page-shell">
    <section class="intro" aria-labelledby="page-title">
      <div>
        <p class="eyebrow">Workforce learning administration</p>
        <h1 id="page-title">Help staff reach SEM-P</h1>
        <p id="page-intro-copy" class="intro-copy">See who needs help, how far they have to go and the clearest next action for each person.</p>
      </div>
      <div class="sem-header-controls">
        <label><span>Programme Centre</span><select id="sem-programme-centre"><option value="ALL">All Programme Centres</option></select></label>
        <label><span>Financial year</span><select id="sem-financial-year"><option value="ALL">All financial years</option></select></label>
        <a class="button button-secondary" href="#upload-title">?&nbsp; View guidance</a>
      </div>
    </section>

    <div id="sem-view">

    <ol class="progress" aria-label="Application workflow">
      <li id="workflow-upload" class="progress-item is-active" aria-current="step">
        <span class="progress-number">1</span>
        <span><strong>Upload</strong><small>Select two CSVs</small></span>
      </li>
      <li id="workflow-validate" class="progress-item">
        <span class="progress-number">2</span>
        <span><strong>Validate</strong><small>Check records</small></span>
      </li>
      <li id="workflow-review" class="progress-item">
        <span class="progress-number">3</span>
        <span><strong>Review</strong><small>Search and sort</small></span>
      </li>
      <li id="workflow-recommend" class="progress-item">
        <span class="progress-number">4</span>
        <span><strong>Recommend</strong><small>Prioritise actions</small></span>
      </li>
    </ol>

    <section class="workspace-grid">
      <article class="card upload-card" aria-labelledby="upload-title">
        <div class="card-heading">
          <div>
            <p class="section-label">Data input</p>
            <h2 id="upload-title">Upload programme data</h2>
          </div>
          <span class="file-type-badge">2 CSV files</span>
        </div>

        <div class="upload-loading" id="upload-loading" role="status" aria-live="polite" hidden>
          <div class="loading-monkey-stage" aria-hidden="true"><img class="loading-monkey" src="../../assets/mascots/sem-progress-monkey.svg" alt=""></div>
          <h3 id="loading-title">Opening your training files...</h3>
          <p id="loading-message">Large Staff and Course files can take a little longer. Everything stays in this browser.</p>
          <div class="loading-progress" aria-hidden="true"></div>
          <div class="loading-dots" aria-hidden="true"><i></i><i></i><i></i></div>
        </div>

        <div class="drop-zone" id="drop-zone">
          <div id="upload-empty-content" class="upload-empty-content">
            <div class="upload-illustration" aria-hidden="true">
              <span class="file-sheet"></span>
              <span class="upload-arrow"></span>
            </div>
            <h3>Choose both CSV files</h3>
            <p>Select or drag Staff.csv and Course.csv together.</p>
            <label class="button button-primary" for="file-input">Choose CSV files</label>
            <p id="file-guidance" class="file-guidance">Staff.csv max 10 MB / Course.csv max 20 MB / CSV only</p>
          </div>
          <div id="upload-loaded-content" class="upload-loaded-content" hidden>
            <div class="uploaded-file-grid">
              <div class="uploaded-file-card"><span class="csv-file-icon" aria-hidden="true">CSV</span><div><strong>Staff.csv</strong><small id="upload-staff-count">0 records</small></div><span class="file-success" aria-label="Uploaded successfully"></span></div>
              <div class="uploaded-file-card"><span class="csv-file-icon" aria-hidden="true">CSV</span><div><strong>Course.csv</strong><small id="upload-course-count">0 records</small></div><span class="file-success" aria-label="Uploaded successfully"></span></div>
            </div>
            <label class="button button-secondary" for="file-input">Replace files</label>
            <p class="file-guidance">Staff.csv max 10 MB / Course.csv max 20 MB / CSV only</p>
          </div>
          <input id="file-input" class="visually-hidden" type="file" accept=".csv,text/csv" multiple aria-describedby="file-guidance upload-status">
          <p id="upload-status" class="upload-status" role="status" aria-live="polite">Ready for Staff.csv and Course.csv.</p>
        </div>

        <div id="file-summary" class="file-summary technical-summary" hidden>
          <div><span>Files</span><strong id="summary-file-name">-</strong></div>
          <div><span>Datasets</span><strong id="summary-sheet-name">-</strong></div>
          <div><span>Detected rows</span><strong id="summary-row-count">0</strong></div>
          <button id="clear-file" class="button button-secondary" type="button">Remove file</button>
        </div>
      </article>

      <aside class="summary-column" aria-label="Upload summary">
        <section class="card upload-summary-card" aria-labelledby="guidance-title">
          <div class="summary-panel-heading"><div><h2 id="guidance-title">Upload summary</h2><small id="upload-last-updated">No files uploaded</small></div><span id="data-ready-badge" class="data-ready-badge">Waiting</span></div>
          <div class="summary-metrics">
            <div><span class="metric-icon blue" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></span><strong id="summary-staff-records">0</strong><small>Staff records</small></div>
            <div><span class="metric-icon indigo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg></span><strong id="summary-course-records">0</strong><small>Course records</small></div>
            <div><span class="metric-icon violet" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 11l2 2 4-5"/></svg></span><strong id="summary-eligible-count">0</strong><small>SEM eligible staff</small></div>
            <div><span class="metric-icon teal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg></span><strong id="summary-team-count">0</strong><small>Teams</small></div>
            <div><span class="metric-icon purple" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m2 10 10-5 10 5-10 5L2 10ZM6 12.5V17c3 2.5 9 2.5 12 0v-4.5M22 10v6"/></svg></span><strong id="summary-title-count">0</strong><small>Course titles</small></div>
            <div><span class="metric-icon green" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z M14 2v6h6M8 13h8M8 17h8"/></svg></span><strong id="summary-total-rows">0</strong><small>Total rows</small></div>
          </div>
          <div class="summary-validation">
            <div class="summary-validation-heading"><strong>Validation status</strong><a href="#validation-summary">View details</a></div>
            <div><span class="validation-dot pass" aria-hidden="true"></span><span>Required columns</span><strong id="summary-required-columns">Waiting</strong></div>
            <div><span class="validation-dot pass" aria-hidden="true"></span><span>Duplicate records</span><strong id="summary-duplicates">0</strong></div>
            <div><span class="validation-dot warning" aria-hidden="true"></span><span>Missing values</span><strong id="summary-missing-values">0 rows</strong></div>
            <div><span class="validation-dot info" aria-hidden="true"></span><span>Data warnings</span><strong id="summary-warning-count">0</strong></div>
          </div>
        </section>
      </aside>
    </section>

    <section id="semp-dashboard" class="semp-dashboard" hidden aria-labelledby="semp-dashboard-title">
      <div class="semp-dashboard-heading">
        <div><p class="section-label">SEM Action Dashboard</p><h2 id="semp-dashboard-title">What will help staff progress?</h2><p>Based on confirmed credits and required track courses in the uploaded files.</p></div>
        <span class="semp-target-badge">SEM-P target / 80 credits</span>
      </div>
      <div class="semp-kpis" aria-label="SEM-P summary">
        <article><small>Working towards SEM-T</small><strong id="semp-eligible">0</strong><span>not yet SEM-T</span></article>
        <article class="attention"><small>Working towards SEM-P</small><strong id="semp-action">0</strong><span>SEM-T already achieved</span></article>
        <article class="success"><small>SEM-P achieved</small><strong id="semp-achieved">0</strong><span>80 credits reached</span></article>
        <article><small>Outstanding courses</small><strong id="semp-missing">0</strong><span>required courses not confirmed complete</span></article>
      </div>
      <div class="semp-section-heading"><h3>SEM Timeline Health</h3><p>How staff are tracking against their current SEM milestone.</p></div>
      <div class="semp-chart-grid">
        <article class="semp-chart-card"><div class="semp-card-heading"><div><h3>SEM-T</h3><p>Staff who have not achieved SEM-T / 36 months standard or 20 months TGP</p></div></div><div class="semp-health-layout"><div id="semt-health-donut" class="semp-donut" role="img" aria-label="SEM-T timeline health distribution"><span><strong id="semt-health-total">0</strong><small>staff</small></span></div><div><div id="semt-stage-chart" class="semp-health-legend"></div><p id="semt-health-summary" class="semp-health-summary"></p></div></div></article>
        <article class="semp-chart-card"><div class="semp-card-heading"><div><h3>SEM-P</h3><p>Staff who achieved SEM-T but not SEM-P / 60 months from join date</p></div></div><div class="semp-health-layout"><div id="semp-health-donut" class="semp-donut" role="img" aria-label="SEM-P timeline health distribution"><span><strong id="semp-health-total">0</strong><small>staff</small></span></div><div><div id="semp-stage-chart" class="semp-health-legend"></div><p id="semp-health-summary" class="semp-health-summary"></p></div></div></article>
        <article class="semp-chart-card wide"><div class="semp-card-heading"><div><h3>Outstanding courses by track</h3><p>Required courses not yet confirmed as completed</p></div></div><div id="semp-course-chart" class="course-gap-grid"></div></article>
      </div>
      <div id="course-actions-slot"></div>
      <article class="semp-action-card"><div class="semp-card-heading"><div><h3>Who should we help first?</h3><p>Overdue and due-soon cases appear first, separated by the milestone staff are working towards.</p></div><button id="semp-view-details" class="button button-secondary" type="button">View all staff details</button></div><div class="semp-action-lanes"><section><div class="action-lane-heading"><span>SEM-T</span><strong id="semt-action-count">0 staff</strong></div><div id="semt-action-list" class="semp-action-list"></div></section><section><div class="action-lane-heading"><span>SEM-P</span><strong id="semp-action-count">0 staff</strong></div><div id="semp-action-list" class="semp-action-list"></div></section></div><p id="semp-action-empty" class="no-results" hidden>Everyone in this view has reached SEM-P.</p></article>
    </section>

    <section id="recommendation-workspace" class="recommendation-workspace legacy-recommendations" hidden aria-labelledby="recommendation-workspace-title">
      <div class="recommendation-header">
        <div>
          <p class="section-label">Recommend</p>
          <h2 id="recommendation-workspace-title">Recommendation Summary</h2>
          <p id="recommendation-workspace-description">Review management priorities, then drill down to the supporting staff recommendations.</p>
        </div>
        <div class="recommendation-header-meta">
          <span id="recommendation-context">All programme centres / All financial years</span>
          <span id="recommendation-calculated">Not calculated</span>
          <button id="refresh-recommendations" class="button button-secondary" type="button">Refresh</button>
          <button id="export-active-recommendations" class="button button-secondary" type="button">Export view</button>
          <button id="recommendation-workspace-toggle" class="icon-toggle" type="button" aria-expanded="true" aria-controls="recommendation-workspace-content" aria-label="Hide recommendation workspace" title="Hide recommendation workspace">-</button>
        </div>
      </div>

      <div id="recommendation-workspace-content">
      <nav class="recommendation-tabs" aria-label="Recommendation views">
        <button class="recommendation-tab active" type="button" data-recommendation-section="cluster-recommendations-section" aria-current="true">Cluster</button>
        <button class="recommendation-tab" type="button" data-recommendation-section="competency-recommendations-section">Competency</button>
        <button class="recommendation-tab" type="button" data-recommendation-section="course-recommendations-section">Courses</button>
        <button class="recommendation-tab" type="button" data-recommendation-section="budget-risk-section">Risk</button>
        <button class="recommendation-tab future" type="button" disabled title="Available in Phase 3">Scenarios</button>
        <button class="recommendation-tab future" type="button" disabled title="Available in Phase 3">Executive</button>
      </nav>

      <div class="recommendation-stack">
        <section id="recommendation-summary-section" class="recommendation-section recommendation-summary-section" aria-labelledby="recommendation-summary-title">
          <div class="recommendation-section-heading"><div><h3 id="recommendation-summary-title">Recommendation Summary</h3><p>Current management view based on the selected Programme Centre and Financial Year.</p></div><button id="recommendation-summary-toggle" class="icon-toggle" type="button" aria-expanded="true" aria-controls="recommendation-summary-content" aria-label="Hide recommendation summary" title="Hide recommendation summary">-</button></div>
          <div id="recommendation-summary-content" class="recommendation-summary-grid">
            <div><span>Staff analysed</span><strong id="recommendation-summary-analysed">0</strong></div>
            <div><span>Require action</span><strong id="recommendation-summary-action">0</strong></div>
            <div><span>Top priority</span><strong id="recommendation-summary-priority">-</strong></div>
            <div><span>Most affected cluster</span><strong id="recommendation-summary-cluster">-</strong></div>
            <div><span>Projected SEM improvement</span><strong id="recommendation-summary-credits">+0 credits</strong></div>
          </div>
        </section>

        <section id="cluster-recommendations-section" class="recommendation-section" aria-labelledby="cluster-recommendations-title">
          <div class="recommendation-section-heading"><div><h3 id="cluster-recommendations-title">Cluster Recommendations</h3><p>Identify where the greatest combined SEM gaps and training needs sit.</p></div>
            <label>Sort clusters<select id="recommendation-cluster-sort"><option value="gap-desc">Highest total gap</option><option value="affected-desc">Most staff requiring action</option><option value="name-asc">Cluster name</option></select></label>
          </div>
          <div id="recommendation-cluster-list" class="cluster-recommendation-list"></div>
          <p id="recommendation-cluster-empty" class="no-results" hidden>Cluster recommendations are unavailable because no cluster values were found.</p>
        </section>

        <section id="competency-recommendations-section" class="recommendation-section" aria-labelledby="competency-recommendations-title">
          <div class="recommendation-section-heading"><div><h3 id="competency-recommendations-title">Competency Recommendations</h3><p>Uses the Course Competency values supplied in Course.csv; no formal coverage target is assumed.</p></div></div>
          <div id="recommendation-competency-list" class="compact-recommendation-list"></div>
          <p id="recommendation-competency-empty" class="no-results" hidden>No competency values are available in the selected data.</p>
        </section>

        <section id="course-recommendations-section" class="recommendation-section" aria-labelledby="course-recommendations-title">
          <div class="recommendation-section-heading"><div><h3 id="course-recommendations-title">Course Recommendations</h3><p>Consolidates planned courses and outstanding configured SEM Track actions.</p></div></div>
          <div id="recommendation-course-list" class="compact-recommendation-list"></div>
          <p id="recommendation-course-empty" class="no-results" hidden>No recommended courses are available for the current filters.</p>
        </section>

        <section id="budget-risk-section" class="recommendation-section" aria-labelledby="budget-risk-title">
          <div class="recommendation-section-heading"><div><h3 id="budget-risk-title">Risk Insights</h3><p>Evidence-backed SEM issues requiring attention.</p></div></div>
          <div class="risk-insight-card"><div id="recommendation-risk-list"></div></div>
        </section>

        <section id="recommendation-staff-view" class="recommendation-section staff-evidence-section" aria-labelledby="staff-recommendations-title">
          <div class="recommendation-section-heading"><div><h3 id="staff-recommendations-title">Staff next actions</h3><p id="staff-recommendations-copy">0 staff currently need follow-up.</p></div><button id="staff-recommendations-toggle" class="icon-toggle" type="button" aria-expanded="true" aria-controls="staff-recommendations-content" aria-label="Hide staff recommendations">-</button></div>
          <div id="staff-recommendations-content">
            <div id="recommendation-active-filters" class="recommendation-active-filters" hidden></div>
            <div class="recommendation-toolbar">
              <label>Search staff or cluster<input id="recommendation-staff-search" type="search" placeholder="Search recommendations..."></label>
              <label>Priority<select id="recommendation-priority-filter"><option value="all">All priorities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></label>
              <label>Sort<select id="recommendation-staff-sort"><option value="score-desc">Highest priority</option><option value="gap-desc">Largest credit gap</option><option value="name-asc">Staff name</option></select></label>
            </div>
            <div class="table-wrap recommendation-table-wrap">
              <table class="recommendation-table">
                <thead><tr><th>Staff</th><th>Working towards</th><th>Progress</th><th>Next action</th><th>Details</th></tr></thead>
                <tbody id="recommendation-staff-body"></tbody>
              </table>
            </div>
            <div id="recommendation-staff-pagination" class="preview-pagination"><span id="recommendation-staff-page-summary">0 staff</span><div><button id="recommendation-staff-previous" class="nav-previous" type="button" aria-label="Previous staff page"></button><span id="recommendation-staff-page-number">1</span><button id="recommendation-staff-next" class="nav-next" type="button" aria-label="Next staff page"></button></div></div>
            <p id="recommendation-staff-empty" class="no-results" hidden>No staff recommendations match the selected filters.</p>
          </div>
        </section>
      </div>
      </div>
    </section>

    <section class="card records-card" aria-labelledby="records-title">
      <div class="records-header">
        <div>
          <p class="section-label">Imported records</p>
          <h2 id="records-title">Data preview</h2>
          <p class="records-subtitle">Preview imported data from your CSV files.</p>
        </div>
        <div class="records-actions">
          <span class="record-count">0 records</span>
          <button id="export-recommendations" class="button button-secondary" type="button" hidden>Export CSV files</button>
        </div>
      </div>
      <div id="preview-tabs" class="preview-tabs" hidden role="tablist" aria-label="Preview dataset">
        <button id="staff-preview-tab" class="preview-tab is-active" type="button" role="tab" aria-selected="true">Staff (<span id="staff-tab-count">0</span>)</button>
        <button id="course-preview-tab" class="preview-tab" type="button" role="tab" aria-selected="false">Course (<span id="course-tab-count">0</span>)</button>
      </div>
      <div id="validation-summary" class="validation-summary" hidden aria-live="polite">
        <div class="validation-heading">
          <div>
            <p class="section-label">Format check</p>
            <h3 id="validation-title">CSV validation</h3>
          </div>
          <span id="validation-badge" class="validation-badge">Not checked</span>
        </div>
        <ul id="validation-list" class="validation-list"></ul>
      </div>

      <div id="records-toolbar" class="records-toolbar" hidden>
        <label class="search-field" for="record-search">
          <span id="preview-search-label">Search staff records</span>
          <input id="record-search" type="search" placeholder="Search name, cluster or SEM Track">
        </label>
        <label class="sort-field" for="record-sort">
          <span>View and sort</span>
          <select id="record-view">
            <option value="focus">Focus list (top 40)</option>
            <option value="all">All staff</option>
            <option value="complete">Completed staff</option>
          </select>
          <select id="record-sort">
            <option value="priority-desc">Priority</option>
            <option value="name-asc">Staff name (A-Z)</option>
            <option value="name-desc">Staff name (Z-A)</option>
            <option value="yis-desc">Years in service (high-low)</option>
            <option value="yis-asc">Years in service (low-high)</option>
            <option value="courses-desc">Course records (high-low)</option>
            <option value="credits-desc">Confirmed credits (high-low)</option>
            <option value="credits-asc">Confirmed credits (low-high)</option>
          </select>
        </label>
      </div>

      <div id="focus-summary" class="focus-summary" hidden>
        <div class="focus-card urgent"><span>Urgent</span><strong id="urgent-count">0</strong><small>Overdue</small></div>
        <div class="focus-card nominate"><span>Nominate now</span><strong id="nominate-count">0</strong><small>Common course</small></div>
        <div class="focus-card action"><span>Admin action</span><strong id="admin-count">0</strong><small>Course nominations</small></div>
        <div class="focus-card watch"><span>Watchlist</span><strong id="watch-count">0</strong><small>At risk or approaching</small></div>
      </div>

      <section id="nomination-planner" class="nomination-planner" hidden aria-labelledby="nomination-planner-title">
        <div class="nomination-planner-header">
          <div><p class="section-label">Outstanding course actions</p><h3 id="nomination-planner-title">Who should we nominate or remind?</h3><p>Choose an action, then a course, to see the staff who need follow-up.</p></div>
          <button id="toggle-nomination-planner" class="icon-toggle" type="button" aria-expanded="true" aria-controls="nomination-planner-content" aria-label="Hide queue" title="Hide queue">-</button>
        </div>
        <div id="nomination-planner-content">
          <div class="course-milestone-switch" aria-label="Choose SEM milestone">
            <button id="show-semt-course-actions" class="course-milestone-choice is-active" type="button" aria-pressed="true"><span>SEM-T courses</span><strong id="semt-course-action-count">0 staff</strong></button>
            <button id="show-semp-course-actions" class="course-milestone-choice" type="button" aria-pressed="false"><span>SEM-P courses</span><strong id="semp-course-action-count">0 staff</strong></button>
          </div>
          <div class="course-action-summary" aria-label="Outstanding course action types">
            <button id="show-nomination-actions" class="course-action-choice is-active" type="button"><span>Nominate for a course</span><strong id="nomination-admin-count">0</strong><small>staff need admin action</small></button>
            <button id="show-reminder-actions" class="course-action-choice" type="button"><span>Remind staff to apply</span><strong id="nomination-reminder-count">0</strong><small>staff need a self-enrolment reminder</small></button>
          </div>
          <div class="nomination-planner-controls">
            <label for="nomination-course">Choose a course action</label>
            <select id="nomination-course"></select>
            <button id="export-nomination-list" class="button button-secondary" type="button">Download this list</button>
          </div>
        <div class="nomination-queue-summary"><strong id="nomination-queue-count">0 staff</strong><span id="nomination-queue-guidance">Select a course to view its nomination queue.</span></div>
        <div id="bulk-email-panel" class="bulk-email-panel" hidden>
          <div class="bulk-email-heading"><div><p class="section-label">Bulk email draft</p><h4>Copy into a new Outlook email</h4></div><span>No Outlook connection required</span></div>
          <ol class="bulk-email-steps">
            <li>Copy recipients</li>
            <li>Paste into Outlook Bcc</li>
            <li>Press Ctrl + K to resolve names</li>
          </ol>
          <label for="bulk-email-recipients">Outlook recipients - semicolon-separated for Bcc</label>
          <textarea id="bulk-email-recipients" rows="2" readonly></textarea>
          <label for="bulk-email-subject">Subject</label>
          <input id="bulk-email-subject" type="text" readonly>
          <label for="bulk-email-body">Email body</label>
          <textarea id="bulk-email-body" rows="8" readonly></textarea>
          <div class="bulk-email-actions">
            <button id="copy-email-recipients" class="button button-secondary" type="button">Copy recipients</button>
            <button id="copy-email-subject" class="button button-secondary" type="button">Copy subject</button>
            <button id="copy-email-body" class="button button-primary" type="button">Copy email body</button>
            <span id="bulk-email-status" role="status" aria-live="polite"></span>
          </div>
        </div>
        <div class="table-wrap nomination-table-wrap">
          <table class="nomination-table">
            <thead><tr><th>Rank</th><th>Staff name</th><th>SEM Track</th><th>Confirmed credits</th><th>Priority</th><th>Why included</th></tr></thead>
            <tbody id="nomination-table-body"></tbody>
          </table>
        </div>
        </div>
      </section>

      <section id="elective-approval-panel" class="elective-approval-panel" hidden aria-labelledby="elective-approval-title">
        <div class="elective-approval-header">
          <div><p class="section-label">SEM approval pipeline</p><h3 id="elective-approval-title">Which zero-credit courses should be reviewed first?</h3></div>
          <button id="toggle-elective-approval" class="icon-toggle" type="button" aria-expanded="false" aria-controls="elective-approval-content" aria-label="Show pipeline" title="Show pipeline">+</button>
        </div>
        <div id="elective-approval-content" hidden>
          <button id="export-elective-opportunities" class="button button-secondary" type="button">Download approval list</button>
          <p class="elective-approval-guidance">Courses are ranked by staff reach first, then milestone impact and potential credits. DSTA Academy courses are excluded.</p>
          <div class="table-wrap elective-approval-table-wrap">
            <table class="elective-approval-table">
              <thead><tr><th>Rank</th><th>Course</th><th>Organiser</th><th>Staff impacted</th><th>Could reach next milestone</th><th>Potential credits</th><th>SEM Tracks</th><th>Impact</th></tr></thead>
              <tbody id="elective-approval-table-body"></tbody>
            </table>
          </div>
        </div>
      </section>

      <div id="records-table-wrap" class="table-wrap" hidden>
        <table class="records-table">
          <caption class="visually-hidden">Validated staff records from the uploaded CSV files</caption>
          <thead id="records-table-head">
            <tr>
              <th scope="col">Staff name</th>
              <th scope="col">Priority</th>
              <th scope="col">SEM Track</th>
              <th scope="col">Credits</th>
              <th scope="col">Next action</th>
              <th scope="col">Progress</th>
              <th scope="col">Breakdown</th>
            </tr>
          </thead>
          <tbody id="records-table-body"></tbody>
        </table>
        <p id="no-search-results" class="no-results" hidden>No staff records match your search.</p>
      </div>
      <div id="preview-pagination" class="preview-pagination" hidden>
        <span id="preview-page-summary">Showing 0 records</span>
        <div><button id="preview-previous" class="nav-previous" type="button" aria-label="Previous page"></button><span id="preview-page-number">1</span><button id="preview-next" class="nav-next" type="button" aria-label="Next page"></button></div>
      </div>

      <div id="records-empty" class="empty-state">
        <span class="empty-state-icon list-symbol" aria-hidden="true"></span>
        <div>
          <h3>No records to display</h3>
          <p id="records-message">Upload Staff.csv and Course.csv to calculate SEM progress and recommendations locally.</p>
        </div>
      </div>
    </section>

    </div>

    <section id="budget-view" class="budget-view" hidden aria-labelledby="budget-title">
      <div class="budget-header">
        <div>
          <p class="eyebrow">All training activity</p>
          <h2 id="budget-title">Training budget forecast</h2>
          <p>Financial-year planning across ESP, AESP and PCP. This view is independent of SEM eligibility.</p>
          <p class="budget-source-note">Uses the same Course.csv already uploaded in SEM focus. No re-upload is required when switching tabs.</p>
        </div>
        <div class="budget-controls">
          <div class="budget-filter"><label for="budget-programme-centre">Programme Centre</label><select id="budget-programme-centre"></select></div>
          <div class="budget-filter"><label for="budget-fy">Financial year</label><select id="budget-fy"></select></div>
          <button id="export-budget" class="button button-secondary" type="button" disabled>Export forecast</button>
        </div>
      </div>

      <div id="budget-empty" class="card budget-empty">
        <span class="empty-state-icon" aria-hidden="true">$</span>
        <div><h3>Upload Staff.csv and Course.csv once</h3><p>The same Course.csv automatically powers this budget forecast.</p></div>
      </div>

      <div id="budget-dashboard" hidden>
        <div class="budget-kpis">
          <article class="budget-kpi"><span>Actual spend</span><strong id="budget-actual">$0</strong><small>Completed or attended courses</small></article>
          <article class="budget-kpi"><span>Known commitments</span><strong id="budget-committed">$0</strong><small>Scheduled or nominated courses</small></article>
          <article class="budget-kpi primary"><span>Recommended base budget</span><strong id="budget-base">$0</strong><small id="budget-method">Historical run rate</small></article>
          <article class="budget-kpi"><span>Uncosted plans</span><strong id="budget-uncosted">0</strong><small>Require cost estimates</small></article>
        </div>

        <section id="training-utilisation" class="card budget-panel utilisation-panel" aria-labelledby="training-utilisation-title">
          <div class="panel-heading"><div><p class="section-label">Training utilisation &amp; reports</p><h3 id="training-utilisation-title">How training is being used</h3></div><span>Includes SEM and non-SEM training</span></div>
          <div class="budget-kpis utilisation-kpis">
            <article class="budget-kpi"><span>Training activities</span><strong id="utilisation-activities">0</strong><small>Actual and committed records</small></article>
            <article class="budget-kpi"><span>Staff participating</span><strong id="utilisation-staff">0</strong><small>Unique staff in selected FY</small></article>
            <article class="budget-kpi"><span>Completed activities</span><strong id="utilisation-completed">0</strong><small>Completed or attended</small></article>
            <article class="budget-kpi primary"><span>SEM-linked activities</span><strong id="utilisation-sem">0</strong><small id="utilisation-sem-credits">0 SEM credits recorded</small></article>
          </div>
        </section>

        <div class="budget-scenarios" aria-label="Budget scenarios">
          <div><span>Low</span><strong id="budget-low">$0</strong><small>90% of base</small></div>
          <div><span>Base</span><strong id="budget-base-scenario">$0</strong><small>Planning recommendation</small></div>
          <div><span>High</span><strong id="budget-high">$0</strong><small>115% of base</small></div>
        </div>

        <div class="budget-grid">
          <article class="card budget-panel">
            <div class="panel-heading"><div><p class="section-label">Cost drivers</p><h3>Spend by cluster within Programme Centre</h3></div><span id="budget-cluster-total">$0 total</span></div>
            <div id="cluster-bars" class="cluster-bars"></div>
          </article>
          <article class="card budget-panel">
            <div class="panel-heading"><div><p class="section-label">Movement</p><h3>Spend by financial year</h3></div><span>Actual course cost</span></div>
            <div id="fy-bars" class="fy-bars"></div>
          </article>
        </div>

        <article id="budget-detail-panel" class="card budget-panel budget-detail-panel">
          <div class="panel-heading"><div><p class="section-label">Planning detail</p><h3>Known courses in selected FY</h3></div><span id="budget-course-count">0 courses</span></div>
          <div class="table-wrap budget-table-wrap">
            <table class="budget-table">
              <thead><tr><th>Course</th><th>Cluster</th><th>Status</th><th>Start</th><th>Cost</th><th>Budget treatment</th></tr></thead>
              <tbody id="budget-table-body"></tbody>
            </table>
          </div>
        </article>

        <p class="budget-note">Assumption: financial year runs from 1 April to 31 March. Forecasts use up to three prior completed financial years, current-year run rate, and known commitments. All calculations remain in this browser.</p>
      </div>
    </section>
  </main>

  <dialog id="staff-details-dialog" class="details-dialog" aria-labelledby="details-title">
    <div class="details-dialog-header">
      <div>
        <p class="section-label">Staff recommendation</p>
        <h2 id="details-title">Recommendation details</h2>
      </div>
      <div class="details-dialog-actions">
        <button id="download-staff-pdf" class="button button-secondary" type="button">Save staff PDF</button>
        <button id="close-details" class="dialog-close" type="button" aria-label="Close recommendation details"></button>
      </div>
    </div>
    <div id="details-dialog-content" class="details-dialog-content"></div>
  </dialog>

  <footer class="app-footer">
    <p>SEM &amp; Training Planning Workspace <span aria-hidden="true"> / </span> Internal use only</p>
    <p>No information is uploaded to a server.</p>
  </footer>

  <script src="assets/js/app.bundle.min.js?v=20260817-2"></script>
</body>
</html>
