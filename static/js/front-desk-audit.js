// AI Front-Desk Audit — intake front end. Collects sections A–D per the audit
// SPEC and POSTs one JSON to the bws-audit-intake n8n webhook. The workflow
// responds 200 as soon as the intake is recorded; generation + the quality
// gate run behind it. Status text only — no buyer data is rendered back.
(function () {
  var HOOK = 'https://n8n.srv1232181.hstgr.cloud/webhook/bws-audit-intake';
  var form = document.getElementById('audit-form');
  if (!form) return;
  var btn = document.getElementById('audit-btn');
  var status = document.getElementById('audit-status');
  var pairsBox = document.getElementById('pairs');
  var addBtn = document.getElementById('add-pair');
  var pairCount = document.getElementById('pair-count');
  var MIN_PAIRS = 5, MAX_PAIRS = 10;

  function pairRow(i) {
    var wrap = document.createElement('div');
    wrap.className = 'aud-pair';
    var h = document.createElement('p');
    h.className = 'aud-pair-h';
    h.textContent = 'Call ' + (i + 1);
    var q = document.createElement('textarea');
    q.className = 'pair-q'; q.rows = 2;
    q.setAttribute('placeholder', 'Callers ask… (their words)');
    var a = document.createElement('textarea');
    a.className = 'pair-a'; a.rows = 2;
    a.setAttribute('placeholder', 'Ideal answer / handling…');
    wrap.appendChild(h); wrap.appendChild(q); wrap.appendChild(a);
    return wrap;
  }
  function refreshPairUI() {
    var n = pairsBox.children.length;
    pairCount.textContent = n + ' of ' + MIN_PAIRS + '–' + MAX_PAIRS + ' calls';
    addBtn.disabled = n >= MAX_PAIRS;
  }
  for (var i = 0; i < MIN_PAIRS; i++) pairsBox.appendChild(pairRow(i));
  refreshPairUI();
  addBtn.addEventListener('click', function () {
    if (pairsBox.children.length < MAX_PAIRS) {
      pairsBox.appendChild(pairRow(pairsBox.children.length));
      refreshPairUI();
    }
  });

  function v(id) { var n = document.getElementById(id); return n ? n.value.trim() : ''; }
  function num(id) { var x = parseFloat(v(id)); return isNaN(x) ? 0 : x; }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    status.className = 'aud-status';
    var pairs = [];
    var rows = pairsBox.children;
    for (var i = 0; i < rows.length; i++) {
      var q = rows[i].querySelector('.pair-q').value.trim();
      var a = rows[i].querySelector('.pair-a').value.trim();
      if (q && a) pairs.push({ q: q, a: a });
    }
    if (!v('business_name') || !v('contact_email') || v('contact_email').indexOf('@') < 0) {
      status.textContent = 'We need your business name and a valid email — that is where the finished audit goes.';
      status.className = 'aud-status error'; return;
    }
    if (pairs.length < MIN_PAIRS) {
      status.textContent = 'Section C needs at least ' + MIN_PAIRS + ' real calls with their ideal handling — you have ' + pairs.length + '. They are what the audit gets measured against.';
      status.className = 'aud-status error'; return;
    }
    if (!document.getElementById('consent').checked) {
      status.textContent = 'Please tick the consent box at the end of section D so we can generate your audit.';
      status.className = 'aud-status error'; return;
    }
    var days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    var ids = ['h_mon', 'h_tue', 'h_wed', 'h_thu', 'h_fri', 'h_sat', 'h_sun'];
    var hours = [];
    days.forEach(function (d, j) { var h = v(ids[j]); if (h) hours.push({ day: d, hours: h }); });
    var langs = [];
    if (document.getElementById('lang_en').checked) langs.push('EN');
    if (document.getElementById('lang_es').checked) langs.push('ES');
    if (!langs.length) langs.push('EN');

    var payload = {
      contact: { name: v('contact_name'), email: v('contact_email') },
      order_ref: v('order_ref'),
      business_name: v('business_name'),
      trade: v('trade'),
      service_area: v('service_area'),
      address: v('address'),
      hours: hours,
      team_size: num('team_size'),
      who_answers: v('who_answers'),
      phone_setup: v('phone_setup'),
      website_url: v('website_url'),
      booking_tool: v('booking_tool'),
      booking_link: v('booking_link'),
      services_prices: v('services_prices'),
      languages: langs,
      load: {
        calls_per_day: num('calls_per_day'),
        missed_pct: num('missed_pct'),
        after_hours_per_week: num('after_hours_per_week'),
        top_reasons: v('top_reasons'),
        minutes_per_day_admin: num('minutes_per_day_admin'),
        total_hours_wk: num('total_hours_wk'),
        hourly_rate: num('hourly_rate'),
        texts_dms_per_day: num('texts_dms_per_day'),
        when_missed: v('when_missed')
      },
      pairs: pairs,
      guardrails: {
        never_promises: v('never_promises'),
        off_limits: v('off_limits'),
        emergency_definition: v('emergency_definition'),
        alert_channel: v('alert_channel'),
        alert_destination: v('alert_destination')
      },
      consent: true
    };

    btn.disabled = true;
    btn.textContent = 'Sending…';
    status.textContent = 'Recording your intake…';
    fetch(HOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().then(function (d) { return { status: r.status, d: d }; });
    }).then(function (res) {
      btn.disabled = false;
      btn.textContent = 'Send my intake — build my audit';
      if (res.d && res.d.ok) {
        status.textContent = (res.d.message || 'Intake received.') + ' Your audit is generated from these answers, checked by the quality gate, and approved by a human before it is emailed to you.';
        form.reset();
        pairsBox.textContent = '';
        for (var i = 0; i < MIN_PAIRS; i++) pairsBox.appendChild(pairRow(i));
        refreshPairUI();
      } else {
        status.textContent = (res.d && res.d.error) || 'That did not go through. Check the highlighted sections and try again.';
        status.className = 'aud-status error';
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = 'Send my intake — build my audit';
      status.textContent = 'We could not reach the intake just now. Your answers are still on this page — try again in a moment, or email contact@bowmanwebservices.com and we will take it from there.';
      status.className = 'aud-status error';
    });
  });
})();
