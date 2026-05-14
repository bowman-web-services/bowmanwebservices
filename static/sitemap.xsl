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
          --slate: #0f172a;
          --blue:  #2563eb;
          --amber: #f59e0b;
          --green: #10b981;
          --white: #ffffff;
          --light: #f8fafc;
          --border: #e2e8f0;
          --text-mid: #475569;
          --font-heading: "DM Serif Display", Georgia, serif;
          --font-body: "DM Sans", system-ui, sans-serif;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: var(--font-body);
          background: var(--light);
          color: var(--slate);
          line-height: 1.6;
        }
        a { color: var(--blue); text-decoration: none; }
        a:hover { text-decoration: underline; }

        /* Header */
        .sm-header {
          background: var(--slate);
          padding: 1.25rem 0;
          border-bottom: 3px solid var(--amber);
        }
        .sm-header-inner {
          max-width: 1100px;
          margin: 0 auto;
          padding: 0 1.5rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.75rem;
        }
        .sm-brand {
          color: var(--white);
          font-family: var(--font-heading);
          font-size: 1.25rem;
          font-weight: 400;
        }
        .sm-brand span { color: var(--amber); }
        .sm-back {
          color: #94a3b8;
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .sm-back:hover { color: var(--white); text-decoration: none; }

        /* Hero band */
        .sm-hero {
          background: linear-gradient(135deg, #1e293b 0%, #1e3a5f 100%);
          color: var(--white);
          padding: 2.5rem 1.5rem;
          text-align: center;
        }
        .sm-hero h1 {
          font-family: var(--font-heading);
          font-size: 2rem;
          font-weight: 400;
          margin-bottom: 0.5rem;
        }
        .sm-hero p {
          color: rgba(255,255,255,0.7);
          font-size: 0.9rem;
        }
        .sm-count {
          display: inline-block;
          background: rgba(245,158,11,0.15);
          border: 1px solid rgba(245,158,11,0.35);
          color: var(--amber);
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          padding: 0.3rem 0.9rem;
          border-radius: 100px;
          margin-top: 0.75rem;
        }

        /* Main layout */
        .sm-main {
          max-width: 1100px;
          margin: 2rem auto;
          padding: 0 1.5rem 4rem;
        }

        /* Section groups */
        .sm-section {
          margin-bottom: 2.5rem;
        }
        .sm-section-title {
          font-family: var(--font-heading);
          font-size: 1.15rem;
          font-weight: 400;
          color: var(--slate);
          border-left: 4px solid var(--amber);
          padding: 0.4rem 0 0.4rem 0.85rem;
          margin-bottom: 1rem;
          background: #fffbeb;
          border-radius: 0 6px 6px 0;
        }

        /* URL grid */
        .sm-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: 0.5rem;
        }
        .sm-item {
          background: var(--white);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 0.75rem 1rem;
          display: flex;
          align-items: flex-start;
          gap: 0.65rem;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .sm-item:hover {
          border-color: var(--blue);
          box-shadow: 0 2px 12px rgba(37,99,235,0.08);
        }
        .sm-item-dot {
          width: 8px;
          height: 8px;
          background: var(--green);
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 0.45rem;
        }
        .sm-item-body { flex: 1; min-width: 0; }
        .sm-item-url {
          font-size: 0.88rem;
          font-weight: 500;
          color: var(--blue);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
        }
        .sm-item-url:hover { text-decoration: underline; }
        .sm-item-meta {
          font-size: 0.72rem;
          color: var(--text-mid);
          margin-top: 0.15rem;
        }
        .sm-item-priority {
          font-size: 0.7rem;
          background: var(--slate);
          color: rgba(255,255,255,0.6);
          padding: 0.1rem 0.45rem;
          border-radius: 4px;
          flex-shrink: 0;
          margin-top: 0.25rem;
        }

        /* Footer */
        .sm-footer {
          background: var(--slate);
          color: #94a3b8;
          text-align: center;
          padding: 1.5rem;
          font-size: 0.82rem;
        }
        .sm-footer a { color: #cbd5e1; }
        .sm-footer a:hover { color: var(--white); }

        @media (max-width: 640px) {
          .sm-grid { grid-template-columns: 1fr; }
          .sm-hero h1 { font-size: 1.5rem; }
        }
      </style>
    </head>
    <body>

      <!-- Header -->
      <div class="sm-header">
        <div class="sm-header-inner">
          <span class="sm-brand">Bowman <span>Web Services</span> LLC</span>
          <a href="/" class="sm-back">&#8592; Back to homepage</a>
        </div>
      </div>

      <!-- Hero -->
      <div class="sm-hero">
        <h1>Site Map</h1>
        <p>Complete index of all pages on bowmanwebservices.com</p>
        <span class="sm-count">
          <xsl:value-of select="count(sitemap:urlset/sitemap:url)"/> URLs indexed
        </span>
      </div>

      <!-- Main content -->
      <div class="sm-main">

        <!-- Services cluster -->
        <div class="sm-section">
          <div class="sm-section-title">&#128295; Services</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/services/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
                <xsl:if test="sitemap:priority">
                  <span class="sm-item-priority"><xsl:value-of select="sitemap:priority"/></span>
                </xsl:if>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- AI cluster -->
        <div class="sm-section">
          <div class="sm-section-title">&#129504; AI &amp; Hotel Marketing</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/ai/') or contains(sitemap:loc, '/ai-audit') or contains(sitemap:loc, '/ai-daytona')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Industries cluster -->
        <div class="sm-section">
          <div class="sm-section-title">&#127968; Industries</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/industries/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Blog cluster -->
        <div class="sm-section">
          <div class="sm-section-title">&#128196; Blog &amp; Guides</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/blog/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Case Studies + Projects -->
        <div class="sm-section">
          <div class="sm-section-title">&#128202; Case Studies &amp; Projects</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/case-studies/') or contains(sitemap:loc, '/projects/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Locations -->
        <div class="sm-section">
          <div class="sm-section-title">&#128205; Locations</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/locations/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Changing Timeshare -->
        <div class="sm-section">
          <div class="sm-section-title">&#127916; Changing Timeshare</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[contains(sitemap:loc, '/changing-timeshare/')]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                </div>
              </div>
            </xsl:for-each>
          </div>
        </div>

        <!-- Everything else (homepage, pricing, about, contact, etc.) -->
        <div class="sm-section">
          <div class="sm-section-title">&#127968; Core Pages</div>
          <div class="sm-grid">
            <xsl:for-each select="sitemap:urlset/sitemap:url[
              not(contains(sitemap:loc, '/services/')) and
              not(contains(sitemap:loc, '/industries/')) and
              not(contains(sitemap:loc, '/blog/')) and
              not(contains(sitemap:loc, '/ai/')) and
              not(contains(sitemap:loc, '/ai-audit')) and
              not(contains(sitemap:loc, '/ai-daytona')) and
              not(contains(sitemap:loc, '/case-studies/')) and
              not(contains(sitemap:loc, '/projects/')) and
              not(contains(sitemap:loc, '/locations/')) and
              not(contains(sitemap:loc, '/changing-timeshare/'))
            ]">
              <xsl:sort select="sitemap:loc"/>
              <div class="sm-item">
                <span class="sm-item-dot"/>
                <div class="sm-item-body">
                  <a class="sm-item-url" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                  <xsl:if test="sitemap:lastmod">
                    <div class="sm-item-meta">Updated: <xsl:value-of select="substring(sitemap:lastmod,1,10)"/></div>
                  </xsl:if>
                </div>
                <xsl:if test="sitemap:priority and sitemap:priority > 0.5">
                  <span class="sm-item-priority"><xsl:value-of select="sitemap:priority"/></span>
                </xsl:if>
              </div>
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
</xsl:stylesheet>