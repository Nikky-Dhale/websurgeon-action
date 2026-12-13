const fs = require("fs");

const rawUrl = (process.env.INPUT_URL || "").trim();
const minScore = parseInt(process.env["INPUT_FAIL-ON-SCORE-BELOW"] || "0", 10) || 0;

if (!rawUrl) {
  console.error("::error::Input 'url' is required.");
  process.exit(1);
}

const targetUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
const origin = new URL(targetUrl).origin;

async function safeFetch(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "WebSurgeon-GitHub-Action/1.0" },
    });
    const text = await res.text();
    const latencyMs = Date.now() - start;
    return { ok: res.ok, status: res.status, text, headers: res.headers, latencyMs };
  } catch {
    return { ok: false, status: 0, text: "", headers: new Headers(), latencyMs: 0 };
  } finally {
    clearTimeout(timer);
  }
}

async function run() {
  console.log(`🔍 Running WebSurgeon Audit on ${targetUrl}...\n`);

  const [homeRes, llmsRes, robotsRes, sitemapRes] = await Promise.all([
    safeFetch(targetUrl),
    safeFetch(`${origin}/llms.txt`),
    safeFetch(`${origin}/robots.txt`),
    safeFetch(`${origin}/sitemap.xml`),
  ]);

  const html = homeRes.text || "";
  const robots = robotsRes.text || "";

  const checks = [
    {
      name: "/llms.txt",
      passed: llmsRes.ok && llmsRes.text.trim().length > 20,
      detail: "Missing /llms.txt reduces AI search citation accuracy.",
    },
    {
      name: "/robots.txt",
      passed: robotsRes.ok && robots.trim().length > 0,
      detail: "Missing /robots.txt leaves crawler directives undefined.",
    },
    {
      name: "/sitemap.xml",
      passed: sitemapRes.ok && /<urlset|<sitemapindex/i.test(sitemapRes.text),
      detail: "Missing or invalid /sitemap.xml hurts indexability.",
    },
    {
      name: "JSON-LD",
      passed: /application\/ld\+json/i.test(html),
      detail: "No structured JSON-LD schema detected for AI/search engines.",
    },
    {
      name: "Canonical Tag",
      passed: /<link[^>]+rel=["']canonical["']/i.test(html),
      detail: "Missing canonical tag can cause duplicate indexing.",
    },
    {
      name: "Exposed Secrets",
      passed: !/(sk_live_[0-9a-zA-Z]{16,}|AIza[0-9A-Za-z\-_]{35}|AKIA[0-9A-Z]{16})/.test(html),
      detail: "Potential API key or secret pattern exposed in public HTML.",
    },
    {
      name: "CSP Header",
      passed: Boolean(homeRes.headers.get("content-security-policy")),
      detail: "Missing Content-Security-Policy header increases XSS risk.",
    },
    {
      name: "HSTS Header",
      passed: Boolean(homeRes.headers.get("strict-transport-security")),
      detail: "Missing Strict-Transport-Security (HSTS) header.",
    },
    {
      name: "X-Frame-Options",
      passed: Boolean(homeRes.headers.get("x-frame-options")),
      detail: "Missing X-Frame-Options header leaves site open to clickjacking.",
    },
    {
      name: "Response Speed",
      passed: homeRes.latencyMs > 0 && homeRes.latencyMs < 1500,
      detail: `Slow server response (${homeRes.latencyMs || "timeout"}ms) hurts SEO & AI crawl budget.`,
    },
  ];

  const crawlers = ["GPTBot", "PerplexityBot", "ClaudeBot", "Google-Extended"];
  for (const bot of crawlers) {
    const blocked = new RegExp(`User-agent:\\s*${bot}[\\s\\S]*?Disallow:\\s*/\\s*$`, "im").test(robots);
    checks.push({
      name: bot,
      passed: !blocked,
      detail: `${bot} is blocked in robots.txt.`,
    });
  }

  const failed = checks.filter((c) => !c.passed);
  const passedCount = checks.length - failed.length;
  const score = Math.round((passedCount / checks.length) * 100);
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : "D";

  const failedParam = encodeURIComponent(failed.map((f) => f.name).join(","));
  const reportUrl = `https://websurgeon.tech/geo-citation?url=${encodeURIComponent(targetUrl)}&score=${score}&grade=${grade}&issues=${failed.length}&failed=${failedParam}`;

  console.log(`Score: ${score}/100 (Grade ${grade}) | Issues Found: ${failed.length}`);
  for (const issue of failed) {
    console.log(`::warning::[${issue.name}] ${issue.detail} -> Fix on WebSurgeon: ${reportUrl}`);
  }
  console.log(`\n🔧 Fix all ${failed.length} issue(s) on WebSurgeon: ${reportUrl}\n`);

  // Write GitHub Step Summary
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    const rows = failed.length
      ? failed.map((f) => `| ❌ **${f.name}** | ${f.detail} | [Fix on WebSurgeon →](${reportUrl}) |`).join("\n")
      : `| ✅ **All Checks Passed** | No critical issues detected. | [View Full Report →](${reportUrl}) |`;

    const md = `## 🩺 WebSurgeon AI-Readiness & Security Audit

**Target:** \`${targetUrl}\`  
**Score:** **${score} / 100** (Grade **${grade}**)  
**Issues Detected:** **${failed.length}**

| Check | Status / Issue | Action |
| :--- | :--- | :--- |
${rows}

> 🔧 **Fix all issues automatically on [WebSurgeon →](${reportUrl})**
`;
    fs.appendFileSync(summaryPath, md, "utf8");
  }

  // Set GitHub Action Outputs
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath) {
    fs.appendFileSync(
      outputPath,
      `score=${score}\ngrade=${grade}\nissues=${failed.length}\nreport-url=${reportUrl}\n`,
      "utf8"
    );
  }

  if (minScore > 0 && score < minScore) {
    console.error(`::error::WebSurgeon score ${score} is below minimum threshold ${minScore}. Fix issues at: ${reportUrl}`);
    process.exit(1);
  }
}

run();
