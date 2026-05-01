/* =============================================================
   AI Readiness Audit — client-side widget (Day 3 — hybrid gate)

   Flow:
   1. User submits URL
   2. Backend returns full scorecard
   3. Widget shows: score, grade, top 3 findings (2 wins, 1 loss)
   4. Widget BLURS the full 12-check grid and narrative
   5. "Unlock" form (first_name + email + business_name + phone)
   6. On submit: call deliver-report → unblur everything + show
      "check your email" confirmation
   ============================================================= */

(function () {
  'use strict';

  var DISCOVERY = [
    { id: 'schema',   label: 'Schema.org / JSON-LD structured data',    max: 10 },
    { id: 'llms',     label: 'llms.txt file for AI agents',             max: 10 },
    { id: 'bots',     label: 'AI crawler access (GPTBot / ClaudeBot)',  max: 5  },
    { id: 'sitemap',  label: 'Sitemap.xml present and fresh',           max: 5  },
    { id: 'meta',     label: 'Meta description + Open Graph tags',      max: 10 },
    { id: 'speed',    label: 'Core Web Vitals / mobile speed',          max: 10 },
    { id: 'semantic', label: 'Clean H1 / H2 semantic hierarchy',        max: 5  }
  ];
  var CAPTURE = [
    { id: 'aivoice',  label: 'AI phone agent detected',                 max: 10 },
    { id: 'chat',     label: 'Chat widget on site',                     max: 5  },
    { id: 'form',     label: 'Real-time contact form alerts',           max: 5  },
    { id: 'booking',  label: 'Online booking or scheduler',             max: 5  },
    { id: 'contact',  label: 'Phone / email / hours findable under 3s', max: 10 },
    { id: 'fresh',    label: 'Content updated in the last 90 days',     max: 10 }
  ];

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

  if (!form) return;

  // Session-level state so the gate form knows what to submit
  var currentReport = null;

  /* ---------- Utilities ---------- */
  function show(el) { if (el) el.hidden = false; }
  function hide(el) { if (el) el.hidden = true; }
  function iconFor(s) { return s === 'pass' ? '✓' : s === 'warn' ? '!' : '✕'; }
  function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function gradeFor(score) {
    if (score >= 85) return { g: 'A — AI-ready',         v: 'Rare air. Your site speaks modern AI.' };
    if (score >= 70) return { g: 'B — Solid foundation', v: 'Good bones. A few gaps to close.' };
    if (score >= 55) return { g: 'C — Needs work',       v: 'Working, but leaving leads on the table.' };
    if (score >= 35) return { g: 'D — Behind the curve', v: 'Most of the AI-era stack is missing.' };
    return              { g: 'F — Stuck in 2018',        v: 'Time to modernize before competitors do.' };
  }

  function normalizeUrl(raw) {
    var u = String(raw || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    try { return new URL(u).origin; } catch (e) { return ''; }
  }

  function slugForUrl(u) {
    try {
      var h = new URL(u).hostname.replace(/^www\./, '').replace(/[^a-z0-9]/gi, '-').toLowerCase();
      var r = Math.random().toString(36).slice(2, 6);
      return h + '-' + r;
    } catch (e) { return 'site-' + Math.random().toString(36).slice(2, 8); }
  }

  /* ---------- Progress ---------- */
  var steps = [
    { p: 12,  m: 'Fetching the page and headers…' },
    { p: 28,  m: 'Checking structured data and schema…' },
    { p: 44,  m: 'Looking for llms.txt and AI crawler access…' },
    { p: 60,  m: 'Measuring page speed and Core Web Vitals…' },
    { p: 76,  m: 'Scanning for AI phone agent and chat widget…' },
    { p: 90,  m: 'Writing your plan…' },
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

  /* ---------- Fallback simulated audit ---------- */
  function simulateAudit(url) {
    var results = {
      schema:   { status: 'warn', awarded: 4 },
      llms:     { status: 'fail', awarded: 0 },
      bots:     { status: 'pass', awarded: 5 },
      sitemap:  { status: 'pass', awarded: 5 },
      meta:     { status: 'pass', awarded: 8 },
      speed:    { status: 'warn', awarded: 6 },
      semantic: { status: 'pass', awarded: 5 },
      aivoice:  { status: 'fail', awarded: 0 },
      chat:     { status: 'fail', awarded: 0 },
      form:     { status: 'warn', awarded: 3 },
      booking:  { status: 'fail', awarded: 0 },
      contact:  { status: 'pass', awarded: 10 },
      fresh:    { status: 'warn', awarded: 5 }
    };
    var sum = 0;
    DISCOVERY.concat(CAPTURE).forEach(function (c) { sum += results[c.id].awarded; });
    var narrative =
      '<p>This site is indexable and covers the basics — sitemap, robots, meta tags — but it was built for the 2018 web, not the 2026 one. ' +
      'The three biggest gaps: no <strong>llms.txt</strong> file, no <strong>AI phone agent</strong>, ' +
      'and no <strong>chat widget</strong>.</p>' +
      '<p>Closing those three alone would move the score from <strong>' + sum + '</strong> ' +
      'to roughly <strong>' + Math.min(sum + 25, 95) + '</strong>.</p>';
    return {
      score: sum,
      reportId: slugForUrl(url),
      checks: results,
      narrative: narrative,
      simulated: true
    };
  }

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

  /* ---------- Select top findings for preview ---------- */
  function topFindings(checks) {
    var all = DISCOVERY.concat(CAPTURE);
    var items = all.map(function (item) {
      var r = checks[item.id] || { status: 'fail', awarded: 0 };
      return { item: item, result: r };
    });
    // Prefer: best pass, then worst fail, then a warn or the second best/worst
    var passes = items.filter(function (x) { return x.result.status === 'pass'; })
      .sort(function (a, b) { return b.result.awarded - a.result.awarded; });
    var fails = items.filter(function (x) { return x.result.status === 'fail'; });
    var warns = items.filter(function (x) { return x.result.status === 'warn'; });

    var preview = [];
    if (passes[0]) preview.push(passes[0]);
    if (fails[0]) preview.push(fails[0]);
    if (passes[1]) preview.push(passes[1]);
    else if (warns[0]) preview.push(warns[0]);
    else if (fails[1]) preview.push(fails[1]);
    return preview.slice(0, 3);
  }

  /* ---------- Render report with gate ---------- */
  function renderReport(url, data) {
    currentReport = { url: url, data: data };
    var grade = gradeFor(data.score);

    scoreNum.textContent = data.score;
    scoreGrade.textContent = grade.g;
    scoreVerdict.textContent = grade.v;
    scoreUrl.textContent = 'Audited: ' + url;

    // Top 3 findings render ABOVE the gate, not blurred
    var preview = topFindings(data.checks);
    var previewHtml = preview.map(function (p) {
      return renderCheck(p.item, p.result);
    }).join('');

    var previewContainer = document.getElementById('audit-preview-findings');
    if (previewContainer) previewContainer.innerHTML = previewHtml;

    // Full scorecards render but are blurred via CSS class .audit-locked
    catDiscover.innerHTML = DISCOVERY.map(function (item) {
      return renderCheck(item, data.checks[item.id] || { status: 'fail', awarded: 0 });
    }).join('');
    catCapture.innerHTML = CAPTURE.map(function (item) {
      return renderCheck(item, data.checks[item.id] || { status: 'fail', awarded: 0 });
    }).join('');
    narrativeEl.innerHTML = data.narrative || '';

    // Apply the lock class until gate submission succeeds
    resultsBox.classList.add('is-locked');

    // Populate share URL
    var shareUrl = window.location.origin + '/ai-audit/?report=' + data.reportId;
    if (shareUrlEl) shareUrlEl.value = shareUrl;
    if (gateReportId) gateReportId.value = data.reportId;

    // Update browser URL so report is shareable
    try {
      window.history.replaceState({}, '', '/ai-audit/?report=' + data.reportId);
    } catch (e) {}
  }

  /* ---------- URL form submission ---------- */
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

  /* ---------- Share copy ---------- */
  if (shareCopyBtn) {
    shareCopyBtn.addEventListener('click', function () {
      shareUrlEl.select();
      try {
        document.execCommand('copy');
        shareCopyBtn.textContent = 'Copied';
        setTimeout(function () { shareCopyBtn.textContent = 'Copy'; }, 1800);
      } catch (e) {}
    });
  }

  /* ---------- Unlock gate submission ---------- */
  if (gateForm) {
    gateForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!currentReport) return;

      var submitBtn = gateForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Unlocking…';
      }

      var payload = {
        first_name:    document.getElementById('gate-first-name').value.trim(),
        email:         document.getElementById('gate-email').value.trim(),
        business_name: document.getElementById('gate-business-name').value.trim(),
        phone:         document.getElementById('gate-phone').value.trim(),
        url:           currentReport.url,
        score:         currentReport.data.score,
        report_id:     currentReport.data.reportId
      };

      fetch('/.netlify/functions/deliver-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error('submit failed ' + r.status);
        return r.json();
      }).then(function () {
        // Unlock the full report
        resultsBox.classList.remove('is-locked');
        // Replace form with confirmation
        var gate = document.getElementById('audit-gate');
        if (gate) {
          gate.innerHTML =
            '<h2 class="audit-gate-title">You\'re in.</h2>' +
            '<p class="audit-gate-sub">Your full report is unlocked below, and the PDF is on its way to <strong>' +
              escapeHtml(payload.email) + '</strong> right now. Tom will reach out personally within one business day to set up your strategy call.</p>';
        }
        // Scroll down to show the unlocked narrative
        setTimeout(function () {
          narrativeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 200);
      }).catch(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Try again';
        }
        alert('Something went wrong submitting the form. Please try again, or email contact@bowmanwebservices.com directly and we\'ll send your report manually.');
      });
    });
  }

  /* ---------- Deep link support ---------- */
  var params = new URLSearchParams(window.location.search);
  var deepReportId = params.get('report');
  if (deepReportId && shareUrlEl) {
    shareUrlEl.value = window.location.origin + '/ai-audit/?report=' + deepReportId;
  }
})();
