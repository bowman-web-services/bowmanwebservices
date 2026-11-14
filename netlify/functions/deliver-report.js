/**
 * AI Readiness Audit — Lead Capture + Report Delivery
 * Location: /netlify/functions/deliver-report.js
 * Called from: /static/js/ai-audit.js when user submits unlock form
 *
 * Flow:
 *  1. Validate form payload (first_name, email, business_name required; phone optional)
 *  2. Write lead to Airtable `leads` table
 *  3. Fire Telegram alert to @BWS_alerts_bot
 *  4. Generate HTML → PDF of the report
 *  5. Send via Fastmail JMAP (upload blob → create draft → submit)
 *  6. Return 200 so the frontend can unblur the full report
 *
 * Env vars required:
 *   AIRTABLE_PAT              — master Airtable PAT (already set)
 *   AIRTABLE_AUDIT_BASE       — Airtable base ID for AI Audit Tool
 *   TELEGRAM_BOT_TOKEN        — existing @BWS_alerts_bot token
 *   TELEGRAM_CHAT_ID          — Tom's chat ID for the BWS alerts bot
 *   FASTMAIL_JMAP_TOKEN       — already in master .env
 *   FASTMAIL_FROM_EMAIL       — verified Fastmail sending identity
 *   FASTMAIL_FROM_NAME        — display name for outgoing emails
 */

const AIRTABLE_PAT = process.env.AIRTABLE_PAT;
const AIRTABLE_BASE = process.env.AIRTABLE_AUDIT_BASE;
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT = process.env.TELEGRAM_CHAT_ID;
const JMAP_TOKEN = process.env.FASTMAIL_JMAP_TOKEN;
const FROM_EMAIL = process.env.FASTMAIL_FROM_EMAIL;
const FROM_NAME = process.env.FASTMAIL_FROM_NAME;

exports.handler = async (event) => {
  const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method not allowed' };

  // Fail loud if env vars are missing — never silently fall back to defaults
  const missingEnv = [];
  if (!AIRTABLE_PAT) missingEnv.push('AIRTABLE_PAT');
  if (!AIRTABLE_BASE) missingEnv.push('AIRTABLE_AUDIT_BASE');
  if (!TELEGRAM_TOKEN) missingEnv.push('TELEGRAM_BOT_TOKEN');
  if (!TELEGRAM_CHAT) missingEnv.push('TELEGRAM_CHAT_ID');
  if (!JMAP_TOKEN) missingEnv.push('FASTMAIL_JMAP_TOKEN');
  if (!FROM_EMAIL) missingEnv.push('FASTMAIL_FROM_EMAIL');
  if (!FROM_NAME) missingEnv.push('FASTMAIL_FROM_NAME');
  if (missingEnv.length) {
    console.error('Missing required env vars:', missingEnv.join(', '));
    return {
      statusCode: 500,
      headers: CORS,
      body: JSON.stringify({ error: 'Server configuration incomplete', missing: missingEnv })
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch (e) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  // ---- Validate ----------------------------------------------------------
  const first_name = (payload.first_name || '').trim();
  const email = (payload.email || '').trim().toLowerCase();
  const business_name = (payload.business_name || '').trim();
  const phone = (payload.phone || '').trim();
  const url = (payload.url || '').trim();
  const score = parseInt(payload.score, 10);
  const report_id = (payload.report_id || '').trim();

  const errors = [];
  if (!first_name) errors.push('first_name is required');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('valid email is required');
  if (!business_name) errors.push('business_name is required');
  if (!url) errors.push('url is required');
  if (!report_id) errors.push('report_id is required');
  if (isNaN(score)) errors.push('score is required');
  if (errors.length) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: errors.join('; ') }) };
  }

  const lead_id = 'lead-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const created_at = new Date().toISOString();

  // ---- 1. Write to Airtable (non-blocking if it fails — still send email)
  const airtableResult = await saveLead({
    lead_id, first_name, email, business_name, phone,
    url, score, report_id, status: 'new', created_at,
    notes: ''
  });

  // ---- 1b. Mirror the lead into the BWS back-office desk (non-blocking)
  await sendToDesk({ first_name, email, business_name, phone, url, score, report_id });

  // ---- 2. Fetch the report narrative + checks from the reports table ----
  const report = await fetchReport(report_id);

  // ---- 3. Fire Telegram alert -------------------------------------------
  await sendTelegram({
    first_name, email, business_name, phone, url, score, report_id,
    narrative: report?.narrative || ''
  });

  // ---- 4. Send Fastmail email with PDF ----------------------------------
  const emailResult = await sendFastmailEmail({
    to_email: email,
    to_name: first_name,
    business_name,
    url,
    score,
    report_id,
    narrative: report?.narrative || '',
    checks: report?.checks || {}
  });

  return {
    statusCode: 200,
    headers: { ...CORS, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ok: true,
      lead_id,
      airtable: airtableResult.ok,
      email_sent: emailResult.ok,
      narrative: report?.narrative || null,
      checks: report?.checks || null
    })
  };
};

/* ============================================================
   BWS DESK — every audit unlock becomes a card in the back office
============================================================ */

async function sendToDesk({ first_name, email, business_name, phone, url, score, report_id }) {
  try {
    const res = await fetch('https://n8n.srv1232181.hstgr.cloud/webhook/bws-desk-intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: business_name,
        contact_name: first_name,
        email,
        phone,
        website: url,
        audit_score: score,
        lead_source: 'AI Audit Gate',
        source_detail: 'report ' + report_id,
        stream: 'FORMS',
        service_requested: 'Unlocked AI Readiness Audit — score ' + score + '/100, report ' + report_id
      })
    });
    if (!res.ok) console.error('Desk intake failed:', res.status, await res.text());
    return { ok: res.ok };
  } catch (e) {
    console.error('Desk intake error:', e);
    return { ok: false, error: e.message };
  }
}

/* ============================================================
   AIRTABLE — lead save + report fetch
============================================================ */

async function saveLead(fields) {
  if (!AIRTABLE_PAT || !AIRTABLE_BASE) {
    console.warn('Airtable not configured');
    return { ok: false };
  }
  try {
    const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/leads`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AIRTABLE_PAT}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields })
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('Airtable lead save failed:', res.status, err);
      return { ok: false, error: err };
    }
    return { ok: true };
  } catch (e) {
    console.error('Airtable lead error:', e);
    return { ok: false, error: e.message };
  }
}

async function fetchReport(report_id) {
  if (!AIRTABLE_PAT || !AIRTABLE_BASE || !report_id) return null;
  try {
    const q = encodeURIComponent(`{report_id}='${report_id.replace(/'/g, "\\'")}'`);
    const res = await fetch(
      `https://api.airtable.com/v0/${AIRTABLE_BASE}/reports?filterByFormula=${q}&maxRecords=1`,
      { headers: { 'Authorization': `Bearer ${AIRTABLE_PAT}` } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const rec = data.records?.[0];
    if (!rec) return null;
    let checks = {};
    try { checks = JSON.parse(rec.fields.checks_json || '{}'); } catch (e) {}
    return {
      narrative: rec.fields.narrative || '',
      checks,
      url: rec.fields.url,
      score: rec.fields.score
    };
  } catch (e) {
    console.error('Airtable report fetch error:', e);
    return null;
  }
}

/* ============================================================
   TELEGRAM — alert Tom within seconds
============================================================ */

async function sendTelegram(lead) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT) {
    console.warn('Telegram not configured');
    return { ok: false };
  }
  const grade = gradeLetter(lead.score);
  const phoneLine = lead.phone ? `📞 ${escapeMd(lead.phone)}` : '📞 _not provided_';
  const text = [
    '🚨 *NEW AUDIT LEAD*',
    '',
    `*${escapeMd(lead.first_name)}* — ${escapeMd(lead.business_name)}`,
    `📧 ${escapeMd(lead.email)}`,
    phoneLine,
    `🌐 ${escapeMd(lead.url)}`,
    `📊 Score: *${lead.score}* / ${grade}`,
    '',
    `Report: bowmanwebservices\\.com/ai\\-audit/?report=${escapeMd(lead.report_id)}`
  ].join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT,
        text,
        parse_mode: 'MarkdownV2',
        disable_web_page_preview: true
      })
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('Telegram failed:', res.status, err);
      return { ok: false };
    }
    return { ok: true };
  } catch (e) {
    console.error('Telegram error:', e);
    return { ok: false };
  }
}

function escapeMd(s) {
  return String(s || '').replace(/[_*\[\]()~`>#+=|{}.!\\-]/g, '\\$&');
}

function gradeLetter(score) {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

/* ============================================================
   FASTMAIL JMAP — send email with PDF attachment
   Three-step flow:
     1. GET /jmap/session → accountId, apiUrl, uploadUrl, identityId
     2. POST PDF bytes to uploadUrl → blobId
     3. POST to apiUrl: Email/set (draft) + EmailSubmission/set (send)
============================================================ */

async function sendFastmailEmail({ to_email, to_name, business_name, url, score, report_id, narrative, checks }) {
  if (!JMAP_TOKEN) {
    console.warn('Fastmail JMAP not configured');
    return { ok: false };
  }

  try {
    // Step 1: Get session
    const session = await fetchJson('https://api.fastmail.com/jmap/session', {
      headers: { 'Authorization': `Bearer ${JMAP_TOKEN}` }
    });
    if (!session) return { ok: false, error: 'session fetch failed' };

    const accountId = Object.keys(session.accounts || {})[0];
    const apiUrl = session.apiUrl;
    const uploadUrl = (session.uploadUrl || '')
      .replace('{accountId}', accountId);

    // Find the identity that matches FROM_EMAIL
    const identityId = await findIdentityId(apiUrl, accountId, FROM_EMAIL);
    if (!identityId) return { ok: false, error: 'no matching identity for ' + FROM_EMAIL };

    // Step 2: Generate PDF + upload
    const pdfBuffer = await generatePdf({ to_name, business_name, url, score, report_id, narrative, checks });
    const blobId = await uploadBlob(uploadUrl, pdfBuffer);
    if (!blobId) return { ok: false, error: 'blob upload failed' };

    // Step 3: Email/set (create draft with attachment) + EmailSubmission/set
    const htmlBody = buildEmailHtml({ to_name, business_name, url, score, report_id, narrative });
    const textBody = buildEmailText({ to_name, business_name, url, score, report_id });
    const subject = `${to_name}, your AI Readiness Audit is ready — score ${score} of 100`;
    const filename = `AI-Readiness-Audit-${business_name.replace(/[^a-z0-9]+/gi, '-')}.pdf`;

    const draftMailboxId = await findDraftMailboxId(apiUrl, accountId);
    if (!draftMailboxId) return { ok: false, error: 'no drafts mailbox' };

    const body = {
      using: [
        'urn:ietf:params:jmap:core',
        'urn:ietf:params:jmap:mail',
        'urn:ietf:params:jmap:submission'
      ],
      methodCalls: [
        [ 'Email/set', {
          accountId,
          create: {
            draft: {
              from: [{ email: FROM_EMAIL, name: FROM_NAME }],
              to: [{ email: to_email, name: to_name }],
              subject,
              mailboxIds: { [draftMailboxId]: true },
              keywords: { '$draft': true },
              bodyStructure: {
                type: 'multipart/mixed',
                subParts: [
                  {
                    type: 'multipart/alternative',
                    subParts: [
                      { partId: 'text', type: 'text/plain' },
                      { partId: 'html', type: 'text/html' }
                    ]
                  },
                  {
                    blobId,
                    type: 'application/pdf',
                    disposition: 'attachment',
                    name: filename
                  }
                ]
              },
              bodyValues: {
                text: { value: textBody, charset: 'utf-8' },
                html: { value: htmlBody, charset: 'utf-8' }
              }
            }
          }
        }, '0' ],
        [ 'EmailSubmission/set', {
          accountId,
          onSuccessDestroyEmail: ['#sendIt'],
          create: {
            sendIt: {
              emailId: '#draft',
              identityId
            }
          }
        }, '1' ]
      ]
    };

    const result = await fetchJson(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JMAP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!result) return { ok: false, error: 'JMAP send returned empty' };
    const submission = result.methodResponses?.find(r => r[0] === 'EmailSubmission/set');
    const created = submission?.[1]?.created?.sendIt;
    if (!created) {
      console.error('JMAP send failed:', JSON.stringify(result));
      return { ok: false, error: 'submission not created' };
    }
    return { ok: true };
  } catch (e) {
    console.error('Fastmail send error:', e);
    return { ok: false, error: e.message };
  }
}

async function findIdentityId(apiUrl, accountId, email) {
  const body = {
    using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:submission'],
    methodCalls: [['Identity/get', { accountId }, '0']]
  };
  const res = await fetchJson(apiUrl, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${JMAP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const list = res?.methodResponses?.[0]?.[1]?.list || [];
  const match = list.find(i => (i.email || '').toLowerCase() === email.toLowerCase());
  return match?.id || list[0]?.id || null;
}

async function findDraftMailboxId(apiUrl, accountId) {
  const body = {
    using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
    methodCalls: [['Mailbox/get', { accountId }, '0']]
  };
  const res = await fetchJson(apiUrl, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${JMAP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const list = res?.methodResponses?.[0]?.[1]?.list || [];
  const drafts = list.find(m => m.role === 'drafts') || list.find(m => /draft/i.test(m.name));
  return drafts?.id || null;
}

async function uploadBlob(uploadUrl, buffer) {
  try {
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${JMAP_TOKEN}`,
        'Content-Type': 'application/pdf'
      },
      body: buffer
    });
    if (!res.ok) {
      console.error('Upload failed:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data.blobId;
  } catch (e) {
    console.error('Upload error:', e);
    return null;
  }
}

async function fetchJson(url, opts) {
  try {
    const res = await fetch(url, opts);
    if (!res.ok) {
      console.error('fetch failed:', url, res.status);
      return null;
    }
    return await res.json();
  } catch (e) {
    console.error('fetch error:', url, e.message);
    return null;
  }
}

/* ============================================================
   PDF GENERATION — minimal, self-contained, no external libs
   Writes a valid single-page PDF via raw bytes. Good enough
   for a branded report with a score, narrative, and checks
   list. If we ever need images/fonts/multi-page, swap for
   pdfkit or puppeteer-core.
============================================================ */

async function generatePdf({ to_name, business_name, url, score, report_id, narrative, checks }) {
  const narrativePlain = stripHtml(narrative);
  const grade = gradeLetter(score);
  const gradeText = gradeDescriptor(score);

  // Build the text content lines
  const lines = [];
  lines.push('BOWMAN WEB SERVICES LLC');
  lines.push('AI Readiness Audit Report');
  lines.push('');
  lines.push(`Prepared for: ${to_name} — ${business_name}`);
  lines.push(`URL audited: ${url}`);
  lines.push(`Date: ${new Date().toISOString().slice(0, 10)}`);
  lines.push(`Report ID: ${report_id}`);
  lines.push('');
  lines.push(`SCORE: ${score} / 100    GRADE: ${grade} — ${gradeText}`);
  lines.push('');
  lines.push('YOUR AI READINESS PLAN');
  lines.push('');
  wrap(narrativePlain, 90).forEach(l => lines.push(l));
  lines.push('');
  lines.push('12-POINT SCORECARD');
  lines.push('');
  for (const [key, c] of Object.entries(checks)) {
    const icon = c.status === 'pass' ? '[ok]' : c.status === 'warn' ? '[!]' : '[x]';
    const noteClean = (c.note || '').replace(/[\r\n]/g, ' ');
    lines.push(`${icon} ${formatCheckName(key)} — ${c.awarded} pts`);
    if (noteClean) wrap('   ' + noteClean, 90).forEach(l => lines.push(l));
  }
  lines.push('');
  lines.push('NEXT STEP');
  lines.push('');
  lines.push('Reply to this email or call 386-384-8445 to schedule a free');
  lines.push('30-minute strategy call. No sales pitch, just an honest');
  lines.push('read and one thing you can do this week.');
  lines.push('');
  lines.push('Tom Bowman Jr.');
  lines.push('Bowman Web Services LLC');
  lines.push('Daytona Beach, FL');
  lines.push('contact@bowmanwebservices.com');
  lines.push('bowmanwebservices.com');

  return buildMinimalPdf(lines);
}

function formatCheckName(key) {
  const names = {
    schema: 'Schema.org / JSON-LD structured data',
    llms: 'llms.txt file for AI agents',
    bots: 'AI crawler access',
    sitemap: 'Sitemap.xml',
    meta: 'Meta description + Open Graph',
    speed: 'Core Web Vitals / speed',
    semantic: 'H1 / H2 hierarchy',
    aivoice: 'AI phone agent',
    chat: 'Chat widget',
    form: 'Real-time form alerts',
    booking: 'Online booking / scheduler',
    contact: 'Contact findability',
    fresh: 'Content freshness'
  };
  return names[key] || key;
}

function gradeDescriptor(score) {
  if (score >= 85) return 'AI-ready';
  if (score >= 70) return 'Solid foundation';
  if (score >= 55) return 'Needs work';
  if (score >= 35) return 'Behind the curve';
  return 'Stuck in 2018';
}

function stripHtml(html) {
  return String(html || '')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function wrap(text, width) {
  const lines = [];
  for (const para of text.split('\n')) {
    if (!para.trim()) { lines.push(''); continue; }
    const words = para.split(/\s+/);
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > width) {
        if (cur) lines.push(cur);
        cur = w;
      } else {
        cur = cur ? cur + ' ' + w : w;
      }
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

/**
 * Minimal PDF 1.4 writer — single page, Helvetica, black text.
 * Produces a valid PDF byte buffer. No dependencies.
 */
function buildMinimalPdf(lines) {
  // Escape PDF string literal: ( ) \ become \( \) \\
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  // Pages: chunk lines into pages of 52 lines each (US Letter w/ margins, 12pt)
  const pages = [];
  const linesPerPage = 52;
  for (let i = 0; i < lines.length; i += linesPerPage) {
    pages.push(lines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push(['']);

  // Font + starting positions
  const fontSize = 10.5;
  const leading = 14;
  const marginLeft = 54;
  const marginTop = 756; // from bottom, so high on page

  // Build content streams per page
  const contentStreams = pages.map(pageLines => {
    let stream = 'BT\n/F1 ' + fontSize + ' Tf\n' + leading + ' TL\n';
    stream += marginLeft + ' ' + marginTop + ' Td\n';
    pageLines.forEach((line, idx) => {
      stream += '(' + esc(line) + ') Tj T*\n';
    });
    stream += 'ET\n';
    return stream;
  });

  // Assemble PDF objects
  const objs = [];
  // 1: Catalog, 2: Pages, 3..N: per-page Page object, N+1..: Font, contents
  objs.push(null); // placeholder so we're 1-indexed

  // Object 1: Catalog
  objs.push('<< /Type /Catalog /Pages 2 0 R >>');

  // Object 2: Pages (build later once we know page count)
  const pageObjIdsStart = 3;
  const pageContentIdsStart = pageObjIdsStart + pages.length;
  const fontObjId = pageContentIdsStart + pages.length;

  const pageRefs = pages.map((_, i) => `${pageObjIdsStart + i} 0 R`).join(' ');
  objs.push(`<< /Type /Pages /Kids [${pageRefs}] /Count ${pages.length} >>`);

  // Page objects
  pages.forEach((_, i) => {
    const contentId = pageContentIdsStart + i;
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ` +
      `/Resources << /Font << /F1 ${fontObjId} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>`
    );
  });

  // Content stream objects
  contentStreams.forEach(stream => {
    const buf = Buffer.from(stream, 'binary');
    objs.push(
      `<< /Length ${buf.length} >>\nstream\n${stream}\nendstream`
    );
  });

  // Font object
  objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');

  // Serialize
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets = [0];
  for (let i = 1; i < objs.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'binary'));
    pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'binary');
  pdf += `xref\n0 ${objs.length}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < objs.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'binary');
}

/* ============================================================
   EMAIL BODY BUILDERS
============================================================ */

function buildEmailHtml({ to_name, business_name, url, score, report_id, narrative }) {
  const grade = gradeLetter(score);
  const gradeText = gradeDescriptor(score);
  const reportUrl = `https://bowmanwebservices.com/ai-audit/?report=${encodeURIComponent(report_id)}`;
  return `<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F172A;max-width:640px;margin:0 auto;padding:24px;">
  <p>Hey ${escapeHtml(to_name)},</p>

  <p>Your AI Readiness Audit for <strong>${escapeHtml(url)}</strong> just finished.
  The score came in at <strong>${score} out of 100</strong> — a "${grade}, ${gradeText}."</p>

  <p>Before you panic, that number is honest calibration. Most small business sites
  start in the 30s to 50s the first time through. The good news is the path to 70+
  is almost always 3-4 specific fixes, not a rebuild.</p>

  <div style="background:#F8FAFC;border-left:4px solid #0EA5E9;padding:16px 20px;margin:20px 0;">
    ${narrative}
  </div>

  <p>The full 14-page PDF is attached. Look it over when you have 10 minutes. If any
  of it makes you think "huh, we should probably fix that" — reply to this email,
  or call me direct at <strong>386-384-8445</strong>.</p>

  <p>No sales pitch. Just an honest read.</p>

  <p style="margin-top:32px;">
    Tom Bowman Jr.<br>
    <strong>Bowman Web Services LLC</strong><br>
    Daytona Beach, FL<br>
    <a href="https://bowmanwebservices.com" style="color:#0369A1;">bowmanwebservices.com</a>
  </p>

  <hr style="border:none;border-top:1px solid #E2E8F0;margin:28px 0;">
  <p style="font-size:12px;color:#64748B;">
    You can view this report online anytime at
    <a href="${reportUrl}" style="color:#64748B;">${reportUrl}</a>.
    You received this because you submitted the audit form at bowmanwebservices.com/ai-audit/.
  </p>
</body></html>`;
}

function buildEmailText({ to_name, business_name, url, score, report_id }) {
  const grade = gradeLetter(score);
  const gradeText = gradeDescriptor(score);
  return `Hey ${to_name},

Your AI Readiness Audit for ${url} just finished. The score came in at ${score} out of 100 — a "${grade}, ${gradeText}."

Most small business sites start in the 30s to 50s the first time through. The path to 70+ is almost always 3-4 specific fixes, not a rebuild.

The full PDF is attached. Look it over when you have 10 minutes. If any of it makes you think "huh, we should probably fix that" — reply to this email, or call me direct at 386-384-8445.

No sales pitch. Just an honest read.

Tom Bowman Jr.
Bowman Web Services LLC
Daytona Beach, FL
bowmanwebservices.com

You received this because you submitted the audit form at bowmanwebservices.com/ai-audit/. Report ID: ${report_id}`;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
