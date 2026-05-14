<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
  exclude-result-prefixes="sitemap xhtml">

  <xsl:output method="html" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/">
    <html lang="en">
    <head>
      <meta charset="UTF-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>Site Map &#8212; Bowman Web Services LLC</title>
      <meta name="robots" content="noindex"/>
      <style>
        :root {
          --slate: #0f172a; --blue: #2563eb; --amber: #f59e0b;
          --green: #10b981; --white: #fff; --light: #f8fafc;
          --border: #e2e8f0; --text-mid: #475569; --text-light: #94a3b8;
          --font-heading: "DM Serif Display", Georgia, serif;
          --font-body: "DM Sans", system-ui, sans-serif;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: var(--font-body); background: var(--light); color: var(--slate); line-height: 1.6; }
        a { color: var(--blue); text-decoration: none; }
        a:hover { text-decoration: underline; }

        /* Header */
        .sm-header { background: var(--slate); padding: 1.25rem 0; border-bottom: 3px solid var(--amber); }
        .sm-header-inner {
          max-width: 1100px; margin: 0 auto; padding: 0 1.5rem;
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem;
        }
        .sm-brand { color: var(--white); font-family: var(--font-heading); font-size: 1.25rem; font-weight: 400; }
        .sm-brand span { color: var(--amber); }
        .sm-back { color: #94a3b8; font-size: .85rem; display: flex; align-items: center; gap: .4rem; }
        .sm-back:hover { color: var(--white); text-decoration: none; }

        /* Hero */
        .sm-hero { background: linear-gradient(135deg,#1e293b 0%,#1e3a5f 100%); color: var(--white); padding: 2.5rem 1.5rem; text-align: center; }
        .sm-hero h1 { font-family: var(--font-heading); font-size: 2rem; font-weight: 400; margin-bottom: .5rem; }
        .sm-hero p { color: rgba(255,255,255,.7); font-size: .9rem; }
        .sm-count {
          display: inline-block; background: rgba(245,158,11,.15); border: 1px solid rgba(245,158,11,.35);
          color: var(--amber); font-size: .78rem; font-weight: 700; letter-spacing: .05em;
          padding: .3rem .9rem; border-radius: 100px; margin-top: .75rem;
        }

        /* Layout */
        .sm-main { max-width: 1100px; margin: 2rem auto; padding: 0 1.5rem 4rem; }

        .sm-section { margin-bottom: 2.75rem; }
        .sm-section-title {
          font-family: var(--font-heading); font-size: 1.15rem; font-weight: 400;
          color: var(--slate); border-left: 4px solid var(--amber);
          padding: .4rem 0 .4rem .85rem; margin-bottom: 1rem;
          background: #fffbeb; border-radius: 0 6px 6px 0;
        }

        /* Card grid */
        .sm-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(320px,1fr)); gap: .65rem; }

        .sm-item {
          background: var(--white); border: 1px solid var(--border); border-radius: 10px;
          padding: 1rem 1.1rem; display: flex; align-items: flex-start; gap: .65rem;
          transition: border-color .15s, box-shadow .15s, transform .15s;
        }
        .sm-item:hover { border-color: var(--blue); box-shadow: 0 3px 16px rgba(37,99,235,.09); transform: translateY(-1px); }

        .sm-dot { width: 8px; height: 8px; background: var(--green); border-radius: 50%; flex-shrink: 0; margin-top: .45rem; }

        .sm-body { flex: 1; min-width: 0; }

        /* Keyword anchor — the main clickable label */
        .sm-keyword {
          display: block; font-size: .93rem; font-weight: 700; color: var(--slate);
          line-height: 1.35; margin-bottom: .2rem;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .sm-keyword:hover { color: var(--blue); text-decoration: none; }

        /* Short description */
        .sm-desc {
          font-size: .78rem; color: var(--text-mid); line-height: 1.5;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
          margin-bottom: .25rem;
        }

        /* URL + date row */
        .sm-meta { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; margin-top: .2rem; }
        .sm-url { font-size: .7rem; color: var(--text-light); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px; }
        .sm-date { font-size: .68rem; color: var(--text-light); white-space: nowrap; }
        .sm-sep { color: var(--border); font-size: .7rem; }

        .sm-priority { font-size: .68rem; background: var(--slate); color: rgba(255,255,255,.55); padding: .1rem .4rem; border-radius: 4px; flex-shrink: 0; margin-top: .2rem; }

        /* Footer */
        .sm-footer { background: var(--slate); color: #94a3b8; text-align: center; padding: 1.5rem; font-size: .82rem; }
        .sm-footer a { color: #cbd5e1; }
        .sm-footer a:hover { color: var(--white); }

        @media (max-width:640px) {
          .sm-grid { grid-template-columns: 1fr; }
          .sm-hero h1 { font-size: 1.5rem; }
        }
      </style>
    </head>
    <body>

      <div class="sm-header">
        <div class="sm-header-inner">
          <span class="sm-brand">Bowman <span>Web Services</span> LLC</span>
          <a href="/" class="sm-back">&#8592; Back to homepage</a>
        </div>
      </div>

      <div class="sm-hero">
        <h1>Site Map</h1>
        <p>Complete index of all pages on bowmanwebservices.com</p>
        <span class="sm-count">
          <xsl:value-of select="count(sitemap:urlset/sitemap:url)"/> URLs indexed
        </span>
      </div>

      <div class="sm-main">

        <!-- Services -->
        <div class="sm-section">
          <div class="sm-section-title">&#128295; Services</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/services/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- AI & Hotel Marketing -->
        <div class="sm-section">
          <div class="sm-section-title">&#129504; AI &amp; Hotel Marketing</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/ai/') or contains(sitemap:loc,'/ai-audit') or contains(sitemap:loc,'/ai-daytona')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Industries -->
        <div class="sm-section">
          <div class="sm-section-title">&#127968; Industries</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/industries/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Blog -->
        <div class="sm-section">
          <div class="sm-section-title">&#128196; Blog &amp; Guides</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/blog/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Case Studies + Projects -->
        <div class="sm-section">
          <div class="sm-section-title">&#128202; Case Studies &amp; Projects</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/case-studies/') or contains(sitemap:loc,'/projects/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Locations -->
        <div class="sm-section">
          <div class="sm-section-title">&#128205; Locations</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/locations/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Changing Timeshare -->
        <div class="sm-section">
          <div class="sm-section-title">&#127916; Changing Timeshare</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc,'/changing-timeshare/')]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

        <!-- Core Pages -->
        <div class="sm-section">
          <div class="sm-section-title">&#127968; Core Pages</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[
              not(contains(sitemap:loc,'/services/')) and
              not(contains(sitemap:loc,'/industries/')) and
              not(contains(sitemap:loc,'/blog/')) and
              not(contains(sitemap:loc,'/ai/')) and
              not(contains(sitemap:loc,'/ai-audit')) and
              not(contains(sitemap:loc,'/ai-daytona')) and
              not(contains(sitemap:loc,'/case-studies/')) and
              not(contains(sitemap:loc,'/projects/')) and
              not(contains(sitemap:loc,'/locations/')) and
              not(contains(sitemap:loc,'/changing-timeshare/'))
            ]">
              <xsl:sort select="sitemap:loc"/>
              <xsl:call-template name="sm-card"/>
            </xsl:for-each>
          </div>
        </div>

      </div><!-- /sm-main -->

      <div class="sm-footer">
        <strong>Bowman Web Services LLC</strong> &#183; Port Orange, FL &#183;
        <a href="/">bowmanwebservices.com</a> &#183;
        <a href="/contact/">Contact</a>
      </div>

    </body>
    </html>
  </xsl:template>

  <!-- ─────── Reusable card template ─────── -->
  <xsl:template name="sm-card">
    <div class="sm-item">
      <span class="sm-dot"/>
      <div class="sm-body">

        <!-- Keyword title as the clickable link -->
        <a class="sm-keyword" href="{sitemap:loc}">
          <xsl:choose>
            <xsl:when test="normalize-space(pagetitle) != ''">
              <xsl:value-of select="pagetitle"/>
            </xsl:when>
            <xsl:otherwise>
              <xsl:value-of select="sitemap:loc"/>
            </xsl:otherwise>
          </xsl:choose>
        </a>

        <!-- 2-line description -->
        <xsl:if test="normalize-space(pagedesc) != ''">
          <div class="sm-desc"><xsl:value-of select="pagedesc"/></div>
        </xsl:if>

        <!-- URL + date in muted small text below -->
        <div class="sm-meta">
          <span class="sm-url"><xsl:value-of select="sitemap:loc"/></span>
          <xsl:if test="sitemap:lastmod">
            <span class="sm-sep">&#183;</span>
            <span class="sm-date">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></span>
          </xsl:if>
        </div>

      </div>
      <xsl:if test="sitemap:priority and sitemap:priority > 0.5">
        <span class="sm-priority"><xsl:value-of select="sitemap:priority"/></span>
      </xsl:if>
    </div>
  </xsl:template>

</xsl:stylesheet>