// BWS AI Receptionist — main-domain demo form (bowmanwebservices.com/ai-receptionist/).
// Same n8n workflow as the standalone demo page ("bws-frontdoor-demo").
// Submissions from this page carry b="bws-main" when no tagged link slug is
// present, so the 20-business test tally can tell main-site demos apart.
// Tagged visits (?b=<slug>) also fire the visit ping, same as the demo page.
(function () {
  var WEBHOOK_URL = "https://n8n.srv1232181.hstgr.cloud/webhook/bws-frontdoor-demo";
  var VISIT_URL = "https://n8n.srv1232181.hstgr.cloud/webhook/bws-frontdoor-visit";

  var srcSlug = "";
  try {
    var bParam = new URLSearchParams(window.location.search).get("b") || "";
    if (/^[a-z0-9][a-z0-9-]{1,48}$/.test(bParam)) {
      srcSlug = bParam;
      fetch(VISIT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ b: bParam }),
        keepalive: true
      }).catch(function () {});
    }
  } catch (e) {}

  var form = document.getElementById("demo-form");
  if (!form) return;
  var btn = document.getElementById("submit-btn");
  var status = document.getElementById("status");
  var ringing = document.getElementById("ringing");

  function setStatus(msg, isError) {
    status.textContent = msg;
    status.className = "rcpt-status" + (isError ? " error" : "");
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var business = document.getElementById("business_name").value.trim();
    var url = document.getElementById("website_url").value.trim();
    var cell = document.getElementById("cell").value.trim();
    if (!business || !url || !cell) {
      setStatus("Fill in all three fields — business name, your website, and your cell.", true);
      return;
    }
    if (!/^https?:\/\//i.test(url)) url = "https://" + url;
    btn.disabled = true;
    btn.textContent = "Building your AI…";
    setStatus("Reading your website and building your receptionist…", false);

    fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ business_name: business, website_url: url, cell: cell, consent: true, b: srcSlug || "bws-main" })
    })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (data) {
          data = data || {};
          data._httpOk = r.ok;
          return data;
        });
      })
      .then(function (data) {
        // Only a body that explicitly says ok:true counts as success —
        // the workflow returns HTTP 400 with an error message otherwise.
        if (!data._httpOk || data.ok !== true) {
          throw new Error(data.error || data.message || "no-confirmation");
        }
        form.hidden = true;
        ringing.hidden = false;
        ringing.scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function (err) {
        btn.disabled = false;
        btn.textContent = "Build my AI & call me";
        var msg = (err && err.message && err.message !== "no-confirmation") ? err.message :
          "Something hiccuped on our end — nothing was built and nobody will call. Try once more in a minute.";
        setStatus(msg, true);
      });
  });
})();
