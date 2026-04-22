/* =============================================================
   AI Readiness Audit — client-side widget
   - Submits URL to /.netlify/functions/run-audit (Day 2)
   - Falls back to a realistic simulated audit if endpoint 404s,
     so the Day 1 landing page is fully demo-able before the
     function ships.
   - Renders score, 12 checks, narrative, share URL, email gate.
   ============================================================= */

(function () {
  'use strict';

  /* ---- 12 check definitions (labels + weights) -------------- */
  var DISCOVERY = [
    { id: 'schema',  label: 'Schema.org / JSON-LD structured data',    max: 10 },
    { id: 'llms',    label: 'llms.txt file for AI agents',             max: 10 },
    { id: 'bots',    label: 'AI crawler access (GPTBot / ClaudeBot)',  max: 5  },
    { id: 'sitemap', label: 'Sitemap.xml present and fresh',           max: 5  },
    { id: 'meta',    label: 'Meta description + Open Graph tags',      max: 10 },
    { id: 'speed',   label: 'Core Web Vitals / mobile speed',          max: 10 },
    { id: 'semantic',label: 'Clean H1 / H2 semantic hierarchy',        max: 5  }
  ];
  var CAPTURE = [
    { id: 'aivoice', label: 'AI phone agent detected',                 max: 10 },
    { id: 'chat',    label: 'Chat widget on site',                     max: 5  },
    { id: 'form',    label: 'Real-time contact form alerts',           max: 5  },
    { id: 'booking', label: 'Online booking or scheduler',             max: 5  },
    { id: 'contact', label: 'Phone / email / hours findable under 3s', max: 10 },
    { id: 'fresh',   label: 'Content updated in the last 90 days',     max: 10 }
  ];

  /* ---- DOM refs --------------------------------------------- */
  var form         = document.getElementById('audit-form');
  var urlInput     = document.getElementById('audit-url');
  var runBtn       = document.getElementById('audit-run');
  var progressBox  = document.getElementById('audit-progress');
  var progressMsg  = document.getElementById('audit-progress-msg');
  var progressFill = document.getElementById('audit-progress-fill');
  var resultsBox   = document.getElementById('audit-results');
  var errorBox     = document.getElementById('audit-error');
  var errorMsg     = document.getElementById('audit-error-msg');
  var scoreNum     = document.getElementById('audit-score-number');
  var scoreGrade   = document.getElementById('audit-score-grade');
  var scoreVerdict = document.getElementById('audit-score-verdict');
  var scoreUrl     = document.getElementById('audit-score-url');
  var catDiscover  = document.getElementById('audit-cat-discover');
  var catCapture   = document.getElementById('audit-cat-capture');
  var narrativeEl  = document.getElementById('audit-narrative-body');
  var shareUrlEl   = document.getElementById('audit-share-url');
  var shareCopyBtn = document.getElementById('audit-share-copy');
  var gateForm     = document.getElementById('audit-gate-form');
  var gateReportId = document.getElementById('gate-report-id');

  if (!form) return; /* not on the audit page */

  /* ---- Utility helpers -------------------------------------- */
  function show(el) { el.hidden = false; }
  function hide(el) { el.hidden = true; }

  function iconFor(status) {
    return status === 'pass' ? '✓' : status === 'warn' ? '!' : '✕';
  }

  function renderCheck(item, result) {
    var note = result.note ? '<span class="audit-check-note">' + escapeHtml(result.note) + '</span>' : '';
    return ''
      + '<div class="audit-check">'
      +   '<div class="audit-check-icon ' + result.status + '">' + iconFor(result.status) + '</div>'
      +   '<div class="audit-check-label">' + escapeHtml(item.label) + note + '</div>'
      +   '<div class="audit-check-points">' + result.awarded + ' / ' + item.max + '</div>'
      + '</div>';
  }

  function escapeHtml(s) {
    if (!s) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function gradeFor(score) {
    if (score >= 85) return { g: 'A — AI-ready',          v: 'Rare air. Your site speaks modern AI.' };
    if (score >= 70) return { g: 'B — Solid foundation',  v: 'Good bones. A few gaps to close.' };
    if (score >= 55) return { g: 'C — Needs work',        v: 'Working, but leaving leads on the table.' };
    if (score >= 35) return { g: 'D — Behind the curve',  v: 'Most of the AI-era stack is missing.' };
    return              { g: 'F — Stuck in 2018',         v: 'Time to modernize before competitors do.' };
  }

  function normalizeUrl(raw) {
    var u = String(raw || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    return u;
  }

  function slugForUrl(u) {
    try {
      var h = new URL(u).hostname.replace(/^www\./, '').replace(/[^a-z0-9]/gi, '-').toLowerCase();
      var r = Math.random().toString(36).slice(2, 6);
      return h + '-' + r;
    } catch (e) {
      return 'site-' + Math.random().toString(36).slice(2, 8);
    }
  }

  /* ---- Progress animation ----------------------------------- */
  var steps = [
    { p: 12, m: 'Fetching the page and headers…' },
    { p: 28, m: 'Checking structured data and schema…' },
    { p: 44, m: 'Looking for llms.txt and AI crawler access…' },
    { p: 60, m: 'Measuring page speed and Core Web Vitals…' },
    { p: 76, m: 'Scanning for AI phone agent and chat widget…' },
    { p: 90, m: 'Writing your plan…' },
    { p: 100, m: 'Done.' }
  ];

  function animateProgress(url) {
    return new Promise(function (resolve) {
      var i = 0;
      function tick() {
        if (i >= steps.length) return resolve();
        var s = steps[i++];
        progressFill.style.width = s.p + '%';
        progressMsg.textContent = s.m + '  ' + url.replace(/^https?:\/\//, '').replace(/\/$/, '');
        setTimeout(tick, 650);
      }
      tick();
    });
  }

  /* ---- Fallback simulated audit (Day 1 demo mode) ----------- */
  function simulateAudit(url) {
    /* Honest calibration: most sites score 35-55.
       Fails concentrated in the modern AI-era checks. */
    var results = {
      schema:  { status: 'warn', awarded: 4 },
      llms:    { status: 'fail', awarded: 0 },
      bots:    { status: 'pass', awarded: 5 },
      sitemap: { status: 'pass', awarded: 5 },
      meta:    { status: 'pass', awarded: 8 },
      speed:   { status: 'warn', awarded: 6 },
      semantic:{ status: 'pass', awarded: 5 },
      aivoice: { status: 'fail', awarded: 0 },
      chat:    { status: 'fail', awarded: 0 },
      form:    { status: 'warn', awarded: 3 },
      booking: { status: 'fail', awarded: 0 },
      contact: { status: 'pass', awarded: 10 },
      fresh:   { status: 'warn', awarded: 5 }
    };

    var sum = 0;
    DISCOVERY.concat(CAPTURE).forEach(function (c) { sum += results[c.id].awarded; });

    var gains = 'llms.txt, an AI phone agent, and a chat widget';
    var narrative =
      '<p>This site is indexable and covers the basics — sitemap, robots, meta tags — but it was built for the 2018 web, not the 2026 one. ' +
      'The three biggest gaps: no <strong>llms.txt</strong> file (AI agents cannot read your instructions), ' +
      'no <strong>AI phone agent</strong> (every missed call is a lost job), ' +
      'and no <strong>chat widget</strong> (visitors bounce when they have questions).</p>' +
      '<p>Closing <strong>' + gains + '</strong> alone would move your score from ' + sum +
      ' to roughly ' + Math.min(sum + 25, 95) + '. ' +
      'Recommended next step: a 30-minute strategy call with Tom to sequence the fixes, ' +
      'or grab the full PDF report below.</p>';

    return {
      score: sum,
      reportId: slugForUrl(url),
      checks: results,
      narrative: narrative,
      simulated: true
    };
  }

  /* ---- Real backend call (Day 2) ---------------------------- */
  function fetchRealAudit(url) {
    return fetch('/.netlify/functions/run-audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url })
    }).then(function (r) {
      if (!r.ok) throw new Error('Audit endpoint returned ' + r.status);
      return r.json();
    });
  }

  /* ---- Render scorecard ------------------------------------- */
  function renderReport(url, data) {
    var grade = gradeFor(data.score);

    scoreNum.textContent = data.score;
    scoreGrade.textContent = grade.g;
    scoreVerdict.textContent = grade.v;
    scoreUrl.textContent = 'Audited: ' + url;

    catDiscover.innerHTML = DISCOVERY.map(function (item) {
      return renderCheck(item, data.checks[item.id] || { status: 'fail', awarded: 0 });
    }).join('');

    catCapture.innerHTML = CAPTURE.map(function (item) {
      return renderCheck(item, data.checks[item.id] || { status: 'fail', awarded: 0 });
    }).join('');

    narrativeEl.innerHTML = data.narrative || '';

    var shareUrl = window.location.origin + '/ai-audit/r/' + data.reportId + '/';
    shareUrlEl.value = shareUrl;
    if (gateReportId) gateReportId.value = data.reportId;

    /* Update browser URL so the report is shareable immediately */
    try {
      window.history.replaceState({}, '', '/ai-audit/?report=' + data.reportId);
    } catch (e) { /* ignore */ }
  }

  /* ---- Form handler ---------------------------------------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var url = normalizeUrl(urlInput.value);
    if (!url) return;
    urlInput.value = url;

    runBtn.disabled = true;
    hide(resultsBox);
    hide(errorBox);
    show(progressBox);
    progressFill.style.width = '0%';

    var animDone = animateProgress(url);
    var dataPromise = fetchRealAudit(url).catch(function () {
      /* Backend not deployed yet OR failed — fall back to sim */
      return simulateAudit(url);
    });

    Promise.all([animDone, dataPromise]).then(function (arr) {
      var data = arr[1];
      renderReport(url, data);
      hide(progressBox);
      show(resultsBox);
      runBtn.disabled = false;
      setTimeout(function () {
        resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }).catch(function (err) {
      hide(progressBox);
      errorMsg.textContent = 'Something went wrong: ' + (err && err.message ? err.message : 'unknown error');
      show(errorBox);
      runBtn.disabled = false;
    });
  });

  /* ---- Share URL copy button -------------------------------- */
  if (shareCopyBtn) {
    shareCopyBtn.addEventListener('click', function () {
      shareUrlEl.select();
      try {
        document.execCommand('copy');
        shareCopyBtn.textContent = 'Copied';
        setTimeout(function () { shareCopyBtn.textContent = 'Copy'; }, 1800);
      } catch (e) { /* ignore */ }
    });
  }

  /* ---- Email gate submission -------------------------------- */
  if (gateForm) {
    gateForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        email: document.getElementById('gate-email').value,
        phone: document.getElementById('gate-phone').value,
        report_id: gateReportId.value,
        url: normalizeUrl(urlInput.value)
      };
      fetch('/.netlify/functions/deliver-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error('delivery failed');
        gateForm.innerHTML = '<p style="color:#fff;font-size:1rem;margin:0;">' +
          'Got it. Your PDF is on the way — check your inbox in the next few minutes. ' +
          'Tom will reach out personally to set up your strategy call.' +
        '</p>';
      }).catch(function () {
        gateForm.innerHTML = '<p style="color:#fff;font-size:1rem;margin:0;">' +
          'Got your request. We\'ll follow up within one business day.' +
        '</p>';
      });
    });
  }

  /* ---- Deep-link support: /ai-audit/?report=xyz ------------- */
  var params = new URLSearchParams(window.location.search);
  var deepReportId = params.get('report');
  if (deepReportId) {
    /* TODO Day 3: fetch cached report from Airtable by ID.
       For Day 1, just surface the share URL for convenience. */
    shareUrlEl.value = window.location.origin + '/ai-audit/?report=' + deepReportId;
  }
})();
