// redeploy: env var refresh 2026-05-01
/**
 * AI Readiness Audit — Netlify Function
 * Location: /netlify/functions/run-audit.js
 * Called from: /static/js/ai-audit.js via POST /.netlify/functions/run-audit
 *
 * Env vars required (set in Netlify site settings):
 *   ANTHROPIC_API_KEY    - from master .env
 *   AIRTABLE_PAT         - from master .env (needs scope on AI Audit Tool base)
 *   AIRTABLE_AUDIT_BASE  - Airtable base ID for AI Audit Tool
 */

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
const AIRTABLE_PAT = process.env.AIRTABLE_PAT;
const AIRTABLE_BASE = process.env.AIRTABLE_AUDIT_BASE;

exports.handler = async (event) => {
  const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method not allowed' };

  // Fail loud if critical env vars are missing
  const missingEnv = [];
  if (!ANTHROPIC_KEY) missingEnv.push('ANTHROPIC_API_KEY');
  if (!AIRTABLE_PAT) missingEnv.push('AIRTABLE_PAT');
  if (!AIRTABLE_BASE) missingEnv.push('AIRTABLE_AUDIT_BASE');
  if (missingEnv.length) {
    console.error('Missing required env vars:', missingEnv.join(', '));
    return {
      statusCode: 500,
      headers: CORS,
      body: JSON.stringify({ error: 'Server configuration incomplete', missing: missingEnv })
    };
  }

  let url;
  try {
    const body = JSON.parse(event.body || '{}');
    url = normalizeUrl(body.url);
    if (!url) throw new Error('Invalid URL');
  } catch (e) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Invalid URL' }) };
  }

  try {
    // ---- Fetch primary assets in parallel --------------------------------
    const [homeRes, robotsRes, sitemapRes, llmsRes] = await Promise.all([
      safeFetch(url, { followRedirects: true }),
      safeFetch(url + '/robots.txt'),
      safeFetch(url + '/sitemap.xml'),
      safeFetch(url + '/llms.txt')
    ]);

    const html = homeRes.body || '';
    const robots = robotsRes.body || '';
    const sitemap = sitemapRes.body || '';
    const llms = llmsRes.body || '';

    // ---- Run 12 checks ---------------------------------------------------
    const checks = {
      schema:   checkSchema(html),
      llms:     checkLlmsTxt(llmsRes),
      bots:     checkBots(robots),
      sitemap:  checkSitemap(sitemapRes, sitemap),
      meta:     checkMeta(html),
      speed:    await checkSpeed(url),
      semantic: checkSemantic(html),
      aivoice:  checkAiVoice(html),
      chat:     checkChat(html),
      form:     checkForm(html),
      booking:  checkBooking(html),
      contact:  checkContact(html),
      fresh:    checkFresh(sitemap, html)
    };

    // ---- Sum score -------------------------------------------------------
    let score = 0;
    Object.values(checks).forEach(c => { score += c.awarded; });

    // ---- Get narrative from Claude --------------------------------------
    const narrative = await claudeNarrative(url, score, checks);

    // ---- Save to Airtable ------------------------------------------------
    const reportId = await saveReport(url, score, checks, narrative);

    // ---- Respond ---------------------------------------------------------
    return {
      statusCode: 200,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ score, reportId, checks, narrative })
    };
  } catch (err) {
    console.error('Audit failed:', err);
    return {
      statusCode: 500,
      headers: CORS,
      body: JSON.stringify({ error: 'Audit failed: ' + err.message })
    };
  }
};

/* ============================================================
   URL / FETCH HELPERS
============================================================ */

function normalizeUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    const parsed = new URL(u);
    return parsed.origin;
  } catch (e) { return ''; }
}

async function safeFetch(u, opts = {}) {
  try {
    const controller = new AbortController();
    const to = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(u, {
      signal: controller.signal,
      redirect: opts.followRedirects ? 'follow' : 'manual',
      headers: {
        'User-Agent': 'BWS-AuditBot/1.0 (+https://bowmanwebservices.com/ai-audit/)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });
    clearTimeout(to);
    const body = await res.text();
    return { ok: res.ok, status: res.status, body, headers: res.headers };
  } catch (e) {
    return { ok: false, status: 0, body: '', error: e.message };
  }
}

/* ============================================================
   THE 12 CHECKS — each returns { status, awarded, note? }
   status = 'pass' | 'warn' | 'fail'
============================================================ */

function checkSchema(html) {
  const jsonLdMatches = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi) || [];
  const count = jsonLdMatches.length;
  if (count >= 2) return { status: 'pass', awarded: 10, note: `${count} JSON-LD blocks found` };
  if (count === 1) return { status: 'warn', awarded: 6, note: 'Only one JSON-LD block — add more types (LocalBusiness, FAQ, etc)' };
  const hasMicrodata = /itemscope[\s=]/.test(html) || /itemtype=/.test(html);
  if (hasMicrodata) return { status: 'warn', awarded: 4, note: 'Legacy microdata found, upgrade to JSON-LD' };
  return { status: 'fail', awarded: 0, note: 'No structured data detected' };
}

function checkLlmsTxt(res) {
  if (res.ok && res.status === 200 && res.body && res.body.length > 50) {
    return { status: 'pass', awarded: 10, note: `Present (${res.body.length} chars)` };
  }
  if (res.ok && res.status === 200) {
    return { status: 'warn', awarded: 4, note: 'Exists but very short — add detail' };
  }
  return { status: 'fail', awarded: 0, note: 'No llms.txt file found' };
}

function checkBots(robots) {
  if (!robots) return { status: 'warn', awarded: 2, note: 'No robots.txt found' };
  const lower = robots.toLowerCase();
  const aiBots = ['gptbot', 'claudebot', 'perplexitybot', 'google-extended', 'ccbot'];
  let blockedCount = 0;
  let explicitAllow = 0;
  for (const bot of aiBots) {
    const re = new RegExp(`user-agent:\\s*${bot}[\\s\\S]*?disallow:\\s*\\/`, 'i');
    if (re.test(lower)) blockedCount++;
    const allowRe = new RegExp(`user-agent:\\s*${bot}[\\s\\S]*?(allow|disallow:\\s*$)`, 'i');
    if (allowRe.test(lower) && !re.test(lower)) explicitAllow++;
  }
  if (blockedCount >= 3) return { status: 'fail', awarded: 0, note: 'Multiple AI crawlers blocked' };
  if (blockedCount >= 1) return { status: 'warn', awarded: 2, note: `${blockedCount} AI crawler(s) blocked` };
  return { status: 'pass', awarded: 5, note: 'AI crawlers can access' };
}

function checkSitemap(res, body) {
  if (!res.ok || res.status !== 200) return { status: 'fail', awarded: 0, note: 'No sitemap.xml found' };
  const urlCount = (body.match(/<url>/g) || []).length;
  const sitemapCount = (body.match(/<sitemap>/g) || []).length;
  if (urlCount >= 10 || sitemapCount >= 1) return { status: 'pass', awarded: 5, note: `${urlCount} URLs indexed` };
  if (urlCount >= 1) return { status: 'warn', awarded: 3, note: `Only ${urlCount} URLs in sitemap` };
  return { status: 'warn', awarded: 2, note: 'Sitemap found but empty' };
}

function checkMeta(html) {
  const hasDesc = /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{50,}["']/i.test(html);
  const hasOgTitle = /<meta[^>]+property=["']og:title["']/i.test(html);
  const hasOgDesc = /<meta[^>]+property=["']og:description["']/i.test(html);
  const hasOgImage = /<meta[^>]+property=["']og:image["']/i.test(html);
  const hasTwitter = /<meta[^>]+name=["']twitter:card["']/i.test(html);
  let score = 0;
  if (hasDesc) score += 4;
  if (hasOgTitle) score += 2;
  if (hasOgDesc) score += 2;
  if (hasOgImage) score += 1;
  if (hasTwitter) score += 1;
  if (score >= 9) return { status: 'pass', awarded: 10, note: 'Description, OG, and Twitter tags present' };
  if (score >= 6) return { status: 'pass', awarded: 8, note: 'Most meta tags present' };
  if (score >= 3) return { status: 'warn', awarded: 5, note: 'Some meta tags missing' };
  return { status: 'fail', awarded: 1, note: 'Meta tags largely missing' };
}

async function checkSpeed(url) {
  // Use Google PageSpeed Insights API (no key needed for low volume)
  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=mobile`;
    const controller = new AbortController();
    const to = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(to);
    if (!res.ok) return { status: 'warn', awarded: 5, note: 'Could not measure speed' };
    const data = await res.json();
    const perfScore = Math.round((data.lighthouseResult?.categories?.performance?.score || 0) * 100);
    if (perfScore >= 80) return { status: 'pass', awarded: 10, note: `Mobile score ${perfScore}/100` };
    if (perfScore >= 50) return { status: 'warn', awarded: 6, note: `Mobile score ${perfScore}/100 — room to improve` };
    if (perfScore > 0) return { status: 'fail', awarded: 2, note: `Mobile score ${perfScore}/100 — slow` };
    return { status: 'warn', awarded: 5, note: 'Could not measure speed' };
  } catch (e) {
    return { status: 'warn', awarded: 5, note: 'Speed check timed out' };
  }
}

function checkSemantic(html) {
  const h1s = (html.match(/<h1[\s>]/gi) || []).length;
  const h2s = (html.match(/<h2[\s>]/gi) || []).length;
  if (h1s === 1 && h2s >= 2) return { status: 'pass', awarded: 5, note: `1 H1, ${h2s} H2s` };
  if (h1s === 1 && h2s >= 1) return { status: 'pass', awarded: 4, note: '1 H1, some H2s' };
  if (h1s === 0) return { status: 'fail', awarded: 0, note: 'No H1 found' };
  if (h1s > 1) return { status: 'warn', awarded: 2, note: `${h1s} H1 tags — should be exactly one` };
  return { status: 'warn', awarded: 3, note: 'Limited heading structure' };
}

function checkAiVoice(html) {
  const lower = html.toLowerCase();
  // Telnyx, Retell, Vapi, Bland, Synthflow, Air, Voiceflow-voice
  const markers = [
    'telnyx-ai-agent', 'telnyx.com/mcp', '@telnyx/ai-agent-widget',
    'retellai.com', 'vapi.ai', 'bland.ai', 'synthflow.ai',
    'air.ai/widget', 'play.ai/widget'
  ];
  for (const m of markers) {
    if (lower.includes(m)) return { status: 'pass', awarded: 10, note: `AI voice agent detected (${m.split('.')[0]})` };
  }
  return { status: 'fail', awarded: 0, note: 'No AI phone/voice agent found on site' };
}

function checkChat(html) {
  const lower = html.toLowerCase();
  const markers = [
    'intercom', 'drift.com', 'tawk.to', 'crisp.chat',
    'hubspot-messages', 'livechatinc', 'zendesk', 'tidio',
    'fbe-iframe', 'm.me/', 'chatwoot', 'gorgias',
    // Telnyx widget doubles as chat
    'telnyx-ai-agent'
  ];
  for (const m of markers) {
    if (lower.includes(m)) {
      const name = m.split('.')[0].replace(/-/g, ' ');
      return { status: 'pass', awarded: 5, note: `Chat widget: ${name}` };
    }
  }
  return { status: 'fail', awarded: 0, note: 'No chat widget detected' };
}

function checkForm(html) {
  const forms = (html.match(/<form[\s>]/gi) || []).length;
  if (forms === 0) return { status: 'fail', awarded: 0, note: 'No <form> element on homepage' };
  const lower = html.toLowerCase();
  // Signals of real-time alerting or modern form backends
  const pipelineMarkers = ['netlify', 'formspree', 'getform', 'n8n', 'webhook', 'zapier', 'make.com'];
  for (const m of pipelineMarkers) {
    if (lower.includes(m)) return { status: 'pass', awarded: 5, note: `Form wired to ${m}` };
  }
  if (forms >= 1) return { status: 'warn', awarded: 3, note: 'Form present but no modern alerting detected' };
  return { status: 'warn', awarded: 2 };
}

function checkBooking(html) {
  const lower = html.toLowerCase();
  const markers = [
    'calendly.com', 'acuityscheduling', 'squareup.com/appointments',
    'setmore.com', 'booksy.com', 'schedulicity', 'getsquire',
    'vagaro.com', 'mindbody', 'fresha.com', 'book.app', 'simplybook.me'
  ];
  for (const m of markers) {
    if (lower.includes(m)) {
      const name = m.split('.')[0];
      return { status: 'pass', awarded: 5, note: `Online booking: ${name}` };
    }
  }
  return { status: 'fail', awarded: 0, note: 'No online booking system detected' };
}

function checkContact(html) {
  const lower = html.toLowerCase();
  const hasPhone = /(?:tel:|phone|call)[^>]{0,20}(\+?\d[\d\s\-\(\)\.]{7,})|(\(?\d{3}\)?[\s\-\.]?\d{3}[\s\-\.]?\d{4})/.test(html);
  const hasEmail = /mailto:/i.test(html) || /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(html);
  const hasHours = /(hours?|mon[a-z]*|open(\s|ing))/i.test(lower) && /(am|pm|:\d\d)/i.test(lower);
  let score = 0;
  const found = [];
  if (hasPhone) { score += 4; found.push('phone'); }
  if (hasEmail) { score += 3; found.push('email'); }
  if (hasHours) { score += 3; found.push('hours'); }
  if (score >= 10) return { status: 'pass', awarded: 10, note: found.join(', ') + ' all findable' };
  if (score >= 7) return { status: 'pass', awarded: 8, note: found.join(', ') + ' present' };
  if (score >= 4) return { status: 'warn', awarded: 5, note: 'Missing: ' + ['phone','email','hours'].filter(x => !found.includes(x)).join(', ') };
  return { status: 'fail', awarded: 1, note: 'Contact info hard to find' };
}

function checkFresh(sitemap, html) {
  const lastmods = sitemap.match(/<lastmod>([^<]+)<\/lastmod>/g) || [];
  if (lastmods.length === 0) {
    // Try to find date patterns in HTML as fallback
    const currentYear = new Date().getFullYear();
    if (html.includes(String(currentYear))) return { status: 'warn', awarded: 5, note: 'Current year mentioned but no sitemap dates' };
    return { status: 'warn', awarded: 3, note: 'No freshness signals found' };
  }
  // Find the most recent date
  let newest = 0;
  for (const lm of lastmods) {
    const dateStr = lm.replace(/<\/?lastmod>/g, '');
    const t = Date.parse(dateStr);
    if (!isNaN(t) && t > newest) newest = t;
  }
  if (!newest) return { status: 'warn', awarded: 3, note: 'Could not parse sitemap dates' };
  const daysAgo = Math.floor((Date.now() - newest) / 86400000);
  if (daysAgo <= 30) return { status: 'pass', awarded: 10, note: `Updated ${daysAgo} days ago` };
  if (daysAgo <= 90) return { status: 'pass', awarded: 8, note: `Updated ${daysAgo} days ago` };
  if (daysAgo <= 180) return { status: 'warn', awarded: 5, note: `${daysAgo} days since last update` };
  if (daysAgo <= 365) return { status: 'warn', awarded: 3, note: `${daysAgo} days since last update` };
  return { status: 'fail', awarded: 0, note: `Over a year since last update` };
}

/* ============================================================
   CLAUDE NARRATIVE
============================================================ */

async function claudeNarrative(url, score, checks) {
  if (!ANTHROPIC_KEY) {
    return defaultNarrative(url, score, checks);
  }

  const checkSummary = Object.entries(checks).map(([key, c]) => {
    return `- ${key}: ${c.status} (${c.awarded} pts) ${c.note ? '— ' + c.note : ''}`;
  }).join('\n');

  const prompt = `You are the voice of Bowman Web Services, a Daytona Beach AI + web agency run by Tom Bowman Jr. Tom is direct, honest, 25 years in business, 15+ years in SEO. No fluff. No hype.

Write the "Your AI readiness plan" section for this audit report. Exactly 2 paragraphs. Max 180 words total.

Paragraph 1: Honest assessment of where this site stands. Name specific strengths first (what they're doing right). Then name the 2-3 biggest gaps by their real names (llms.txt, AI phone agent, chat widget, booking, etc.).

Paragraph 2: Quantify the score improvement if the top 3 gaps are fixed. Include the math: "fixing X, Y, Z would move the score from ${score} to about [new score]." Then recommend the single most important next step.

Rules:
- Use <strong> HTML tags around specific technical terms and the score numbers
- No markdown, no asterisks, just plain HTML with <p> and <strong> tags
- Write like a plainspoken expert, not a marketer
- Do not mention "BWS" or "Bowman Web Services" by name in the narrative
- Do not use words like "leverage", "synergy", "unlock", "empower"
- If the score is high (70+), be genuinely complimentary — don't manufacture gaps

URL audited: ${url}
Total score: ${score}/100

Checks:
${checkSummary}

Respond with ONLY the two <p> paragraphs. No intro, no outro.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 800,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('Claude API error:', res.status, err);
      return defaultNarrative(url, score, checks);
    }
    const data = await res.json();
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    return text || defaultNarrative(url, score, checks);
  } catch (e) {
    console.error('Claude call failed:', e);
    return defaultNarrative(url, score, checks);
  }
}

function defaultNarrative(url, score, checks) {
  const fails = Object.entries(checks).filter(([_, c]) => c.status === 'fail').slice(0, 3).map(([k]) => k);
  const potential = Math.min(score + 25, 95);
  return `<p>This site scored ${score} out of 100. The biggest opportunities are in: ${fails.join(', ')}.</p>` +
         `<p>Addressing those three alone would move the score from ${score} to roughly ${potential}. A 30-minute strategy call can map the sequence.</p>`;
}

/* ============================================================
   AIRTABLE — save report, return reportId
============================================================ */

async function saveReport(url, score, checks, narrative) {
  const reportId = slugForUrl(url);
  if (!AIRTABLE_PAT || !AIRTABLE_BASE) {
    console.warn('Airtable not configured — skipping save');
    return reportId;
  }
  try {
    const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/reports`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AIRTABLE_PAT}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fields: {
          report_id: reportId,
          url: url,
          score: score,
          checks_json: JSON.stringify(checks),
          narrative: narrative,
          created_at: new Date().toISOString()
        }
      })
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('Airtable save failed:', res.status, err);
    }
  } catch (e) {
    console.error('Airtable save error:', e);
  }
  return reportId;
}

function slugForUrl(u) {
  try {
    const h = new URL(u).hostname.replace(/^www\./, '').replace(/[^a-z0-9]/gi, '-').toLowerCase();
    const r = Math.random().toString(36).slice(2, 6);
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    return `${h}-${d}-${r}`;
  } catch (e) {
    return 'site-' + Date.now().toString(36);
  }
}
