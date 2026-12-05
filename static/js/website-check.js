// AI Website Analysis — front end. Posts the URL to the bws-website-check n8n
// workflow and renders the findings JSON. All strings that originate from the
// SCANNED site (platform detail, plugin names, finding text built from them)
// are inserted with textContent, never innerHTML.
(function () {
  var HOOK = 'https://n8n.srv1232181.hstgr.cloud/webhook/bws-website-check';
  var form = document.getElementById('check-form');
  var btn = document.getElementById('check-btn');
  var status = document.getElementById('check-status');
  var results = document.getElementById('results');
  if (!form) return;

  var vid = '';
  try {
    vid = localStorage.getItem('bws-vid') || '';
    if (!vid) {
      vid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      localStorage.setItem('bws-vid', vid);
    }
  } catch (e) { vid = ''; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function findingCard(f) {
    var card = el('div', 'chk-finding');
    var dot = el('span', 'chk-dot chk-dot-' + f.level);
    var body = el('div', 'chk-finding-body');
    body.appendChild(el('p', 'chk-finding-title', f.title));
    body.appendChild(el('p', 'chk-finding-detail', f.detail));
    card.appendChild(dot);
    card.appendChild(body);
    return card;
  }

  function render(d) {
    document.getElementById('results-for').textContent = 'Scanned: ' + d.url;
    document.getElementById('v-platform').textContent = d.platformDetail || d.platform;
    document.getElementById('v-posture').textContent = d.posture;
    document.getElementById('v-posture-why').textContent = d.postureWhy || '';
    var s = d.stats || {};
    var bits = [];
    if (s.pluginCount) bits.push(s.pluginCount + ' plugin' + (s.pluginCount > 1 ? 's' : '') + ' detected');
    if (s.scripts != null) bits.push(s.scripts + ' script files');
    if (s.stylesheets != null) bits.push(s.stylesheets + ' stylesheets');
    if (s.htmlKb != null) bits.push(s.htmlKb + ' KB of HTML');
    document.getElementById('v-stats').textContent = bits.join(' · ');

    var site = (d.findings || []).filter(function (f) { return f.kind === 'site'; });
    var plat = (d.findings || []).filter(function (f) { return f.kind === 'platform'; });
    var sg = document.getElementById('g-site');
    var sf = document.getElementById('site-findings');
    sf.textContent = '';
    if (site.length) { site.forEach(function (f) { sf.appendChild(findingCard(f)); }); sg.hidden = false; } else sg.hidden = true;

    var pg = document.getElementById('g-platform');
    var pf = document.getElementById('platform-findings');
    pf.textContent = '';
    if (plat.length) {
      document.getElementById('platform-h').textContent = 'True of every ' + d.platform + ' site';
      plat.forEach(function (f) { pf.appendChild(findingCard(f)); });
      pg.hidden = false;
    } else pg.hidden = true;

    var tg = document.getElementById('g-strengths');
    var tf = document.getElementById('strengths');
    tf.textContent = '';
    if ((d.strengths || []).length) {
      d.strengths.forEach(function (t) {
        var row = el('div', 'chk-strength');
        row.appendChild(el('span', 'chk-check', '✓'));
        row.appendChild(el('p', 'chk-strength-text', t));
        tf.appendChild(row);
      });
      tg.hidden = false;
    } else tg.hidden = true;

    var fix = document.getElementById('fix');
    if (d.recommendation) {
      document.getElementById('fix-headline').textContent = d.recommendation.headline;
      document.getElementById('fix-body').textContent = d.recommendation.body;
      var cta = document.getElementById('fix-cta');
      cta.textContent = d.recommendation.ctaLabel;
      cta.setAttribute('href', d.recommendation.ctaUrl);
      if (/^https?:/.test(d.recommendation.ctaUrl)) cta.setAttribute('target', '_blank');
      else cta.removeAttribute('target');
      fix.hidden = false;
    } else fix.hidden = true;

    if (d.scannedAt) {
      var when = new Date(d.scannedAt);
      document.getElementById('scanned-at').textContent =
        'Scanned ' + when.toLocaleString() + ' — one passive read of the homepage, the same thing any visitor\u2019s browser does. Findings marked as site findings come from this scan; platform notes are labeled as platform facts.';
    }
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var url = document.getElementById('site_url').value.trim();
    if (!url) return;
    btn.disabled = true;
    btn.textContent = 'Scanning…';
    status.textContent = 'Reading what your site shows the world — about 10 seconds.';
    status.className = 'chk-status';
    fetch(HOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url, vid: vid })
    }).then(function (r) {
      return r.json().then(function (d) { return { status: r.status, d: d }; });
    }).then(function (res) {
      btn.disabled = false;
      btn.textContent = 'Analyze my website';
      if (res.d && res.d.ok) {
        status.textContent = '';
        render(res.d);
      } else {
        status.textContent = (res.d && res.d.error) || 'That scan did not work. Check the address and try again.';
        status.className = 'chk-status error';
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = 'Analyze my website';
      status.textContent = 'The scanner could not be reached just now. Try again in a moment — or call (386) 384-8445 and we will run it with you.';
      status.className = 'chk-status error';
    });
  });
})();
